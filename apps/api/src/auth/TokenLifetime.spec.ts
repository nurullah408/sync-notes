import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { MailService } from '../mail/mail.service';
import { Prisma } from '../prisma/prisma.service';
import { UsersModule } from '../users/users.module';
import { AuthModule } from './auth.module';
import { AuthService } from './auth.service';

const CONFIG: Record<string, string> = {
  JWT_SECRET: 'access-test-secret',
  JWT_REFRESH_SECRET: 'refresh-test-secret',
};
const USER = { id: 1, email: 'a@b.co' };
const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

/** The real modules, so the JWT options under test are the ones that ship. */
describe('token lifetimes', () => {
  let app: INestApplication<App>;
  const jwt = new JwtService({ secret: CONFIG['JWT_SECRET'] });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1 }]),
        AuthModule,
        UsersModule,
      ],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => CONFIG[key] })
      .overrideProvider(Prisma)
      .useValue({ user: { findUnique: jest.fn().mockResolvedValue(USER) } })
      .overrideProvider(MailService)
      .useValue({})
      .compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(() => app.close());

  const lifetimeOf = (token: string) => {
    const { iat, exp } = jwt.decode<{ iat: number; exp?: number }>(token);
    return exp === undefined ? undefined : exp - iat;
  };

  const getMe = (token: string) =>
    request(app.getHttpServer())
      .get('/users/me')
      .set('Cookie', `access_token=${token}`);

  it('should_expire_access_tokens_after_15_minutes', async () => {
    const service = app.get(AuthService, { strict: false });

    const tokens = await service.getTokens(USER.id, USER.email);

    expect(lifetimeOf(tokens.access_token)).toBe(15 * MINUTE);
  });

  it('should_keep_refresh_tokens_for_7_days', async () => {
    const service = app.get(AuthService, { strict: false });

    const tokens = await service.getTokens(USER.id, USER.email);

    expect(lifetimeOf(tokens.refresh_token)).toBe(7 * DAY);
  });

  it('should_accept_an_access_token_issued_just_now', async () => {
    const token = await jwt.signAsync({ sub: USER.id, email: USER.email });

    await getMe(token).expect(200);
  });

  it('should_reject_an_old_access_token_that_has_no_expiry', async () => {
    // Tokens issued before expiry was enforced carry only `iat`.
    const iat = Math.floor(Date.now() / 1000) - 16 * MINUTE;
    const token = await jwt.signAsync({
      sub: USER.id,
      email: USER.email,
      iat,
    });

    await getMe(token).expect(401);
  });
});
