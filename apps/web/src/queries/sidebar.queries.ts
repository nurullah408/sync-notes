import { getSidebar } from "@/api/sidebar.api";
import { queryOptions } from "@tanstack/react-query";

export const sidebarQueryOptions = queryOptions({
    queryKey: ["sidebar"],
    queryFn: getSidebar,
    staleTime: 1000 * 60 * 5,
});
