import { cn } from "@/lib/utils";
import type { FlatListItem } from "@/types/util-types/FlatListItem";
import type { NoteItem } from "@/types/util-types/NoteItem";
import type { Dispatch, SetStateAction } from "react";
import { FolderRow } from "./sidebar/FolderRow";
import { NoteRow } from "./sidebar/NoteRow";

type FlatItemProps = {
    visibleItems: FlatListItem[];
    item: FlatListItem;
    collapsedFolders: Record<string, boolean>;
    editingFolders: Set<string>;
    setEditingFolders: Dispatch<SetStateAction<Set<string>>>;
    toggleFolder: (folderId: string) => void;
    onAddNote: (folderId: string) => Promise<void>;
    onMoveNote: (noteId: string) => void;
    onDelete: (itemType: "folder" | "note", itemId: string) => Promise<void>;
};

export default function FlatItem({
    visibleItems,
    item,
    collapsedFolders,
    editingFolders,
    setEditingFolders,
    toggleFolder,
    onAddNote,
    onMoveNote,
    onDelete,
}: FlatItemProps) {
    if (item.type === "folder") {
        const folderChildren = visibleItems.filter(
            (i) => i.type === "note" && i.folderId === item.id,
        ) as NoteItem[];
        return (
            <div key={item.id}>
                <FolderRow
                    folder={{ ...item }}
                    isOpen={!collapsedFolders[item.id]}
                    onAddNote={onAddNote}
                    onDelete={onDelete}
                    editing={editingFolders.has(item.id)}
                    setEditing={setEditingFolders}
                    onToggle={() => toggleFolder(item.id)}
                />
                <div
                    className={cn(
                        "mt-1 grid transition-[grid-template-rows,opacity] duration-(--duration-slow) ease-standard",
                        collapsedFolders[item.id]
                            ? "grid-rows-[0fr] opacity-0"
                            : "grid-rows-[1fr] opacity-100",
                    )}
                >
                    <div className="grid min-h-0 gap-1 overflow-hidden">
                        {folderChildren.map((note: NoteItem) => (
                            <NoteRow
                                key={note.id}
                                note={{ ...note }}
                                onMoveNote={(noteId: string) =>
                                    onMoveNote(noteId)
                                }
                                onDelete={onDelete}
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }
    if (!item.folderId) {
        return (
            <NoteRow
                key={item.id}
                note={{ ...item }}
                onMoveNote={(noteId) => onMoveNote(noteId)}
                onDelete={onDelete}
            />
        );
    }
    return null;
}
