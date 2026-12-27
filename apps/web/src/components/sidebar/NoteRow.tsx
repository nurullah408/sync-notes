import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { MOBILE_ICON_BUTTON, MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import type { NoteItem } from "@/types/util-types/NoteItem";
import { Link, useLocation } from "@tanstack/react-router";
import { Ellipsis, FileText, Move, Trash } from "lucide-react";
import { useState } from "react";
import { useNoteMutations } from "@/hooks/useNoteMutations";
import { RenameInput } from "./RenameInput";
import { RenameMenuItem } from "./RenameMenuItem";

interface NoteRowProps {
    note: NoteItem;
    onMoveNote: (noteId: string) => void;
    onDelete: (itemType: "note", itemId: string) => Promise<void>;
}

export function NoteRow({ note, onDelete, onMoveNote }: NoteRowProps) {
    const location = useLocation();

    const active = location.pathname.includes(`/notes/${note.id}`);

    const [editing, setEditing] = useState(false);
    const { updateNoteMutation } = useNoteMutations({ noteId: note.id });

    const icon = (
        <FileText
            className={cn(
                "h-full size-4 shrink-0",
                active ? "text-primary-foreground" : "",
            )}
        />
    );

    return (
        <SidebarMenuItem
            key={note.id}
            className={cn(
                "flex shrink-0 items-center border relative rounded-xl overflow-hidden px-2",
                active ? "bg-primary text-primary-foreground" : "",
            )}
            style={{
                marginLeft: `${note.depth * 16}px`,
            }}
        >
            {editing ? (
                <div
                    className={cn(
                        "flex-6 flex h-9 items-center gap-2 overflow-hidden",
                        MOBILE_ROW,
                    )}
                >
                    {icon}
                    <RenameInput
                        name={note.title}
                        label="Note name"
                        onSave={(title) =>
                            updateNoteMutation.mutate({
                                id: note.id,
                                title,
                                updatedAt: new Date().toISOString(),
                            })
                        }
                        onClose={() => setEditing(false)}
                    />
                </div>
            ) : (
                <SidebarMenuButton
                    asChild
                    className={cn(
                        "p-0 hover:bg-transparent hover:text-none",
                        MOBILE_ROW,
                        active ? "bg-primary text-primary-foreground" : "",
                    )}
                >
                    <Link
                        className={cn(
                            "flex-6 py-0.5 flex items-center gap-2 text-center rounded-l-xl overflow-hidden",
                        )}
                        to={`/notes/$noteId`}
                        params={{ noteId: note.id }}
                    >
                        {icon}
                        <span className="text-ellipsis">{note.title}</span>
                    </Link>
                </SidebarMenuButton>
            )}
            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label={`Options for ${note.title}`}
                    className={cn(
                        "flex-0 rounded-md p-0.5 hover:bg-brand-500",
                        MOBILE_ICON_BUTTON,
                        active ? "bg-primary text-primary-foreground" : "",
                    )}
                >
                    <Ellipsis
                        className={cn(
                            "h-full size-4 hover:bg-brand-500 hover:text-white",
                            active ? "text-primary-foreground" : "",
                        )}
                    />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    align="start"
                    sideOffset={10}
                    collisionPadding={8}
                    className="flex flex-col gap-2 rounded-lg"
                >
                    <DropdownMenuItem asChild>
                        <Button
                            variant={"outline"}
                            className={cn("w-full rounded-sm", MOBILE_ROW)}
                            onClick={() => onMoveNote(note.id)}
                        >
                            <Move className="size-4" />
                            Move Note
                        </Button>
                    </DropdownMenuItem>
                    <RenameMenuItem onClick={() => setEditing(true)} />
                    <DropdownMenuItem asChild>
                        <Button
                            variant={"destructive"}
                            className={cn("w-full rounded-sm", MOBILE_ROW)}
                            onClick={() => onDelete("note", note.id)}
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
