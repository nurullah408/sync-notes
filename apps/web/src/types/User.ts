/**
 * Payload of `GET /auth/me`.
 *
 * The endpoint only returns `id` and `email`; `name` exists in the database but
 * is not part of this response, so it stays optional to keep callers honest.
 */
export interface IUser {
  id: string;
  email: string;
  name?: string | null;
}
