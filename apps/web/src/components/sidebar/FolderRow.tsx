import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useSidebarMutations } from "@/hooks/useSidebarMutations";
import { cn } from "@/lib/utils";
import type { FolderItem } from "@/types/util-types/FolderItem";
import { Ellipsis, FolderClosed, FolderOpen, Trash } from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type Dispatch,
    type KeyboardEvent,
    type MouseEvent,
    type SetStateAction,
} from "react";

interface FolderRowProps {
    folder: FolderItem;
    isOpen: boolean;
    editing: boolean;
    setEditing: Dispatch<SetStateAction<Set<string>>>;
    onToggle: () => void;
    onDelete: (itemType: "folder", itemId: string) => Promise<void>;
}

export function FolderRow({
    folder,
    isOpen,
    editing,
    setEditing,
    onToggle,
    onDelete,
}: FolderRowProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [name, setName] = useState(folder.name);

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

    const onToggleClick = () => {
        if (!editing) onToggle();
    };

    const onMouseDown = (event: MouseEvent) => {
        if (editing && event.target !== inputRef.current) {
            event.preventDefault();
        }
    };

    const onDoubleClick = (event: MouseEvent) => {
        if (editing) return;
        event.preventDefault();
        event.stopPropagation();
        setIsEditing(true);
        inputRef.current?.focus();
    };

    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
        event.preventDefault();
        setName(event.currentTarget.value);
    };

    const handleSave = async () => {
        if (name.trim() && name !== folder.name) {
            await updateFolderMutation.mutateAsync({ id: folder.id, name });
        }
        setIsEditing(false);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            void handleSave();
            return;
        }
        if (event.key === "Escape") {
            setName(folder.name);
            setIsEditing(false);
        }
    };

    useEffect(() => {
        if (!editing) return;
        inputRef?.current?.select();
        inputRef?.current?.focus();
    }, [editing]);

    return (
        <SidebarMenuItem
            key={folder.id}
            className={cn(
                "flex items-center border relative rounded-xl overflow-hidden px-2",
            )}
        >
            <SidebarMenuButton
                asChild
                className={cn(
                    "p-0 overflow-hidden hover:bg-transparent hover:text-none",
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
                        className="rounded-md p-1 transition-colors duration-(--duration-fast) ease-(--ease-standard) hover:bg-accent hover:text-accent-foreground"
                        onClick={onToggleClick}
                        onDoubleClick={(event) => event.stopPropagation()}
                    >
                        {isOpen ? (
                            <FolderOpen className="size-4" />
                        ) : (
                            <FolderClosed className="size-4" />
                        )}
                    </button>
                    {editing ? (
                        <Input
                            className="text-ellipsis"
                            ref={inputRef}
                            value={name}
                            onChange={onChange}
                            onBlur={handleSave}
                            onKeyDown={onKeyDown}
                        />
                    ) : (
                        <span className="text-ellipsis"> {folder.name}</span>
                    )}
                </div>
            </SidebarMenuButton>
            <DropdownMenu>
                <DropdownMenuTrigger
                    className={cn(
                        "flex-0 rounded-md p-0.5 hover:bg-brand hover:text-brand-foreground",
                    )}
                >
                    <Ellipsis className={cn("h-full size-4")} />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="end"
                    sideOffset={10}
                    className="rounded-lg"
                >
                    <DropdownMenuItem asChild>
                        <Button
                            variant={"destructive"}
                            className="w-full rounded-sm"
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
