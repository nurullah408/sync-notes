export class ApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const TOO_MANY_REQUESTS = 429;

export function isRateLimited(error: Error): boolean {
  return error instanceof ApiError && error.statusCode === TOO_MANY_REQUESTS;
}
