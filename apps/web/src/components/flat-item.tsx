import { cn } from "@/lib/utils";
import { FolderRow } from "@/routes/_auth/notes/-components/FolderRow";
import { NoteRow } from "@/routes/_auth/notes/-components/NoteRow";
import type { FlatListItem } from "@/types/util-types/FlatListItem";
import type { NoteItem } from "@/types/util-types/NoteItem";
import type { Dispatch, SetStateAction } from "react";

type FlatItemProps = {
    visibleItems: FlatListItem[];
    item: FlatListItem;
    collapsedFolders: Record<string, boolean>;
    editingFolders: Set<string>;
    setEditingFolders: Dispatch<SetStateAction<Set<string>>>;
    toggleFolder: (folderId: string) => void;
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
                    onDelete={onDelete}
                    editing={editingFolders.has(item.id)}
                    setEditing={setEditingFolders}
                    onToggle={() => toggleFolder(item.id)}
                />
                <div
                    className={cn(
                        "overflow-hidden mt-2 transition-[max-height,opacity] duration-300 ease-in-out",
                        collapsedFolders[item.id]
                            ? "max-h-0 opacity-0"
                            : "max-h-25 opacity-100",
                    )}
                >
                    {folderChildren.map((note: NoteItem) => (
                        <NoteRow
                            key={note.id}
                            note={{ ...note }}
                            onMoveNote={(noteId: string) => onMoveNote(noteId)}
                            onDelete={onDelete}
                        />
                    ))}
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
