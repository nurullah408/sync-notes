import { LogOut, Settings } from "lucide-react";
import { authQueryOptions } from "@/queries/auth.queries";
import { useQuery } from "@tanstack/react-query";
import { signout } from "@/api/auth.api";
import { queryClient } from "@/lib/query-client";
import { useNavigate } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Separator } from "./ui/separator";

interface IProfileProps {
    className?: string;
}

export default function Profile({ className = "" }: IProfileProps) {
    const navigate = useNavigate();

    const data = useQuery(authQueryOptions);

    const user = data?.data?.data;

    const initials = user?.name
        ?.split(" ")
        .map((n: string) => n.charAt(0).toUpperCase())
        .join("");

    const handleLogout = async () => {
        try {
            await signout();
        } catch (error) {
            console.error(error);
        }
        queryClient.clear();
        await navigate({ to: "/login" });
    };

    const onClickSettings = async () => {
        await navigate({ to: "/settings/account" });
    };

    const optionClasses = cn("justify-start rounded-xl", className);

    return (
        <Popover>
            <PopoverTrigger asChild>
                <div className="rounded-lg max-md:flex max-md:size-11 max-md:items-center max-md:justify-center">
                    <Avatar>
                        {/* /auth/me returns no avatar image, so the fallback is the only state. */}
                        <AvatarFallback className="text-foreground">
                            {initials ?? "U"}
                        </AvatarFallback>
                    </Avatar>
                </div>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                className={cn("rounded-lg max-w-40 gap-2 p-1", className)}
            >
                <Button
                    variant="ghost"
                    onClick={onClickSettings}
                    className={optionClasses}
                >
                    <Settings />
                    Settings
                </Button>
                <Separator />
                <Button
                    variant="destructive"
                    onClick={handleLogout}
                    className={optionClasses}
                >
                    <LogOut />
                    Logout
                </Button>
            </PopoverContent>
        </Popover>
    );
}
