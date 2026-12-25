import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { NoteBreadcrumbs } from "./NoteBreadcrumbs";

import { CreditCard, User, Settings, Sparkles } from "lucide-react";

const PAGES = {
    "/settings/general": { label: "General", icon: Settings },
    "/settings/account": { label: "Account", icon: User },
    "/settings/billing": { label: "Billing", icon: CreditCard },
    // A page added later with no change to NoteBreadcrumbs.
    "/settings/integrations": { label: "Integrations", icon: Sparkles },
} as const;

let currentPath: keyof typeof PAGES = "/settings/account";

vi.mock("@tanstack/react-router", () => ({
    Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
        <a href={to} {...rest}>
            {children}
        </a>
    ),
    useMatches: () => [
        { staticData: {} },
        { staticData: { settingsPage: PAGES[currentPath] } },
    ],
}));

vi.mock("@/api/sidebar.api", () => ({
    getSidebar: () => new Promise(() => {}),
}));

function renderBreadcrumbs() {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NoteBreadcrumbs />
        </QueryClientProvider>,
    );
}

describe("NoteBreadcrumbs on settings pages", () => {
    it("should_show_settings_link_pointing_to_general_on_the_account_route", () => {
        currentPath = "/settings/account";
        renderBreadcrumbs();

        expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
            "href",
            "/settings/general",
        );
    });

    it.each([
        "/settings/general",
        "/settings/account",
        "/settings/billing",
        // Declares only its own staticData.
        "/settings/integrations",
    ] as const)("should_mark_the_current_page_on_%s", (path) => {
        currentPath = path;
        renderBreadcrumbs();

        expect(screen.getByText(PAGES[path].label)).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("should_link_home_to_notes", () => {
        currentPath = "/settings/account";
        renderBreadcrumbs();

        expect(
            screen.getByRole("link", { name: "Notes" }),
        ).toHaveAttribute("href", "/notes");
    });
});
