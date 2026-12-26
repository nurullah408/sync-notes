import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    Link,
    Outlet,
    RouterProvider,
} from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "./AppSidebar";

vi.mock("./NoteSidebarContent", () => ({
    NotesSidebarContent: () => (
        <>
            <Link to="/notes">Current page</Link>
            <Link to="/settings/general">Other page</Link>
            <button type="button">Toggle folder</button>
        </>
    ),
}));

beforeEach(() => {
    vi.stubGlobal("innerWidth", 390);
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

async function openSidebar() {
    const root = createRootRoute({
        component: () => (
            <SidebarProvider>
                <SidebarTrigger />
                <AppSidebar />
                <Outlet />
            </SidebarProvider>
        ),
    });
    const router = createRouter({
        routeTree: root.addChildren(
            ["/notes", "/settings/general"].map((path) =>
                createRoute({ getParentRoute: () => root, path }),
            ),
        ),
        history: createMemoryHistory({ initialEntries: ["/notes"] }),
    });
    const user = userEvent.setup();
    render(<RouterProvider router={router} />);
    await user.click(
        await screen.findByRole("button", { name: "Toggle Sidebar" }),
    );
    await screen.findByRole("dialog");
    return user;
}

describe("AppSidebar on mobile", () => {
    it.each(["Other page", "Current page"])(
        "should_close_after_choosing_%s",
        async (name) => {
            const user = await openSidebar();

            await user.click(screen.getByRole("link", { name }));

            await waitFor(() =>
                expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
            );
        },
    );

    it("should_stay_open_when_nothing_is_navigated_to", async () => {
        const user = await openSidebar();

        await user.click(
            screen.getByRole("button", { name: "Toggle folder" }),
        );

        expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
});
