import { getNote, searchNotes } from "@/api/notes.api";
import { queryOptions } from "@tanstack/react-query";

export const noteQueryOptions = (noteId: string) =>
    queryOptions({
        queryKey: ["notesAll", "detail", noteId],
        queryFn: () => getNote({ noteId }),
        staleTime: 1000 * 60 * 5,
    });

export const noteSearchQueryOptions = (search: string) =>
    queryOptions({
        queryKey: ["notes", "search", search],
        queryFn: () => searchNotes(search),
        enabled: search.length > 0,
    });
