import { Prisma } from '@/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS } from '@/constants';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';

export class UsersService {
  constructor(
    private readonly prisma: Prisma,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      take: 10,
    });
    return users;
  }

  async create(createUserDto: CreateUserDto) {
    const found = await this.prisma.user.findUnique({
      where: {
        email: createUserDto.email,
      },
    });

    if (found) {
      if (found.isVerified) {
        // The User is found and has already been verified
        throw new HttpException(
          'This email is already exists',
          HttpStatus.CONFLICT,
        );
      } else {
        // The User is found but not verified, resend the verification email
        const otp = found.otpCode ? found.otpCode : this.generateOtp();

        await this.prisma.user.update({
          where: {
            id: found.id,
          },
          data: {
            otpCode: otp,
            otpCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
          },
        });

        await this.mailService.sendVerificationEmail(found.email, otp);

        return { message: 'Verification email sent' };
      }
    }

    if (!found) {
      // The User is not found, create a new one
      const hashed = await bcrypt.hash(
        createUserDto.password,
        BCRYPT_SALT_ROUNDS,
      );
      const otp = this.generateOtp();

      await this.prisma.user.create({
        data: {
          email: createUserDto.email,
          password_hash: hashed,
          otpCode: otp,
          otpCodeExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });
      // Send the verification email to the new user
      await this.mailService.sendVerificationEmail(createUserDto.email, otp);

      return { message: 'Verification email sent' };
    }
  }

  async update(userId: number, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      data: {
        ...updateUserDto,
      },
      where: {
        id: userId,
      },
    });
    if (!user) {
      throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
    }
    return user;
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      return {
        message: 'If email exist, a reset link has been sent to your email',
      };
    }

    const passwordResetToken = this.generateResetToken();

    await this.prisma.user.update({
      where: {
        email,
      },
      data: {
        passwordResetToken,
        passwordResetTokenExpiresAt: new Date(Date.now() + 3600000),
      },
    });
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );

    await this.mailService.sendPasswordResetEmail(
      email,
      `${frontendUrl}/reset-password?token=${passwordResetToken}`,
    );

    return { message: 'Password reset email sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetToken: token,
      },
    });

    if (!user) {
      throw new NotFoundException('Invalid reset token');
    }

    if (
      user.passwordResetTokenExpiresAt &&
      user.passwordResetTokenExpiresAt < new Date()
    ) {
      throw new ForbiddenException('Reset token has expired');
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        password_hash: hashedPassword,
        isVerified: true,
        otpCode: null,
        otpCodeExpiresAt: null,
        passwordResetToken: null,
        passwordResetTokenExpiresAt: null,
      },
    });

    return { message: 'Password reset successfully' };
  }

  async remove(userId: number) {
    const found = await this.prisma.user.findFirst({
      where: {
        id: userId,
      },
    });
    if (!found) {
      throw new NotFoundException("This user doesn't exist.");
    }
    const result = await this.prisma.user.delete({
      where: {
        id: userId,
      },
    });
    // No user → Prisma throws P2025 → 404 via PrismaExceptionFilter.
    return result;
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private generateResetToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
