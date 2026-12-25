import { SidebarProvider } from "@/components/ui/sidebar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FolderRow } from "./FolderRow";

beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

const folder = {
    id: "f1",
    name: "Work",
    color: "#fff",
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    isDeleted: false,
    type: "folder" as const,
    depth: 0,
    isCollapsed: false,
};

function renderRow({ renaming }: { renaming: boolean }) {
    const onToggle = vi.fn();
    function Harness() {
        const [editing, setEditing] = useState(new Set(renaming ? [folder.id] : []));
        return (
            <FolderRow
                folder={folder}
                isOpen
                editing={editing.has(folder.id)}
                setEditing={setEditing}
                onToggle={onToggle}
                onAddNote={vi.fn()}
                onDelete={vi.fn()}
            />
        );
    }
    render(
        <QueryClientProvider client={new QueryClient()}>
            <SidebarProvider>
                <Harness />
            </SidebarProvider>
        </QueryClientProvider>,
    );
    return { onToggle, user: userEvent.setup() };
}

const toggle = () => screen.getByRole("button", { name: "Collapse Work" });

describe("FolderRow while renaming", () => {
    it.each([
        ["the name field", () => screen.getByRole("textbox")],
        ["the folder icon", () => toggle()],
    ])("should_not_toggle_on_a_click_on_%s", async (_target, find) => {
        const { onToggle, user } = renderRow({ renaming: true });

        await user.click(find());

        expect(onToggle).not.toHaveBeenCalled();
    });

    it("should_keep_renaming_after_a_click_on_the_folder_icon", async () => {
        const { user } = renderRow({ renaming: true });

        await user.click(toggle());

        expect(screen.getByRole("textbox")).toHaveFocus();
    });
});

describe("FolderRow", () => {
    it("should_toggle_from_the_folder_icon", async () => {
        const { onToggle, user } = renderRow({ renaming: false });

        await user.click(toggle());

        expect(onToggle).toHaveBeenCalledOnce();
    });

    it("should_start_renaming_without_toggling_on_a_double_click_on_the_name", async () => {
        const { onToggle, user } = renderRow({ renaming: false });

        await user.dblClick(screen.getByText("Work"));

        expect(onToggle).not.toHaveBeenCalled();
    });
});

describe("FolderRow menu", () => {
    it("should_focus_the_name_field_after_choosing_rename", async () => {
        const { user } = renderRow({ renaming: false });

        await user.click(
            screen.getByRole("button", { name: "Options for Work" }),
        );
        await user.click(screen.getByRole("menuitem", { name: "Rename" }));

        expect(await screen.findByRole("textbox")).toHaveFocus();
    });
});
