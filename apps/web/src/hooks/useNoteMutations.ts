import { updateNote } from "@/api/notes.api";
import { queryClient } from "@/lib/query-client";
import { noteQueryOptions } from "@/queries/notes.queries";
import { sidebarQueryOptions } from "@/queries/sidebar.queries";
import { showRetryCountdownToast } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";

type UseNoteMutationsParams = {
    noteId: string | undefined;
};

export function useNoteMutations({ noteId }: UseNoteMutationsParams) {
    const updateNoteMutation = useMutation({
        mutationKey: ["notes", "update"],
        mutationFn: updateNote,
        scope: {
            id: `note-${noteId}`,
        },
        retry: 3,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        onMutate: async (variables) => {
            if (!noteId) return;
            const noteQueryKey = noteQueryOptions(noteId).queryKey;
            const sidebarQueryKey = sidebarQueryOptions.queryKey;
            // prevent an in-flight request
            await Promise.all([
                queryClient.cancelQueries({ queryKey: noteQueryKey }),
                queryClient.cancelQueries({ queryKey: sidebarQueryKey }),
            ]);

            const previousNote =
                queryClient.getQueryData(noteQueryKey);

            const previousSidebar =
                queryClient.getQueryData(
                    sidebarQueryKey,
                );
            // Note Detail Update
            queryClient.setQueryData(noteQueryKey, (old) => {
                if (!old) return old;
                const { id: _id, ...patch } = variables;

                return {
                    ...old,
                    data: {
                        ...old.data,
                        ...patch,
                    },
                };
            });

            //Sidebar Update
            if (variables.title !== undefined) {
                queryClient.setQueryData(
                    sidebarQueryKey,
                    (old) => {
                        if (!old) return old;

                        return {
                            ...old,
                            data: {
                                ...old.data,
                                notes: old.data.notes.map((note) =>
                                    note.id === variables.id
                                        ? {
                                              ...note,
                                              title:
                                                  variables.title ?? "Untitled",
                                          }
                                        : note,
                                ),
                            },
                        };
                    },
                );
            }

            return {
                previousNote,
                previousSidebar,
                noteQueryKey,
                sidebarQueryKey,
            };
        },
        onError: (_error, _variables, context) => {
            // Show error for note if request fails.
            if (context?.previousNote) {
                showRetryCountdownToast(10, _error?.message);
            }
            // Roll back sidebar if request fails
            if (context?.previousSidebar) {
                queryClient.setQueryData(
                    context.sidebarQueryKey,
                    context.previousSidebar,
                );
            }
        },
        onSuccess: (response, variables) => {
            // Reconcile the cache with the server's authoritative response.
            // The cache holds the ApiResponse wrapper; the note is `data`.
            queryClient.setQueryData(
                noteQueryOptions(variables.id).queryKey,
                (old) =>
                    old
                        ? {
                              ...old,
                              data: {
                                  ...old.data,
                                  updatedAt: response.data.updatedAt,
                              },
                          }
                        : old,
            );
        },
    });

    const moveNoteMutation = useMutation({
        mutationKey: ["notes", "update"],
        mutationFn: updateNote,
        scope: {
            id: `note-${noteId}`,
        },
        onMutate: async (variables) => {
            const sidebarQueryKey = sidebarQueryOptions.queryKey;
            // prevent an in-flight request
            await Promise.all([
                queryClient.cancelQueries({ queryKey: sidebarQueryKey }),
            ]);

            const previousSidebar =
                queryClient.getQueryData(
                    sidebarQueryKey,
                );

            //Sidebar Update
            // A local keeps the narrowing inside the updater callback.
            const { folderId } = variables;
            if (folderId !== undefined) {
                queryClient.setQueryData(
                    sidebarQueryKey,
                    (old) => {
                        if (!old) return old;

                        return {
                            ...old,
                            data: {
                                ...old.data,
                                notes: old.data.notes.map((note) =>
                                    note.id === variables.id
                                        ? {
                                              ...note,
                                              folderId,
                                          }
                                        : note,
                                ),
                            },
                        };
                    },
                );
            }

            return {
                previousSidebar,
                sidebarQueryKey,
            };
        },
        onError: (_error, _variables, context) => {
            // Roll back sidebar if request fails
            if (context?.previousSidebar) {
                queryClient.setQueryData(
                    context.sidebarQueryKey,
                    context.previousSidebar,
                );
            }
        },
        onSuccess: (response, variables) => {
            // Reconcile the cache with the server's authoritative response.
            queryClient.setQueryData(
                noteQueryOptions(variables.id).queryKey,
                (old) =>
                    old
                        ? {
                              ...old,
                              data: {
                                  ...old.data,
                                  folderId: response.data.folderId,
                              },
                          }
                        : old,
            );
        },
    });

    return {
        updateNoteMutation,
        moveNoteMutation,
    };
}
