import { authQueryOptions } from "@/lib/auth-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
    beforeLoad: async ({ context }) => {
        const result = await context.queryClient.query(authQueryOptions);
        if (!result?.data?.id) {
            // TanStack Router uses a thrown Redirect for control flow, not an
            // Error; `only-throw-error` allows that type explicitly.
            throw redirect({ to: "/login" });
        }
    },
    component: () => <Outlet />,
});
