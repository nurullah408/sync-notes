import { useDebouncedCallback } from "@/hooks/useDebounce";
import { queryClient } from "@/lib/query-client";
import { noteQueryOptions } from "@/queries/notes.queries";
import type { Note } from "@/types/entities/Note";
import type { NoteProperty } from "@sync-notes/shared";

/** `updateNoteMutation.mutate` from the page, so its saving indicator covers properties. */
export type SaveNote = (patch: Partial<Note> & { id: string }) => void;

/**
 * "debounced" for typing (text, number, url, email, names);
 * "immediate" for discrete changes (checkbox, select, add/remove/move/type).
 */
export type PropertySaveMode = "debounced" | "immediate";

export type EditProperties = (
    update: (properties: NoteProperty[]) => NoteProperty[],
    mode: PropertySaveMode,
) => void;

const SAVE_DELAY_MS = 500;

function readProperties(noteId: string): NoteProperty[] {
    return (
        queryClient.getQueryData(
            noteQueryOptions(noteId).queryKey,
        )?.data.properties ?? []
    );
}

function writeProperties(noteId: string, properties: NoteProperty[]) {
    queryClient.setQueryData(
        noteQueryOptions(noteId).queryKey,
        (old) =>
            old ? { ...old, data: { ...old.data, properties } } : old,
    );
}

/**
 * Property edits for one note. Every save sends the whole array, so:
 * 1. each edit applies to the *current* cached array and writes it back at once;
 * 2. a save reads the cache when it fires, never a snapshot from an earlier edit.
 * An immediate save can leave a debounced one pending; that one then re-sends
 * the same latest array, which is redundant but never stale. A pending save is
 * flushed, not dropped, on unmount (see useDebouncedCallback).
 */
export function useNoteProperties(noteId: string, save: SaveNote) {
    const saveLatest = () => {
        save({
            id: noteId,
            properties: readProperties(noteId),
            updatedAt: new Date().toISOString(),
        });
    };
    const saveLatestDebounced = useDebouncedCallback(
        saveLatest,
        SAVE_DELAY_MS,
    );

    const edit: EditProperties = (update, mode) => {
        writeProperties(noteId, update(readProperties(noteId)));
        if (mode === "immediate") {
            saveLatest();
        } else {
            saveLatestDebounced();
        }
    };

    return { edit };
}
