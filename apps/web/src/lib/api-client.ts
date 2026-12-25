import { BASE_URL } from "@/constants";
import { ApiError } from "./ApiError";

export type ApiClientOptions = RequestInit & { skipRefresh?: boolean };

export async function apiClient(
  url: string,
  options: ApiClientOptions = {},
): Promise<Response> {
  const { skipRefresh, ...fetchOptions } = options;
  const defaultOptions = {
    ...fetchOptions,
    credentials: "include" as const,
    headers: {
      ...fetchOptions.headers,
      "Content-Type": "application/json",
    },
  };

  let response = await fetch(url, defaultOptions);

  if (
    response.status === 401 &&
    !skipRefresh &&
    !url.includes("/auth/refresh")
  ) {
    const refreshResponse = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include" as const,
    });
    if (refreshResponse.ok) {
      response = await fetch(url, defaultOptions);
    } else {
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
      throw new Error("Failed to refresh token");
    }
  }
  return response;
}

/** Shape the API returns for a failed request. */
export type ApiErrorBody = { message?: string };

/**
 * Reads a JSON body as `T`.
 *
 * This is the only place an untyped payload enters the app. The response shapes
 * live in `src/types/response` and there is no runtime validation, so the
 * generic argument is a promise the caller has to keep - keep it honest.
 */
export async function readJson<T>(response: Response): Promise<T> {
  const payload: unknown = await response.json();
  return payload as T;
}

export async function toApiError(response: Response) {
  const body = await readJson<ApiErrorBody>(response);
  return new ApiError(response.status, body.message ?? "Something went wrong.");
}
