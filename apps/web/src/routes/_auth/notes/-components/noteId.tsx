import { Editor } from "@/components/lexical-editor";
import { useDebouncedCallback } from "@/hooks/useDebounce.ts";
import { INITIAL_EDITOR_STATE } from "@/lib/constants";
import type { Note } from "@/types/entities/Note";
import { useParams } from "@tanstack/react-router";
import { $getRoot, type EditorState } from "lexical";
import { type ChangeEvent } from "react";
import { useGlobalStore } from "@/store/store.tsx";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/query-keys";
import { getNote } from "@/api/notes.api";
import { useNoteMutations } from "../-hooks/useNoteMutation";
import NoteHeader from "./NoteHeader";
import { NoteBodySkeleton, NoteTitleSkeleton } from "./NoteLoader";
import { NoteProperties } from "./NoteProperties";

export function Note() {
    const params = useParams({ from: "/_auth/notes/$noteId" });

    const openModal = useGlobalStore((state) => state.openModal);

    const { data, isLoading } = useQuery({
        queryKey: QUERY_KEYS.notesDetail(params.noteId),
        queryFn: () => getNote({ noteId: params.noteId }),
        staleTime: 5 * 60 * 1000,
    });

    const { updateNoteMutation } = useNoteMutations({ noteId: params.noteId });

    const note = data?.data;

    const updateNoteTitle = useDebouncedCallback((title: string) => {
        updateNoteMutation.mutate({
            id: params.noteId,
            title,
            updatedAt: new Date().toISOString(),
        });
    }, 500);

    const updateNoteContent = useDebouncedCallback(
        (editorState: EditorState) => {
            const { json, textContent } = editorState.read(() => {
                const root = $getRoot();
                const json = root.isEmpty()
                    ? INITIAL_EDITOR_STATE // This is already stringified
                    : JSON.stringify(editorState.toJSON());
                return { json, textContent: root.getTextContent() };
            });

            updateNoteMutation.mutate({
                id: params.noteId,
                content: json,
                searchContent: textContent,
                updatedAt: new Date().toISOString(),
            });
        },
        500,
    );

    function onOpenSearch() {
        openModal("GLOBAL_SEARCH", null);
    }

    function onChangeTitle(event: ChangeEvent<HTMLInputElement>) {
        const { value } = event.currentTarget;
        if (value === "" || value === undefined) {
            updateNoteTitle("Untitled");
            return;
        }
        updateNoteTitle(value);
    }

    function onEditorChange(editorState: EditorState) {
        updateNoteContent(editorState);
    }

    const title = note ? note.title : "Untitled";

    const content = note ? note.content : INITIAL_EDITOR_STATE;

    return (
        // The whole pane is the one scroll container (as in Notion): the scrollbar
        // sits on its right edge; properties and editor scroll under the pinned
        // header + title.
        <div className="px-4 border rounded h-full w-full flex flex-col overflow-y-auto overflow-x-hidden overscroll-contain">
            <title>{`${note?.title || "Untitled"} | Sync Notes`}</title>
            {/* Header and title, pinned together while the page scrolls under them
                (one block, so the title needs no hardcoded offset). Owns the top
                padding, so scrolled content can't show through a strip above it;
                pb-2 keeps the title's bottom margin inside the background. */}
            <div className="sticky top-0 z-(--z-sticky) bg-background pt-2 pb-2">
                <NoteHeader
                    onOpenSearch={onOpenSearch}
                    isPending={updateNoteMutation.isPending}
                    isError={updateNoteMutation.isError}
                />
                {/* Same reading column as the content below; the header row
                    above stays full width. */}
                <div className="mx-auto w-full max-w-editor">
                    {isLoading ? (
                        <NoteTitleSkeleton />
                    ) : (
                        <>
                            <label htmlFor="noteTitle" className="sr-only">
                                Note Title:
                            </label>
                            <input
                                key={`${params.noteId}-${note ? "new" : "old"}`}
                                id="noteTitle"
                                name="noteTitle"
                                className="px-8 text-3xl my-2 w-full border-none font-extrabold focus:outline-none"
                                type="text"
                                placeholder="Untitled"
                                defaultValue={title}
                                onChange={onChangeTitle}
                            />
                        </>
                    )}
                </div>
            </div>
            {/* Not a scroll container: grows with its content so the pane scrolls.
                A fixed reading width (--container-editor), centred: when the
                sidebar collapses the pane widens but the text keeps its width, so
                lines never re-wrap; the column just glides to the new centre. */}
            <div className="relative mx-auto flex w-full max-w-editor flex-1 flex-col gap-2">
                {isLoading ? (
                    <NoteBodySkeleton />
                ) : (
                    <>
                        {note && (
                            <NoteProperties
                                // Rows hold local drafts; remount per note so they reset.
                                key={note.id}
                                noteId={note.id}
                                createdAt={note.createdAt}
                                properties={note.properties}
                                save={updateNoteMutation.mutate}
                            />
                        )}
                        <hr />
                        {/* Grows with its content (fills the space when short). No vertical
                            overflow here: a scroll container in a flex column gets
                            min-height 0 and shrinks, giving the editor its own scrollbar.
                            `overflow-x-clip` clips sideways without becoming one. */}
                        <div className="flex-1 rounded-lg overflow-x-clip">
                            <Editor
                                // No `overflow-hidden` here: it clipped the ink of raised
                                // inline content (superscript) against the root's top edge.
                                // This wrapper clips x; the scrolling pane clips y.
                                className="px-8 w-full focus:outline-none"
                                placeholderClassName="absolute top-0 left-8 text-gray-400"
                                initialContent={content}
                                onChange={onEditorChange}
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
