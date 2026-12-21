import { ArrowLeft, User } from "lucide-react";
import { SidebarContent, SidebarMenuItem } from "../ui/sidebar";
import {
    Link,
    useCanGoBack,
    useMatchRoute,
    useNavigate,
    useRouter,
} from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

export function SettingsSidebarContent() {
    const matcher = useMatchRoute();

    const navigate = useNavigate();

    const canGoBack = useCanGoBack();

    const router = useRouter();

    const isAccount = matcher({
        to: "/settings/account",
    });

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
                variant={"ghost"}
                className="flex items-center gap-1 justify-start hover:cursor-pointer"
                onClick={onClickBack}
            >
                <ArrowLeft /> Back
            </Button>
            <SidebarMenuItem
                className={cn(
                    "flex items-center gap-1 p-1 rounded-md",
                    isAccount ? "bg-primary text-white" : "",
                )}
            >
                <Link
                    to="/settings/account"
                    className="flex items-center gap-1"
                >
                    <User className="size-4" /> Account
                </Link>
            </SidebarMenuItem>
        </SidebarContent>
    );
}
