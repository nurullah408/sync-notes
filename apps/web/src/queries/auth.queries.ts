import { getCurrentUser } from "@/api/users.api";
import { queryOptions } from "@tanstack/react-query";

export const authQueryOptions = queryOptions({
    queryKey: ["auth"],
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 5,
    retry: false,
});
