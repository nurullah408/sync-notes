import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, Observable } from 'rxjs';
import { SKIP_RESPONSE_TRANSFORM } from './interceptor.constants';

export interface Response<T> {
  data: T;
  message?: string;
  statusCode: number;
}

/** Route handlers may return a `{ message }` envelope; read it defensively. */
function getMessage(payload: unknown): string {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'message' in payload &&
    typeof payload.message === 'string' &&
    payload.message.length > 0
  ) {
    return payload.message;
  }
  return 'Request Successful';
}

@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  constructor(private reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const shouldSkip = this.reflector.get<boolean>(
      SKIP_RESPONSE_TRANSFORM,
      context.getHandler(),
    );

    // `CallHandler.handle()` is typed `Observable<any>`; the payload is whatever
    // the route handler returned, so model it as `unknown` instead.
    const source$: Observable<unknown> = next.handle();

    if (shouldSkip) {
      // The handler bypassed the envelope on purpose, so the declared type is
      // only a best-effort for callers that opted out.
      return source$ as Observable<Response<T>>;
    }

    const { statusCode } = context
      .switchToHttp()
      .getResponse<{ statusCode: number }>();

    return source$.pipe(
      map((payload) => ({
        statusCode,
        message: getMessage(payload),
        data: payload as T,
      })),
    );
  }
}
