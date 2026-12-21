import Profile from "@/components/profile-dropdown";
import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useGlobalStore } from "@/store/store";
import { Check, CircleAlert, LoaderPinwheel, Search } from "lucide-react";
import { useNoteMutations } from "../-hooks/useNoteMutation";
import { useParams } from "@tanstack/react-router";

export default function NoteHeader() {
    const params = useParams({
        from: "/_auth/notes/$noteId",
        shouldThrow: false,
    });

    const { open, isMobile } = useSidebar();

    const openModal = useGlobalStore((state) => state.openModal);

    const { updateNoteMutation } = useNoteMutations({ noteId: params?.noteId });

    const { isPending, isError } = updateNoteMutation;

    const onOpenSearch = () => {
        openModal("GLOBAL_SEARCH", null);
    };

    const containerClass =
        "flex gap-1 items-center justify-between border rounded-2xl my-1 bg-muted-background";

    if (!params) {
        return (
            <div className={containerClass}>
                {/* Note header left side */}
                <div
                    className={cn(
                        "flex gap-1 items-center rounded-xl",
                        !isMobile && open && "invisible pointer-events-none",
                    )}
                >
                    <SidebarTrigger variant={"outline"} className="" />
                </div>
                <Button
                    variant={"secondary"}
                    className="justify-between w-[40%] border-x-2 rounded-[10px]"
                    onClick={onOpenSearch}
                >
                    <Search />
                    {"cmd+k"}
                </Button>
                {/* Note header right side */}
                <div className="flex gap-1 items-center">
                    <div className="flex items-center gap-1">
                        {isPending ? (
                            <LoaderPinwheel className="text-gray-500 duration-400 animate-spin size-4" />
                        ) : isError ? (
                            <Button size="icon-sm">
                                <CircleAlert className="size-4" />
                            </Button>
                        ) : (
                            <Check className="text-accent-foreground size-4" />
                        )}
                    </div>
                    <Profile />
                </div>
            </div>
        );
    }

    return (
        <div className={containerClass}>
            {/* Note header left side */}
            <div
                className={cn(
                    "flex gap-1 items-center rounded-xl text-primary",
                    !isMobile && open && "invisible pointer-events-none",
                )}
            >
                <SidebarTrigger />
            </div>
            <Button
                variant={"outline"}
                className="justify-between w-[40%] rounded-2xl border-0 bg-gray-100 text-muted-background"
                onClick={onOpenSearch}
            >
                <Search />
                {"cmd+k"}
            </Button>
            {/* Note header right side */}
            <div className="flex items-center">
                <Profile />
            </div>
        </div>
    );
}
