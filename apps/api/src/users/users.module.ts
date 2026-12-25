import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { Prisma } from '@/prisma/prisma.service';
import { MailService } from '@/mail/mail.service';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, Prisma, MailService, ConfigService],
})
export class UsersModule {}
