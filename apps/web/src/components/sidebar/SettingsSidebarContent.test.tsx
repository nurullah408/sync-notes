import { getSidebar } from "@/api/sidebar.api";
import { queryClient } from "@/lib/query-client";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "../ui/sidebar";
import { SettingsSidebarContent } from "./SettingsSidebarContent";

let currentPath = "/settings/account";
const navigate = vi.fn();

vi.mock("@/api/sidebar.api", () => ({ getSidebar: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
    Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
        <a href={to} {...rest}>
            {children}
        </a>
    ),
    useMatchRoute: () => (opts: { to: string }) => opts.to === currentPath,
    useNavigate: () => navigate,
}));

beforeEach(() => {
    navigate.mockClear();
    queryClient.clear();
    vi.stubGlobal(
        "matchMedia",
        (query: string) => ({
            matches: false,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
        }),
    );
});

function renderSidebar() {
    return render(
        <SidebarProvider>
            <SettingsSidebarContent />
        </SidebarProvider>,
    );
}

function activeOf(name: string) {
    return screen.getByRole("link", { name }).closest("[data-active]");
}

describe("SettingsSidebarContent", () => {
    it.each([
        ["/settings/general", "General", "true"],
        ["/settings/account", "Account", "true"],
        ["/settings/billing", "Billing", "true"],
        ["/settings/account", "General", "false"],
        ["/settings/account", "Billing", "false"],
    ])("on %s should_set_%s_active_to_%s", (path, name, active) => {
        currentPath = path;
        renderSidebar();

        expect(activeOf(name)).toHaveAttribute("data-active", active);
    });
});

describe("SettingsSidebarContent back button", () => {
    const note = (id: string, updatedAt: string) => ({ id, updatedAt });
    const lastEdited = { to: "/notes/$noteId", params: { noteId: "new" } };

    it.each([
        [
            "the_last_edited_note",
            [note("old", "2026-01-01"), note("new", "2026-02-01")],
            lastEdited,
        ],
        ["the_notes_index_without_notes", [], { to: "/notes" }],
        ["the_notes_index_when_offline", null, { to: "/notes" }],
    ])("should_open_%s", async (_case, notes, destination) => {
        const request = vi.mocked(getSidebar);
        if (notes) {
            request.mockResolvedValue({
                data: { notes, folders: [] },
            } as never);
        } else {
            request.mockRejectedValue(new Error("offline"));
        }
        queryClient.setDefaultOptions({ queries: { retry: false } });
        renderSidebar();

        await userEvent.click(screen.getByRole("button", { name: "Back" }));

        await waitFor(() =>
            expect(navigate).toHaveBeenCalledWith(destination),
        );
    });
});
