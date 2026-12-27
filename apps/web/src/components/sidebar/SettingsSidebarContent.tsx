import { ArrowLeft, CreditCard, Settings, User } from "lucide-react";
import {
    SidebarContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "../ui/sidebar";
import { Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { INTERACTIVE_SURFACE } from "@/lib/note-property-ui";
import { MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { queryClient } from "@/lib/query-client";
import { sidebarQueryOptions } from "@/queries/sidebar.queries";

export function SettingsSidebarContent() {
    const matcher = useMatchRoute();

    const navigate = useNavigate();

    const isGeneral = Boolean(matcher({ to: "/settings/general" }));
    const isAccount = Boolean(matcher({ to: "/settings/account" }));
    const isBilling = Boolean(matcher({ to: "/settings/billing" }));

    // Not history: that only steps back through the settings pages visited.
    const onClickBack = async () => {
        // Fetched fresh: saving a note leaves the cached `updatedAt` behind.
        const sidebar = await queryClient
            .query({ ...sidebarQueryOptions, staleTime: 0 })
            .catch(() => null);
        const lastEdited = sidebar?.data.notes
            .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
            .at(0);

        await navigate(
            lastEdited
                ? { to: "/notes/$noteId", params: { noteId: lastEdited.id } }
                : { to: "/notes" },
        );
    };

    return (
        <SidebarContent className="px-2 mt-2">
            <Button
                variant="ghost"
                className={cn(
                    "justify-start gap-1 hover:cursor-pointer",
                    INTERACTIVE_SURFACE,
                    MOBILE_ROW,
                )}
                onClick={onClickBack}
            >
                <ArrowLeft /> Back
            </Button>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton
                        asChild
                        isActive={isGeneral}
                        className={MOBILE_ROW}
                    >
                        <Link to="/settings/general">
                            <Settings /> General
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton
                        asChild
                        isActive={isAccount}
                        className={MOBILE_ROW}
                    >
                        <Link to="/settings/account">
                            <User /> Account
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton
                        asChild
                        isActive={isBilling}
                        className={MOBILE_ROW}
                    >
                        <Link to="/settings/billing">
                            <CreditCard /> Billing
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarContent>
    );
}
