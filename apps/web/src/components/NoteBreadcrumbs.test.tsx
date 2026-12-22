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

vi.mock("@tanstack/react-query", () => ({
    useQuery: () => ({ data: undefined, isLoading: true }),
}));

describe("NoteBreadcrumbs on settings pages", () => {
    it("should_show_settings_link_pointing_to_general_on_the_account_route", () => {
        currentPath = "/settings/account";
        render(<NoteBreadcrumbs />);

        expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
            "href",
            "/settings/general",
        );
    });

    it("should_mark_account_as_the_current_page_on_the_account_route", () => {
        currentPath = "/settings/account";
        render(<NoteBreadcrumbs />);

        expect(screen.getByText("Account")).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("should_mark_billing_as_the_current_page_on_the_billing_route", () => {
        currentPath = "/settings/billing";
        render(<NoteBreadcrumbs />);

        expect(screen.getByText("Billing")).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("should_mark_general_as_the_current_page_on_the_general_route", () => {
        currentPath = "/settings/general";
        render(<NoteBreadcrumbs />);

        expect(screen.getByText("General")).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("should_show_a_page_that_only_declares_its_own_static_data", () => {
        currentPath = "/settings/integrations";
        render(<NoteBreadcrumbs />);

        expect(screen.getByText("Integrations")).toHaveAttribute(
            "aria-current",
            "page",
        );
    });

    it("should_link_home_to_notes", () => {
        currentPath = "/settings/account";
        render(<NoteBreadcrumbs />);

        expect(
            screen.getByRole("link", { name: "Notes" }),
        ).toHaveAttribute("href", "/notes");
    });
});
