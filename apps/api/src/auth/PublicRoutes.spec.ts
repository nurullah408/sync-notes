import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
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
      controllers: [AuthController, UsersController],
      providers: [
        { provide: AuthService, useValue: { signin } },
        {
          provide: UsersService,
          useValue: { findAll: jest.fn().mockResolvedValue([]) },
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
});
