import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { Throttle } from '@nestjs/throttler';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from '@/auth/guards/jwt.auth-guard';
import { EmailThrottlerGuard } from '@/auth/guards/EmailThrottler.guard';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import type { RequestUser } from '@/auth/types/JwtPayload';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('signup')
  async create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('update')
  update(@GetUser() user: RequestUser, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(user.id, updateUserDto);
  }

  @UseGuards(EmailThrottlerGuard)
  @Throttle({ default: { limit: 1, ttl: 60_000 } })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return await this.usersService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return await this.usersService.resetPassword(dto.token, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Delete()
  async remove(@GetUser() user: RequestUser) {
    return this.usersService.remove(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMe(@GetUser() user: RequestUser) {
    const { id, email } = user;
    return {
      id,
      email,
    };
  }
}
