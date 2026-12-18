import { Button } from "@/components/ui/button";
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { FolderPlus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { buildFlatList } from "@/lib/sidebar-utils.ts";
import { useGlobalStore } from "@/store/store.tsx";
import { useQuery } from "@tanstack/react-query";
import { getSidebar } from "@/api/sidebar.api";
import { createNewNote } from "@/lib/factories/notes.factory";
import { createNewFolder } from "@/lib/factories/folders.factory";
import { useSidebarMutations } from "../-hooks/useSidebarMutations";
import { QUERY_KEYS } from "@/lib/query-keys";
import FlatItem from "@/components/flat-item";
import type { NoteMeta } from "@/types/entities/Note";

export function AppSidebar() {
    const navigate = useNavigate();
    const location = useLocation();

    const openModal = useGlobalStore((state) => state.openModal);

    const { data, isLoading } = useQuery({
        queryKey: QUERY_KEYS.sidebar,
        queryFn: getSidebar,
        staleTime: 1000 * 60 * 5,
    });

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

    const onCreateNewNote = async () => {
        const note = createNewNote();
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
        <Sidebar>
            <SidebarHeader className="flex-row items-center justify-between font-bold text-primary px-2">
                <SidebarTrigger className="rounded-xl" />
            </SidebarHeader>
            <SidebarContent className="px-2 mt-2">
                <div className="flex items-center gap-2">
                    <Button
                        onClick={onCreateNewNote}
                        variant="outline"
                        size="icon-sm"
                        className="rounded-[10px]"
                    >
                        <Plus className="size-4" />
                    </Button>
                    <Button
                        onClick={onCreateNewFolder}
                        variant="outline"
                        size="icon-sm"
                        className="rounded-[10px]"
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
                              onMoveNote,
                              onDelete,
                          }),
                      )}
            </SidebarContent>
        </Sidebar>
    );
}
