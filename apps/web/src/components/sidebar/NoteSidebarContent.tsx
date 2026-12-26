import { Button } from "@/components/ui/button";
import { SidebarContent, SidebarMenuItem } from "@/components/ui/sidebar";
import { sidebarQueryOptions } from "@/queries/sidebar.queries";
import { useQuery } from "@tanstack/react-query";
import { FolderPlus, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { createNewNote } from "@/lib/factories/notes.factory";
import { useLocation, useNavigate } from "@tanstack/react-router";
import type { NoteMeta } from "@/types/entities/Note";
import { createNewFolder } from "@/lib/factories/folders.factory";
import { useGlobalStore } from "@/store/store";
import { buildFlatList } from "@/lib/sidebar-utils";
import { MOBILE_ICON_BUTTON, MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import FlatItem from "@/components/FlatItem";
import { useSidebarMutations } from "@/hooks/useSidebarMutations";

export function NotesSidebarContent() {
    const navigate = useNavigate();
    const location = useLocation();

    const openModal = useGlobalStore((state) => state.openModal);

    const onOpenSearch = () => {
        openModal("GLOBAL_SEARCH", null);
    };

    const { data, isLoading } = useQuery(sidebarQueryOptions);

    const {
        createNoteMutation,
        deleteNoteMutation,
        createFolderMutation,
        deleteFolderMutation,
    } = useSidebarMutations();

    const [collapsedFolders, setCollapsedFolders] = useState<
        Record<string, boolean>
    >({});

    const [editingFolders, setEditingFolders] = useState<Set<string>>(
        new Set(),
    );

    const toggleFolder = (folderId: string) => {
        setCollapsedFolders((prev) => ({
            ...prev,
            [folderId]: !prev[folderId],
        }));
    };

    const onCreateNewNote = async (folderId: string | null = null) => {
        const note = createNewNote({ folderId });
        if (folderId) {
            setCollapsedFolders((prev) => ({ ...prev, [folderId]: false }));
        }
        await createNoteMutation.mutateAsync(note);
        await navigate({ to: `/notes/$noteId`, params: { noteId: note.id } });
    };

    const onCreateNewFolder = async () => {
        const folder = createNewFolder();
        await createFolderMutation.mutateAsync(folder);
        setEditingFolders((prev) => {
            const newSet = new Set(prev);
            newSet.add(folder.id);
            return newSet;
        });
    };

    const deleteNote = async (notes: NoteMeta[], noteId: string) => {
        if (!data) return;
        const active = location.pathname.includes(`/notes/${noteId}`);
        let currentIndex: number | undefined;
        let nextNoteId: string | undefined;
        if (active) {
            if (notes && notes.length > 1) {
                currentIndex = notes.findIndex((n) => n.id === noteId);
                if (currentIndex !== -1) {
                    const candidate =
                        currentIndex === notes.length - 1
                            ? notes[currentIndex - 1]
                            : notes[currentIndex + 1];
                    if (candidate) nextNoteId = candidate.id;
                }
            }
        }
        await deleteNoteMutation.mutateAsync(noteId);

        if (nextNoteId) {
            await navigate({
                to: "/notes/$noteId",
                params: { noteId: nextNoteId },
            });
        }
    };

    const deleteFolder = async (notes: NoteMeta[], folderId: string) => {
        let nextNoteId: string | undefined;
        await deleteFolderMutation.mutateAsync(folderId);
        const noteId = location.pathname.split("/").reverse()[0];
        const inFolder = notes.find(
            (n) => n.id === noteId && n.folderId === folderId,
        );
        if (inFolder) {
            const nextNoteIndex = notes.findIndex(
                (note) => note.folderId !== folderId,
            );
            if (nextNoteIndex === -1) {
                await navigate({ to: "/notes" });
            } else {
                const nextNote = notes[nextNoteIndex];
                if (!nextNote) {
                    await navigate({ to: "/notes" });
                    return;
                }
                nextNoteId = nextNote.id;
                await navigate({
                    to: "/notes/$noteId",
                    params: { noteId: nextNoteId },
                });
            }
        }
    };

    const onDelete = async (itemType: "folder" | "note", itemId: string) => {
        if (!data) return;
        const { notes } = data.data;

        if (itemType === "note") {
            await deleteNote(notes, itemId);
        } else {
            await deleteFolder(notes, itemId);
        }
    };

    const onMoveNote = (noteId: string) => {
        openModal("MOVE_NOTE", { noteId });
    };

    const visibleItems = useMemo(() => {
        if (isLoading || !data) return [];
        const { notes, folders } = data.data;
        return buildFlatList(notes, folders, collapsedFolders);
    }, [data, collapsedFolders, isLoading]);

    return (
        <SidebarContent className="px-2 mt-2">
            <div>
                <Button
                    variant={"outline"}
                    className={cn(
                        "justify-start w-full rounded-md border-0 bg-background text-muted-foreground",
                        MOBILE_ROW,
                    )}
                    onClick={onOpenSearch}
                >
                    <Search /> Search
                </Button>
            </div>
            <div className="flex items-center gap-2">
                <Button
                    onClick={() => onCreateNewNote()}
                    variant="outline"
                    size="icon-sm"
                    className={cn("rounded-[10px]", MOBILE_ICON_BUTTON)}
                >
                    <Plus className="size-4" />
                </Button>
                <Button
                    onClick={onCreateNewFolder}
                    variant="outline"
                    size="icon-sm"
                    className={cn("rounded-[10px]", MOBILE_ICON_BUTTON)}
                >
                    <FolderPlus className="size-4" />
                </Button>
            </div>
            {isLoading
                ? Array.from({ length: 10 }).map((_, i) => (
                      <SidebarMenuItem
                          key={i}
                          className="w-full flex justify-center rounded-xl overflow-hidden duration-400 animate-pulse"
                      />
                  ))
                : visibleItems?.map((item) =>
                      FlatItem({
                          visibleItems,
                          item,
                          collapsedFolders,
                          editingFolders,
                          setEditingFolders,
                          toggleFolder,
                          onAddNote: onCreateNewNote,
                          onMoveNote,
                          onDelete,
                      }),
                  )}
        </SidebarContent>
    );
}
