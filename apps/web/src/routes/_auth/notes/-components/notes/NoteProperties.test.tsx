import { createNewNote } from "@/lib/factories/notes.factory";
import { queryClient } from "@/lib/query-client";
import { QUERY_KEYS } from "@/lib/query-keys";
import type { Note } from "@/types/entities/Note";
import type { ApiResponse } from "@/types/response/ApiResponse";
import {
    propertyValueError,
    type NoteProperty,
    type SelectOption,
} from "@sync-notes/shared";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SaveNote } from "../../-hooks/useNoteProperties";
import { NoteProperties } from "./NoteProperties";

const SAVE_DELAY_MS = 500;

const TEXT: NoteProperty = { id: crypto.randomUUID(), name: "Summary", type: "text", value: "" };
const CHECKBOX: NoteProperty = { id: crypto.randomUUID(), name: "Done", type: "checkbox", value: false };
const NUMBER: NoteProperty = { id: crypto.randomUUID(), name: "Estimate", type: "number", value: null };
const URL_PROP: NoteProperty = { id: crypto.randomUUID(), name: "Link", type: "url", value: "" };
const SELECT: NoteProperty = { id: crypto.randomUUID(), name: "Status", type: "select", value: null, options: [] };

/** Puts a note in the detail cache, as the note page's query would. */
function seedNote(properties: NoteProperty[]): Note {
    const note = createNewNote({ properties });
    queryClient.setQueryData<ApiResponse<Note>>(QUERY_KEYS.notesDetail(note.id), {
        statusCode: 200,
        message: "OK",
        data: note,
    });
    return note;
}

function cachedProperties(noteId: string): NoteProperty[] | undefined {
    return queryClient.getQueryData<ApiResponse<Note>>(QUERY_KEYS.notesDetail(noteId))?.data
        .properties;
}

/** Re-renders from the cache like noteId.tsx does, and remounts per note. */
function NotePage({ noteId, save }: { noteId: string; save: SaveNote }) {
    const { data } = useQuery<ApiResponse<Note>>({
        queryKey: QUERY_KEYS.notesDetail(noteId),
        queryFn: () => Promise.reject(new Error("tests seed the cache")),
        enabled: false,
    });
    if (!data) return null;
    return (
        <NoteProperties
            key={noteId}
            noteId={noteId}
            createdAt={data.data.createdAt}
            properties={data.data.properties}
            save={save}
        />
    );
}

function setup(properties: NoteProperty[]) {
    const note = seedNote(properties);
    const save = vi.fn<SaveNote>();
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    const view = render(
        <QueryClientProvider client={queryClient}>
            <NotePage noteId={note.id} save={save} />
        </QueryClientProvider>,
    );

    /**
     * The properties of every save so far, oldest first. Each must pass the
     * shared rules: the API rejects the whole array otherwise.
     */
    const saved = () =>
        save.mock.calls.map(([patch]) => {
            expect(patch.id).toBe(note.id);
            const properties = patch.properties ?? [];
            for (const p of properties) {
                expect(propertyValueError(p), JSON.stringify(p)).toBeNull();
            }
            return properties;
        });
    const lastSaved = () => saved().at(-1);
    const valueOf = (properties: NoteProperty[] | undefined, id: string) =>
        properties?.find((p) => p.id === id)?.value;
    const waitForAutosave = () => {
        act(() => {
            vi.advanceTimersByTime(SAVE_DELAY_MS);
        });
    };

    return { note, save, user, view, saved, lastSaved, valueOf, waitForAutosave };
}

describe("NoteProperties", () => {
    beforeEach(() => {
        // Fake time also follows real time, or user-event's own setTimeout never
        // fires. Saves still wait for waitForAutosave(): actions take a few ms of
        // the 500 ms debounce.
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
    });

    afterEach(() => {
        vi.useRealTimers();
        queryClient.clear();
    });

    describe("autosave", () => {
        it("coalesces typing into one save after the delay", async () => {
            const { save, user, lastSaved, valueOf, waitForAutosave } = setup([TEXT]);

            await user.type(screen.getByRole("textbox", { name: "Summary" }), "hello");
            expect(save).not.toHaveBeenCalled();

            waitForAutosave();
            expect(save).toHaveBeenCalledOnce();
            expect(valueOf(lastSaved(), TEXT.id)).toBe("hello");
        });

        it("keeps typed text when a checkbox is ticked before the text saves", async () => {
            const { note, user, saved, valueOf, waitForAutosave } = setup([TEXT, CHECKBOX]);

            await user.type(screen.getByRole("textbox", { name: "Summary" }), "draft");
            await user.click(screen.getByRole("checkbox", { name: "Done" }));
            waitForAutosave();

            // The immediate checkbox save and the later text save both carry both edits:
            // neither may overwrite the other with an older array.
            for (const properties of saved()) {
                expect(valueOf(properties, TEXT.id)).toBe("draft");
                expect(valueOf(properties, CHECKBOX.id)).toBe(true);
            }
            expect(saved().at(-1)).toEqual(cachedProperties(note.id));
        });

        it("saves a pending edit when the page unmounts", async () => {
            const { save, user, view, lastSaved, valueOf } = setup([TEXT]);

            await user.type(screen.getByRole("textbox", { name: "Summary" }), "last words");
            view.unmount();

            expect(save).toHaveBeenCalledOnce();
            expect(valueOf(lastSaved(), TEXT.id)).toBe("last words");
        });

        it("saves the edits of the note being left, then shows the next note's own values", async () => {
            const { note, save, user, view, valueOf } = setup([TEXT]);
            const other = seedNote([{ ...TEXT, value: "other note" }]);

            await user.type(screen.getByRole("textbox", { name: "Summary" }), "first note");
            view.rerender(
                <QueryClientProvider client={queryClient}>
                    <NotePage noteId={other.id} save={save} />
                </QueryClientProvider>,
            );

            expect(save).toHaveBeenCalledOnce();
            const [patch] = save.mock.calls[0] ?? [];
            expect(patch?.id).toBe(note.id);
            expect(valueOf(patch?.properties, TEXT.id)).toBe("first note");
            expect(screen.getByRole("textbox", { name: "Summary" })).toHaveValue("other note");
            expect(valueOf(cachedProperties(other.id), TEXT.id)).toBe("other note");
        });
    });

    describe("value editors", () => {
        it("saves numbers as numbers and a cleared field as empty", async () => {
            const { user, lastSaved, valueOf, waitForAutosave } = setup([NUMBER]);
            const input = screen.getByRole("spinbutton", { name: "Estimate" });

            await user.type(input, "42.5");
            waitForAutosave();
            expect(valueOf(lastSaved(), NUMBER.id)).toBe(42.5);

            await user.clear(input);
            waitForAutosave();
            expect(valueOf(lastSaved(), NUMBER.id)).toBeNull();
        });

        it("never saves an invalid URL, and explains why after blur", async () => {
            const { save, user, lastSaved, valueOf, waitForAutosave } = setup([URL_PROP]);
            const input = screen.getByRole("textbox", { name: "Link" });

            await user.type(input, "example.com");
            waitForAutosave();
            expect(save).not.toHaveBeenCalled();
            expect(input).toHaveAttribute("aria-invalid", "false");

            await user.tab();
            expect(input).toHaveAttribute("aria-invalid", "true");
            expect(input).toHaveAccessibleDescription(/starting with https:\/\//);

            await user.clear(input);
            await user.type(input, "https://example.com");
            waitForAutosave();
            expect(input).toHaveAttribute("aria-invalid", "false");
            expect(valueOf(lastSaved(), URL_PROP.id)).toBe("https://example.com");
        });
    });

    describe("property names", () => {
        it("saves a valid rename trimmed", async () => {
            const { user, lastSaved, waitForAutosave } = setup([TEXT]);
            const [name] = screen.getAllByRole("textbox", { name: "Property name" });
            if (!name) throw new Error("no name input");

            await user.clear(name);
            await user.type(name, "  Abstract  ");
            waitForAutosave();
            expect(lastSaved()?.[0]?.name).toBe("Abstract");
        });

        it("refuses a duplicate name and reverts it on blur", async () => {
            const { user, saved, lastSaved, waitForAutosave } = setup([TEXT, CHECKBOX]);
            const [, doneName] = screen.getAllByRole("textbox", { name: "Property name" });
            if (!doneName) throw new Error("no name input");

            await user.clear(doneName);
            await user.type(doneName, "summary");
            expect(doneName).toHaveAttribute("aria-invalid", "true");
            expect(doneName).toHaveAccessibleDescription("Another property already has this name.");

            await user.tab();
            waitForAutosave();
            // Back to the name from before editing, not a prefix saved on the way
            // ("summar"), and that is what was saved last.
            expect(doneName).toHaveValue("Done");
            expect(lastSaved()?.[1]?.name).toBe("Done");
            // Every save along the way kept the names unique.
            for (const properties of saved()) {
                const names = properties.map((p) => p.name.toLowerCase());
                expect(new Set(names).size).toBe(names.length);
            }
        });
    });

    describe("menus", () => {
        it("adds a property of the chosen type, with a unique name", async () => {
            const { user, lastSaved } = setup([CHECKBOX]);

            await user.click(screen.getByRole("button", { name: "Add Property" }));
            await user.click(screen.getByRole("menuitem", { name: "Checkbox" }));

            const added = lastSaved()?.[1];
            expect(added).toMatchObject({ type: "checkbox", name: "Checkbox", value: false });
            expect(screen.getAllByRole("checkbox")).toHaveLength(2);
        });

        it("moves and deletes a property", async () => {
            const { user, lastSaved } = setup([TEXT, CHECKBOX]);

            await user.click(screen.getByRole("button", { name: "Options for Summary" }));
            await user.click(screen.getByRole("menuitem", { name: "Move Down" }));
            expect(lastSaved()?.map((p) => p.id)).toEqual([CHECKBOX.id, TEXT.id]);

            await user.click(screen.getByRole("button", { name: "Options for Done" }));
            await user.click(screen.getByRole("menuitem", { name: "Delete" }));
            expect(lastSaved()?.map((p) => p.id)).toEqual([TEXT.id]);
            expect(screen.queryByRole("checkbox", { name: "Done" })).not.toBeInTheDocument();
        });
    });

    describe("select options", () => {
        it("creates an option with Enter, selects it and closes", async () => {
            const { user, lastSaved } = setup([SELECT]);

            await user.click(screen.getByRole("button", { name: "Status: Empty" }));
            await user.type(
                screen.getByRole("textbox", { name: "Search or create a Status option" }),
                "Doing{Enter}",
            );

            const status = lastSaved()?.[0];
            const option = status?.options?.[0];
            expect(option?.name).toBe("Doing");
            expect(status?.value).toBe(option?.id);
            expect(screen.getByRole("button", { name: "Status: Doing" })).toBeInTheDocument();
            expect(
                screen.queryByRole("textbox", { name: "Search or create a Status option" }),
            ).not.toBeInTheDocument();
        });

        it("picks an existing option by name instead of creating a duplicate", async () => {
            const doing: SelectOption = { id: crypto.randomUUID(), name: "Doing", color: "chart-1" };
            const { user, lastSaved } = setup([
                { ...SELECT, type: "multiSelect", value: [], options: [doing] },
            ]);

            await user.click(screen.getByRole("button", { name: "Status: Empty" }));
            const popover = screen.getByRole("dialog");
            await user.type(
                within(popover).getByRole("textbox", { name: "Search or create a Status option" }),
                " doing {Enter}",
            );

            expect(lastSaved()?.[0]).toMatchObject({ options: [doing], value: [doing.id] });
        });
    });
});
