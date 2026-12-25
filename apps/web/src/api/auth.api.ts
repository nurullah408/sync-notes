import { BASE_URL } from "@/constants";
import { apiClient, readJson, toApiError } from "@/lib/api-client";
import type { ApiResponse } from "@/types/response/ApiResponse";

type MessageResponse = ApiResponse<{ message: string }>;

export async function signin(values: { email: string; password: string }) {
    const response = await apiClient(`${BASE_URL}/auth/signin`, {
        method: "POST",
        body: JSON.stringify(values),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}

export async function signout() {
    const response = await apiClient(`${BASE_URL}/auth/signout`, {
        method: "POST",
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}

export async function verifyEmail(values: { email: string; otp: string }) {
    const response = await apiClient(`${BASE_URL}/auth/verify-email`, {
        method: "POST",
        body: JSON.stringify(values),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}

export async function resendOtp(email: string) {
    const response = await apiClient(`${BASE_URL}/auth/resend-otp`, {
        method: "POST",
        body: JSON.stringify({ email }),
        skipRefresh: true,
    });
    if (!response.ok) {
        throw await toApiError(response);
    }
    return readJson<MessageResponse>(response);
}
