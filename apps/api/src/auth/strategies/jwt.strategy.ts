import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Prisma } from '@/prisma/prisma.service';
import { extractJwtFromCookie } from './jwt.extractor';
import { JwtPayload } from '../types/JwtPayload';
import { Injectable } from '@nestjs/common';
import { ACCESS_TOKEN_LIFETIME } from '@/constants';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
    private prismaService: Prisma,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([extractJwtFromCookie]),
      ignoreExpiration: false,
      // Also checks `iat`, so a token signed without `exp` still ages out.
      jsonWebTokenOptions: { maxAge: ACCESS_TOKEN_LIFETIME },
      secretOrKey: configService.get<string>('JWT_SECRET') || '',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prismaService.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        email: true,
      },
    });
    if (!user) {
      return null;
    }
    return user;
  }
}
