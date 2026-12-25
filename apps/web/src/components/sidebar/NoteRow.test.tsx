import { updateNote } from "@/api/notes.api";
import { SidebarProvider } from "@/components/ui/sidebar";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "@/lib/query-client";
import { NoteRow } from "./NoteRow";

vi.mock("@/api/notes.api", () => ({
    updateNote: vi.fn(() => new Promise(() => {})),
}));
vi.mock("@tanstack/react-router", () => ({
    Link: ({ children }: { children: ReactNode }) => <a href="/n">{children}</a>,
    useLocation: () => ({ pathname: "/notes" }),
}));

beforeEach(() => {
    vi.mocked(updateNote).mockClear();
    queryClient.clear();
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

const note = {
    id: "n1",
    title: "Plan",
    folderId: null,
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    isDeleted: false,
    type: "note" as const,
    depth: 0,
};

async function renameFromMenu() {
    const user = userEvent.setup();
    render(
        <QueryClientProvider client={queryClient}>
            <SidebarProvider>
                <NoteRow note={note} onDelete={vi.fn()} onMoveNote={vi.fn()} />
            </SidebarProvider>
        </QueryClientProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Options for Plan" }));
    await user.click(screen.getByRole("menuitem", { name: "Rename" }));
    await screen.findByRole("textbox");
    return user;
}

describe("NoteRow rename", () => {
    it("should_save_the_name_typed_after_choosing_rename", async () => {
        const user = await renameFromMenu();

        await user.keyboard("Roadmap{Enter}");

        expect(vi.mocked(updateNote).mock.calls[0]?.[0]).toMatchObject({
            id: "n1",
            title: "Roadmap",
        });
    });

    it.each([
        ["escape", "Roadmap{Escape}"],
        ["a blank name", "   {Enter}"],
    ])("should_not_save_on_%s", async (_case, keys) => {
        const user = await renameFromMenu();

        await user.keyboard(keys);

        expect(updateNote).not.toHaveBeenCalled();
    });
});
