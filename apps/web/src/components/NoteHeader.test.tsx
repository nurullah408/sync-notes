import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NoteHeader from "./NoteHeader";

let params: { noteId: string } | undefined;
let queryClient: QueryClient;

vi.mock("@tanstack/react-router", () => ({ useParams: () => params }));
vi.mock("./ui/sidebar", () => ({
    SidebarTrigger: () => null,
    useSidebar: () => ({ open: true, isMobile: false }),
}));
vi.mock("./ProfileDropdown", () => ({ default: () => null }));
vi.mock("./NoteBreadcrumbs", () => ({ NoteBreadcrumbs: () => null }));

beforeEach(() => {
    params = undefined;
    queryClient = new QueryClient();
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
        <QueryClientProvider client={queryClient}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
                <NoteHeader />
            </ThemeProvider>
        </QueryClientProvider>,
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

describe("NoteHeader save state", () => {
    it.each([
        ["outside a note", undefined],
        ["on a note", { noteId: "1" }],
    ])("should_follow_a_note_save_%s", async (_where, routeParams) => {
        params = routeParams;
        renderHeader();
        expect(screen.getByRole("img", { name: "Saved" })).toBeVisible();

        const save = queryClient.getMutationCache().build(queryClient, {
            mutationKey: ["notes", "update"],
            mutationFn: () => new Promise(() => {}),
        });
        act(() => void save.execute(undefined));

        expect(
            await screen.findByRole("img", { name: "Saving" }),
        ).toBeVisible();
    });
});
