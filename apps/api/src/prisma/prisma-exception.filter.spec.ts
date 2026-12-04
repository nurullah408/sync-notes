import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { Prisma } from '../../generated/prisma/client';
import { PrismaExceptionFilter } from './prisma-exception.filter';

const prismaError = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError('prisma error', {
    code,
    clientVersion: 'test',
    ...(meta ? { meta } : {}),
  });

@Controller()
class ThrowingController {
  @Get('missing-note')
  missingNote() {
    // What `prisma.note.update` throws when no row matches `where`.
    throw prismaError('P2025', { modelName: 'Note' });
  }

  @Get('unique-violation')
  uniqueViolation() {
    throw prismaError('P2002');
  }
}

describe('PrismaExceptionFilter (registered as APP_FILTER)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ThrowingController],
      providers: [{ provide: APP_FILTER, useClass: PrismaExceptionFilter }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers "record not found" (P2025) with 404 and the model name', async () => {
    const response = await request(app.getHttpServer()).get('/missing-note');
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ message: 'Note not found' });
  });

  it('leaves other Prisma errors as a 500 without leaking their message', async () => {
    const response = await request(app.getHttpServer()).get(
      '/unique-violation',
    );
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('prisma error');
  });
});
