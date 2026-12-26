import { ArrowLeft, CreditCard, Settings, User } from "lucide-react";
import {
    SidebarContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "../ui/sidebar";
import {
    Link,
    useCanGoBack,
    useMatchRoute,
    useNavigate,
    useRouter,
} from "@tanstack/react-router";
import { Button } from "../ui/button";
import { INTERACTIVE_SURFACE } from "@/lib/note-property-ui";
import { MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";

export function SettingsSidebarContent() {
    const matcher = useMatchRoute();

    const navigate = useNavigate();

    const canGoBack = useCanGoBack();

    const router = useRouter();

    const isGeneral = Boolean(matcher({ to: "/settings/general" }));
    const isAccount = Boolean(matcher({ to: "/settings/account" }));
    const isBilling = Boolean(matcher({ to: "/settings/billing" }));

    const onClickBack = async () => {
        if (canGoBack) {
            router.history.back();
        } else {
            await navigate({
                to: "/notes",
            });
        }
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
