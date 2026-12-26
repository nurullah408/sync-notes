import { Editor } from "@/components/LexicalEditor";
import { useDebouncedCallback } from "@/hooks/useDebounce.ts";
import { INITIAL_EDITOR_STATE } from "@/lib/constants";
import type { Note } from "@/types/entities/Note";
import { useParams } from "@tanstack/react-router";
import { $getRoot, type EditorState } from "lexical";
import { useEffect, useRef, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { noteQueryOptions } from "@/queries/notes.queries";
import { NoteBodySkeleton, NoteTitleSkeleton } from "./NoteLoader";
import { NoteProperties } from "./NoteProperties";
import { useNoteMutations } from "@/hooks/useNoteMutations";
import NoteHeader from "@/components/NoteHeader";
import { useKeepCaretVisible } from "@/hooks/useKeepCaretVisible";

export function Note() {
    const params = useParams({ from: "/_auth/notes/$noteId" });

    const { data, isLoading } = useQuery(noteQueryOptions(params.noteId));

    const { updateNoteMutation } = useNoteMutations({ noteId: params.noteId });

    const note = data?.data;

    // The title can also change from the sidebar while this note is open.
    const titleRef = useRef<HTMLInputElement>(null);
    const noteTitle = note?.title;
    useEffect(() => {
        const input = titleRef.current;
        if (!input || noteTitle === undefined) return;
        if (input !== document.activeElement) input.value = noteTitle;
    }, [noteTitle]);

    const scrollRef = useRef<HTMLDivElement>(null);
    useKeepCaretVisible(scrollRef);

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

    const onChangeTitle = (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.currentTarget;
        if (value === "" || value === undefined) {
            updateNoteTitle("Untitled");
            return;
        }
        updateNoteTitle(value);
    };

    const onEditorChange = (editorState: EditorState) => {
        updateNoteContent(editorState);
    };

    const title = note ? note.title : "Untitled";

    const content = note ? note.content : INITIAL_EDITOR_STATE;

    return (
        <div
            ref={scrollRef}
            className="rounded rounded-l-none h-full w-full flex flex-col overflow-y-auto overflow-x-hidden overscroll-contain"
        >
            <title>{`${note?.title || "Untitled"} | Sync Notes`}</title>
            <div className="sticky top-0 z-(--z-sticky) bg-background pb-2 [@media(max-height:30rem)]:relative">
                <NoteHeader />
                <div className="mt-2 mx-auto w-full max-w-editor">
                    {isLoading ? (
                        <NoteTitleSkeleton />
                    ) : (
                        <>
                            <label htmlFor="noteTitle" className="sr-only">
                                Note Title:
                            </label>
                            <input
                                key={`${params.noteId}-${note ? "new" : "old"}`}
                                ref={titleRef}
                                id="noteTitle"
                                name="noteTitle"
                                className="px-8 text-3xl max-md:text-2xl my-2 w-full text-ellipsis border-none font-extrabold focus:outline-none"
                                type="text"
                                placeholder="Untitled"
                                defaultValue={title}
                                onChange={onChangeTitle}
                            />
                        </>
                    )}
                </div>
            </div>
            <div className="relative mx-auto flex w-full max-w-editor flex-1 flex-col gap-2">
                {isLoading ? (
                    <NoteBodySkeleton />
                ) : (
                    <>
                        {note && (
                            <NoteProperties
                                key={note.id}
                                noteId={note.id}
                                createdAt={note.createdAt}
                                properties={note.properties}
                                save={updateNoteMutation.mutate}
                            />
                        )}
                        <hr />
                        <div className="flex-1 rounded-lg overflow-x-clip pb-16">
                            <Editor
                                className="px-8 w-full focus:outline-none"
                                placeholderClassName="absolute top-0 left-8 text-muted-foreground"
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
