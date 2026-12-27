import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response } from 'express';
import type { RequestUser } from './types/JwtPayload';
import { GetUser } from './decorators/get-user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { Throttle } from '@nestjs/throttler';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { SigninDto } from './dto/signin.dto';
import { EmailThrottlerGuard } from './guards/EmailThrottler.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signin')
  async signin(
    @Body() signinDto: SigninDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.signin(signinDto, response);
  }

  @Post('signout')
  signout(@Res({ passthrough: true }) response: Response) {
    this.authService.removeCookies(response);
    return { message: 'Signed out successfully' };
  }

  @Post('verify-email')
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.verifyEmail(dto.email, dto.otp);
    this.authService.setCookies(response, {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });
    return {
      message: 'User verified successfully',
      user: result.user,
    };
  }

  @UseGuards(EmailThrottlerGuard)
  @Throttle({ default: { limit: 1, ttl: 60_000 } })
  @Post('resend-otp')
  async resendOtp(@Body() dto: ResendOtpDto) {
    return await this.authService.resendOtp(dto.email);
  }

  @Post('refresh')
  @UseGuards(AuthGuard('jwt-refresh'))
  async refresh(
    @GetUser() user: RequestUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (!user?.refreshToken) {
      throw new UnauthorizedException('No refresh token given');
    }

    const result = await this.authService.refresh(user.id, user?.refreshToken);

    this.authService.setCookies(response, { ...result });

    return {
      message: 'Token refreshed',
    };
  }
}
