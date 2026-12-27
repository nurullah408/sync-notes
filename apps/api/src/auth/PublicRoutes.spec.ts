import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types';
import { UsersController } from '../users/users.controller';
import { UsersService } from '../users/users.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('public routes', () => {
  let app: INestApplication<App>;
  const signin = jest.fn().mockResolvedValue({});

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 1 }])],
      controllers: [AuthController, UsersController],
      providers: [
        {
          provide: AuthService,
          useValue: { signin, resendOtp: jest.fn().mockResolvedValue({}) },
        },
        {
          provide: UsersService,
          useValue: {
            findAll: jest.fn().mockResolvedValue([]),
            forgotPassword: jest.fn().mockResolvedValue({}),
          },
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(() => app.close());

  it('should_not_list_users', async () => {
    await request(app.getHttpServer()).get('/users').expect(404);
  });

  it.each([
    ['an empty body', {}],
    ['a malformed email', { email: 'nope', password: 'x' }],
  ])('should_reject_signin_with_%s', async (_case, body) => {
    await request(app.getHttpServer())
      .post('/auth/signin')
      .send(body)
      .expect(400);
  });

  it('should_accept_signin_with_a_short_existing_password', async () => {
    await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: 'a@b.co', password: 'short' })
      .expect(201);
  });

  // Counts live as long as the app, so each case uses its own address.
  describe.each(['/auth/resend-otp', '/users/forgot-password'])(
    'rate limit on %s',
    (path) => {
      const post = (email: string) =>
        request(app.getHttpServer()).post(path).send({ email });
      const name = path.split('/').pop();

      it('should_reject_a_second_request_for_the_same_address', async () => {
        await post(`same-${name}@b.co`).expect(201);
        await post(`same-${name}@b.co`).expect(429);
      });

      it('should_ignore_letter_case_in_the_address', async () => {
        await post(`case-${name}@b.co`).expect(201);
        await post(`CASE-${name}@B.co`).expect(429);
      });

      it('should_not_limit_a_different_address', async () => {
        await post(`first-${name}@b.co`).expect(201);
        await post(`second-${name}@b.co`).expect(201);
      });
    },
  );
});
