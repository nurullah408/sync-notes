import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NoteHeader from "./NoteHeader";

let params: { noteId: string } | undefined;

vi.mock("@tanstack/react-router", () => ({ useParams: () => params }));
vi.mock("./ui/sidebar", () => ({
    SidebarTrigger: () => null,
    useSidebar: () => ({ open: true, isMobile: false }),
}));
vi.mock("@/routes/_auth/notes/-hooks/useNoteMutation", () => ({
    useNoteMutations: () => ({
        updateNoteMutation: { isPending: false, isError: false },
    }),
}));
vi.mock("./ProfileDropdown", () => ({ default: () => null }));
vi.mock("./NoteBreadcrumbs", () => ({ NoteBreadcrumbs: () => null }));

beforeEach(() => {
    params = undefined;
    localStorage.clear();
    document.documentElement.className = "";
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
    }));
});

function renderHeader() {
    return render(
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <NoteHeader />
        </ThemeProvider>,
    );
}

describe("NoteHeader theme menu", () => {
    it.each([
        ["outside a note", undefined],
        ["on a note", { noteId: "1" }],
    ])("should_apply_the_chosen_theme_%s", async (_where, routeParams) => {
        params = routeParams;
        const user = userEvent.setup();
        renderHeader();

        await user.click(screen.getByRole("button", { name: "Change theme" }));
        await user.click(
            await screen.findByRole("menuitemradio", { name: "Dark" }),
        );

        expect(document.documentElement).toHaveClass("dark");
    });
});
