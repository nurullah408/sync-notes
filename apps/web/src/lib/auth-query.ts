import { BASE_URL } from "@/constants";
import { queryOptions } from "@tanstack/react-query";
import { apiClient, readJson } from "./api-client";
import type { ApiResponse } from "@/types/response/ApiResponse";
import type { IUser } from "@/types/User";

export const authQueryOptions = queryOptions({
    queryKey: ["auth"],
    queryFn: async (): Promise<ApiResponse<IUser> | null> => {
        const response = await apiClient(`${BASE_URL}/users/me`, {
            credentials: "include",
        });
        if (response.status === 401) {
            return null;
        }
        if (!response.ok) {
            throw new Error("Failed to fetch auth status");
        }
        return await readJson<ApiResponse<IUser>>(response);
    },
    staleTime: 1000 * 60 * 5,
    retry: false,
});
