import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { Prisma } from './prisma/prisma.service';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter';
import { NotesModule } from './notes/notes.module';
import { AuthModule } from './auth/auth.module';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { TransformResponseInterceptor } from './interceptors/transformResponse.interceptor';
import { FoldersModule } from './folders/folders.module';
import { MailModule } from './mail/mail.module';
import { SidebarModule } from './sidebar/sidebar.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
    }),
    UsersModule,
    NotesModule,
    AuthModule,
    FoldersModule,
    MailModule,
    SidebarModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    Prisma,
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
  ],
})
export class AppModule {}
