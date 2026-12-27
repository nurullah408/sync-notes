import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Limits requests per target address, so one inbox cannot be flooded. Not per
 * IP: behind the host's proxies `req.ip` can be the same for every visitor.
 */
@Injectable()
export class EmailThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Request): Promise<string> {
    // Guards run before the ValidationPipe, so the body is unchecked.
    const body = req.body as { email?: unknown } | undefined;
    const email = body?.email;
    return Promise.resolve(
      typeof email === 'string' ? email.toLowerCase() : (req.ip ?? ''),
    );
  }
}
