import { useParams } from "@tanstack/react-router";
import { SidebarTrigger, useSidebar } from "./ui/sidebar";
import { useNoteMutations } from "@/hooks/useNoteMutations";
import { Button } from "./ui/button";
import { Check, CircleAlert, LoaderPinwheel } from "lucide-react";
import Profile from "./ProfileDropdown";
import { MOBILE_ICON_BUTTON } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { NoteBreadcrumbs } from "./NoteBreadcrumbs";
import { HeaderThemeMenu } from "./HeaderThemeMenu";

export default function NoteHeader() {
    const params = useParams({
        from: "/_auth/notes/$noteId",
        shouldThrow: false,
    });

    const { open, isMobile } = useSidebar();

    const { updateNoteMutation } = useNoteMutations({ noteId: params?.noteId });

    const { isPending, isError } = updateNoteMutation;

    // Phones give the path its own full-width row under the buttons.
    const containerClass =
        "flex gap-1 items-center justify-between border-b py-0.5 pr-4 mb-1 bg-muted max-md:flex-wrap max-md:pl-1";

    if (!params) {
        return (
            <div className={containerClass}>
                {/* Note header left side */}
                <div className="flex items-center gap-0.5 max-md:contents">
                    <div
                        className={cn(
                            "flex gap-1 items-center rounded-xl",
                            !isMobile &&
                                open &&
                                "invisible pointer-events-none",
                        )}
                    >
                        <SidebarTrigger
                            variant={"outline"}
                            className={MOBILE_ICON_BUTTON}
                        />
                    </div>
                    <NoteBreadcrumbs />
                </div>
                {/* Note header right side */}
                <div className="flex gap-1 items-center">
                    <div className="flex items-center gap-1">
                        {isPending ? (
                            <LoaderPinwheel className="text-muted-foreground duration-400 animate-spin size-4" />
                        ) : isError ? (
                            <Button size="icon-sm">
                                <CircleAlert className="size-4" />
                            </Button>
                        ) : (
                            <Check className="text-accent-foreground size-4" />
                        )}
                    </div>
                    <HeaderThemeMenu />
                    <Profile />
                </div>
            </div>
        );
    }

    return (
        <div className={containerClass}>
            {/* Note header left side */}
            <div className="flex items-center gap-1 max-md:contents">
                <div
                    className={cn(
                        "flex gap-1 items-center rounded-xl text-primary",
                        !isMobile && open && "invisible pointer-events-none",
                    )}
                >
                    <SidebarTrigger className={MOBILE_ICON_BUTTON} />
                </div>
                <NoteBreadcrumbs noteId={params.noteId} />
            </div>
            {/* Note header right side */}
            <div className="flex items-center gap-1">
                <HeaderThemeMenu />
                <Profile />
            </div>
        </div>
    );
}
