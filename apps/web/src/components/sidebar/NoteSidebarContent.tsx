import { Button } from "@/components/ui/button";
import {
    SidebarContent,
    SidebarFooter,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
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
import { MOBILE_ICON_BUTTON } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import FlatItem from "@/components/FlatItem";
import { useSidebarMutations } from "@/hooks/useSidebarMutations";

export function NotesSidebarContent() {
    const navigate = useNavigate();
    const location = useLocation();
    const { isMobile } = useSidebar();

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

    const createButtons = (
        <div className="flex items-center gap-2">
            <Button
                aria-label="New note"
                onClick={() => onCreateNewNote()}
                variant="outline"
                size="icon-sm"
                className={cn("rounded-[10px]", MOBILE_ICON_BUTTON)}
            >
                <Plus className="size-4" />
            </Button>
            <Button
                aria-label="New folder"
                onClick={onCreateNewFolder}
                variant="outline"
                size="icon-sm"
                className={cn("rounded-[10px]", MOBILE_ICON_BUTTON)}
            >
                <FolderPlus className="size-4" />
            </Button>
        </div>
    );

    const list = (
        <>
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
        </>
    );

    // Phones put the actions in a bar at the bottom, within reach of a thumb.
    if (isMobile) {
        return (
            <>
                <SidebarContent className="px-2 mt-2">{list}</SidebarContent>
                <SidebarFooter className="flex-row items-center justify-between border-t">
                    {createButtons}
                    <Button
                        aria-label="Search"
                        variant="outline"
                        size="icon-sm"
                        className={cn("rounded-[10px]", MOBILE_ICON_BUTTON)}
                        onClick={onOpenSearch}
                    >
                        <Search />
                    </Button>
                </SidebarFooter>
            </>
        );
    }

    return (
        <SidebarContent className="px-2 mt-2">
            <div>
                <Button
                    variant={"outline"}
                    className="justify-start w-full rounded-md border-0 bg-background text-muted-foreground"
                    onClick={onOpenSearch}
                >
                    <Search /> Search
                </Button>
            </div>
            {createButtons}
            {list}
        </SidebarContent>
    );
}
