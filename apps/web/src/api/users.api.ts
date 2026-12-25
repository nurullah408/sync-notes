import { BASE_URL } from "@/constants";
import { apiClient, readJson, toApiError } from "@/lib/api-client";
import type { ApiResponse } from "@/types/response/ApiResponse";
import type { IUser } from "@/types/User";

type MessageResponse = ApiResponse<{ message: string }>;

export async function getCurrentUser(): Promise<ApiResponse<IUser> | null> {
    const response = await apiClient(`${BASE_URL}/users/me`);
    if (response.status === 401) {
        return null;
    }
    if (!response.ok) {
        throw new Error("Failed to fetch auth status");
    }
    return readJson<ApiResponse<IUser>>(response);
}

export async function signup(values: {
    name: string;
    email: string;
    password: string;
}) {
    const response = await apiClient(`${BASE_URL}/users/signup`, {
        method: "POST",
        body: JSON.stringify(values),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}

export async function requestPasswordReset(email: string) {
    const response = await apiClient(`${BASE_URL}/users/forgot-password`, {
        method: "POST",
        body: JSON.stringify({ email }),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}

export async function resetPassword(token: string, password: string) {
    const response = await apiClient(`${BASE_URL}/users/reset-password`, {
        method: "POST",
        body: JSON.stringify({ token, password }),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}
