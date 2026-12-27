import { useParams } from "@tanstack/react-router";
import { useMutationState } from "@tanstack/react-query";
import { SidebarTrigger, useSidebar } from "./ui/sidebar";
import { Check, CircleAlert, LoaderPinwheel } from "lucide-react";
import Profile from "./ProfileDropdown";
import { MOBILE_ICON_BUTTON } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { NoteBreadcrumbs } from "./NoteBreadcrumbs";
import { HeaderThemeMenu } from "./HeaderThemeMenu";

/** The state of note saves made anywhere in the app. */
function SaveStatus() {
    const saves = useMutationState({
        filters: { mutationKey: ["notes", "update"] },
        select: (mutation) => mutation.state.status,
    });

    const [label, Icon, className] = saves.includes("pending")
        ? ["Saving", LoaderPinwheel, "text-muted-foreground animate-spin"]
        : saves.at(-1) === "error"
          ? ["Not saved", CircleAlert, "text-destructive"]
          : ["Saved", Check, "text-accent-foreground"];

    return (
        <span role="img" aria-label={label}>
            <Icon className={cn("size-4", className)} />
        </span>
    );
}

/** The one header of the note, index and settings pages. */
export default function NoteHeader() {
    const params = useParams({
        from: "/_auth/notes/$noteId",
        shouldThrow: false,
    });

    const { open, isMobile } = useSidebar();

    return (
        // Phones give the path its own full-width row under the buttons.
        <div className="flex gap-1 items-center justify-between border-b py-0.5 pr-4 mb-1 bg-muted max-md:flex-wrap max-md:pl-1">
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
                <NoteBreadcrumbs
                    {...(params ? { noteId: params.noteId } : {})}
                />
            </div>
            {/* Note header right side */}
            <div className="flex items-center gap-1">
                <SaveStatus />
                <HeaderThemeMenu />
                <Profile />
            </div>
        </div>
    );
}
