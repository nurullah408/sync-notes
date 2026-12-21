import { BASE_URL } from "@/constants";
import { apiClient, readJson, type ApiErrorBody } from "@/lib/api-client";
import { ApiError } from "@/lib/ApiError";

export type MessageResponse = { message: string };

async function postJson(path: string, body: unknown): Promise<MessageResponse> {
  // skipRefresh: these are public endpoints; a 401 here is not an expired session.
  const response = await apiClient(`${BASE_URL}${path}`, {
    method: "POST",
    body: JSON.stringify(body),
    skipRefresh: true,
  });
  if (!response.ok) {
    const error = await readJson<ApiErrorBody>(response);
    throw new ApiError(
      response.status,
      error.message ?? "Something went wrong.",
    );
  }
  return readJson<MessageResponse>(response);
}

/** Emails a password-reset link to `email`. The API allows one request per minute. */
export function requestPasswordReset(email: string) {
  return postJson("/users/forgot-password", { email });
}

/** Sets a new password using the token from the reset email. */
export function resetPassword(token: string, password: string) {
  return postJson("/users/reset-password", { token, password });
}
