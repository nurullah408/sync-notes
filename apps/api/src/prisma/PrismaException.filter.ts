import { ArgumentsHost, Catch, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../generated/prisma/client';

/**
 * Prisma's `update`/`delete` never return null: when no row matches the
 * `where` (missing, or another user's — services filter by `userId`) they throw
 * P2025. Without this filter that reaches the client as a 500. Every other
 * error keeps Nest's default handling.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  override catch(
    exception: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ) {
    if (exception.code === 'P2025') {
      const model = exception.meta?.['modelName'];
      super.catch(
        new NotFoundException(
          `${typeof model === 'string' ? model : 'Record'} not found`,
        ),
        host,
      );
      return;
    }
    super.catch(exception, host);
  }
}
