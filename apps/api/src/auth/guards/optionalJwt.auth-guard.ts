import { AuthGuard } from '@nestjs/passport';

/**
 * Like `JwtAuthGuard`, but an unauthenticated request is allowed through with
 * `req.user` left undefined instead of rejected.
 */
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  // `AuthGuard.handleRequest` is declared with `any` arguments; `unknown` here
  // is the narrowest signature that still satisfies the override.
  override handleRequest<TUser = unknown>(err: unknown, user: TUser): TUser {
    if (err || !user) {
      // Nest treats a null user as "anonymous"; the base signature has no
      // nullable return, hence the assertion.
      return null as TUser;
    }
    return user;
  }
}
