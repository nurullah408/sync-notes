import { ModalManager } from "@/components/modals/ModalManager";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { authQueryOptions } from "@/queries/auth.queries";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Fragment } from "react/jsx-runtime";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { useAppHeight } from "@/hooks/useAppHeight";

export const Route = createFileRoute("/_auth")({
    beforeLoad: async ({ context }) => {
        const result = await context.queryClient.query(authQueryOptions);
        if (!result?.data?.id) {
            throw redirect({ to: "/login" });
        }
    },
    component: AuthLayout,
});

function AuthLayout() {
    useAppHeight();

    return (
        <Fragment>
            <ModalManager />
            <SidebarProvider className="min-h-(--app-height)">
                <AppSidebar />
                <SidebarInset className="">
                    <div className="w-full h-(--app-height)">
                        <Outlet />
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </Fragment>
    );
}
