import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useSidebarMutations } from "@/hooks/useSidebarMutations";
import { MOBILE_ICON_BUTTON, MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import type { FolderItem } from "@/types/util-types/FolderItem";
import {
    ChevronsRight,
    Ellipsis,
    FilePlus,
    FolderClosed,
    FolderOpen,
    Trash,
} from "lucide-react";
import type { Dispatch, MouseEvent, SetStateAction } from "react";
import { RenameInput } from "./RenameInput";
import { RenameMenuItem } from "./RenameMenuItem";

interface FolderRowProps {
    folder: FolderItem;
    isOpen: boolean;
    editing: boolean;
    setEditing: Dispatch<SetStateAction<Set<string>>>;
    onToggle: () => void;
    onAddNote: (folderId: string) => Promise<void>;
    onDelete: (itemType: "folder", itemId: string) => Promise<void>;
}

export function FolderRow({
    folder,
    isOpen,
    editing,
    setEditing,
    onToggle,
    onAddNote,
    onDelete,
}: FolderRowProps) {
    const { updateFolderMutation } = useSidebarMutations();

    const setIsEditing = (editing: boolean) => {
        if (editing) {
            setEditing((prev) => {
                const newSet = new Set(prev);
                newSet.add(folder.id);
                return newSet;
            });
        } else {
            setEditing((prev) => {
                const newSet = new Set(prev);
                if (newSet.has(folder.id)) {
                    newSet.delete(folder.id);
                }
                return newSet;
            });
        }
    };

    const FolderIcon = isOpen ? FolderOpen : FolderClosed;

    const onToggleClick = () => {
        if (!editing) onToggle();
    };

    const onMouseDown = (event: MouseEvent) => {
        if (editing && !(event.target instanceof HTMLInputElement)) {
            event.preventDefault();
        }
    };

    const onDoubleClick = (event: MouseEvent) => {
        if (editing) return;
        event.preventDefault();
        event.stopPropagation();
        setIsEditing(true);
    };

    return (
        <SidebarMenuItem
            key={folder.id}
            className={cn(
                "flex shrink-0 items-center border relative rounded-xl overflow-hidden px-2",
            )}
        >
            <SidebarMenuButton
                asChild
                className={cn(
                    "p-0 overflow-hidden hover:bg-transparent hover:text-none",
                    MOBILE_ROW,
                )}
            >
                <div
                    className={cn(
                        "flex-6 flex items-center gap-2 text-center rounded-l-xl overflow-hidden",
                    )}
                    onMouseDown={onMouseDown}
                    onDoubleClick={onDoubleClick}
                >
                    <button
                        type="button"
                        aria-label={`${isOpen ? "Collapse" : "Expand"} ${folder.name}`}
                        aria-expanded={isOpen}
                        className={cn(
                            "group/toggle rounded-md p-1 transition-colors duration-(--duration-fast) ease-standard hover:bg-accent hover:text-accent-foreground",
                            MOBILE_ICON_BUTTON,
                        )}
                        onClick={onToggleClick}
                        onDoubleClick={(event) => event.stopPropagation()}
                    >
                        <FolderIcon
                            className={cn(
                                "size-4",
                                !editing &&
                                    "group-hover/menu-item:hidden group-focus-visible/toggle:hidden",
                            )}
                        />
                        {!editing && (
                            <ChevronsRight
                                className={cn(
                                    "hidden size-4 transition-transform duration-(--duration-fast) ease-standard group-hover/menu-item:block group-focus-visible/toggle:block",
                                    isOpen && "rotate-90",
                                )}
                            />
                        )}
                    </button>
                    {editing ? (
                        <RenameInput
                            name={folder.name}
                            label="Folder name"
                            onSave={(name) =>
                                updateFolderMutation.mutate({
                                    id: folder.id,
                                    name,
                                })
                            }
                            onClose={() => setIsEditing(false)}
                        />
                    ) : (
                        <span className="text-ellipsis"> {folder.name}</span>
                    )}
                </div>
            </SidebarMenuButton>
            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label={`Options for ${folder.name}`}
                    className={cn(
                        "flex-0 rounded-md p-0.5 hover:bg-brand hover:text-brand-foreground",
                        MOBILE_ICON_BUTTON,
                    )}
                >
                    <Ellipsis className={cn("h-full size-4")} />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="end"
                    sideOffset={10}
                    collisionPadding={8}
                    className="flex flex-col gap-2 rounded-lg"
                >
                    <DropdownMenuItem asChild>
                        <Button
                            variant={"outline"}
                            className={cn("w-full rounded-sm", MOBILE_ROW)}
                            onClick={() => onAddNote(folder.id)}
                        >
                            <FilePlus className="size-4" />
                            New note
                        </Button>
                    </DropdownMenuItem>
                    <RenameMenuItem onClick={() => setIsEditing(true)} />
                    <DropdownMenuItem asChild>
                        <Button
                            variant={"destructive"}
                            className={cn("w-full rounded-sm", MOBILE_ROW)}
                            onClick={() => onDelete("folder", folder.id)}
                        >
                            <Trash className="size-4" />
                            Delete
                        </Button>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </SidebarMenuItem>
    );
}
