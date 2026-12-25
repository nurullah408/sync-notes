import { updateNote } from "@/api/notes.api";
import { createNewNote } from "@/lib/factories/notes.factory";
import { queryClient } from "@/lib/query-client";
import { QUERY_KEYS } from "@/lib/query-keys";
import type { Note } from "@/types/entities/Note";
import type { ApiResponse } from "@/types/response/ApiResponse";
import type { NoteProperty } from "@sync-notes/shared";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNoteMutations } from "../../-hooks/useNoteMutation";
import { NoteProperties } from "./NoteProperties";

vi.mock("@/api/notes.api", () => ({ updateNote: vi.fn() }));

const A: NoteProperty = { id: crypto.randomUUID(), name: "A", type: "checkbox", value: false };
const B: NoteProperty = { id: crypto.randomUUID(), name: "B", type: "checkbox", value: false };

/** The real page wiring: saves go through useNoteMutations, as in noteId.tsx. */
function NotePage({ noteId }: { noteId: string }) {
    const { updateNoteMutation } = useNoteMutations({ noteId });
    const { data } = useQuery<ApiResponse<Note>>({
        queryKey: QUERY_KEYS.notesDetail(noteId),
        queryFn: () => Promise.reject(new Error("tests seed the cache")),
        enabled: false,
    });
    if (!data) return null;
    return (
        <NoteProperties
            noteId={noteId}
            createdAt={data.data.createdAt}
            properties={data.data.properties}
            save={updateNoteMutation.mutate}
        />
    );
}

/** Each PATCH stays in flight until the test releases it. */
function holdRequests(note: Note) {
    const inFlight: (() => void)[] = [];
    vi.mocked(updateNote).mockImplementation(
        () =>
            new Promise((resolve) => {
                inFlight.push(() =>
                    resolve({ statusCode: 200, message: "OK", data: note }),
                );
            }),
    );
    return {
        releaseNext: () => inFlight.shift()?.(),
        sent: () => vi.mocked(updateNote).mock.calls.map(([body]) => body),
    };
}

describe("NoteProperties with the real note mutation", () => {
    afterEach(() => {
        queryClient.clear();
    });

    it("keeps a newer edit when an older queued save starts", async () => {
        const note = createNewNote({ properties: [A, B] });
        queryClient.setQueryData<ApiResponse<Note>>(QUERY_KEYS.notesDetail(note.id), {
            statusCode: 200,
            message: "OK",
            data: note,
        });
        const requests = holdRequests(note);
        const user = userEvent.setup();
        render(
            <QueryClientProvider client={queryClient}>
                <NotePage noteId={note.id} />
            </QueryClientProvider>,
        );
        const boxA = screen.getByRole("checkbox", { name: "A" });
        const boxB = screen.getByRole("checkbox", { name: "B" });

        await user.click(boxA); // save 1: in flight
        await vi.waitFor(() => expect(requests.sent()).toHaveLength(1));
        await user.click(boxB); // save 2: queued behind it, carrying A = on
        await user.click(boxA); // save 3: queued, A = off
        expect(boxA).not.toBeChecked();

        requests.releaseNext(); // save 2 starts
        await vi.waitFor(() => expect(requests.sent()).toHaveLength(2));
        // Save 2's optimistic update must not bring back its older A = on.
        expect(boxA).not.toBeChecked();
        expect(boxB).toBeChecked();

        requests.releaseNext();
        await vi.waitFor(() => expect(requests.sent()).toHaveLength(3));
        requests.releaseNext();
        const last = requests.sent().at(-1)?.properties;
        expect(last?.map((p) => p.value)).toEqual([false, true]);
        expect(boxA).not.toBeChecked();
    });
});
