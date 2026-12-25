import { Prisma } from '@/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS } from '@/constants';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: Prisma,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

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
    return this.prisma.user.update({
      data: updateUserDto,
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
    });

    const reply = {
      message: 'If email exist, a reset link has been sent to your email',
    };

    if (!user) {
      return reply;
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

    return reply;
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
    await this.prisma.user.delete({ where: { id: userId } });
    return { message: 'Account deleted' };
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private generateResetToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
