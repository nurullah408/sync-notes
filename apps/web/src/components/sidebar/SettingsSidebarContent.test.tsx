import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "../ui/sidebar";
import { SettingsSidebarContent } from "./SettingsSidebarContent";

let currentPath = "/settings/account";

vi.mock("@tanstack/react-router", () => ({
    Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
        <a href={to} {...rest}>
            {children}
        </a>
    ),
    useMatchRoute: () => (opts: { to: string }) => opts.to === currentPath,
    useNavigate: () => vi.fn(),
    useCanGoBack: () => false,
    useRouter: () => ({ history: { back: vi.fn() } }),
}));

beforeEach(() => {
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
    it("should_mark_account_active_on_the_account_route", () => {
        currentPath = "/settings/account";
        renderSidebar();

        expect(activeOf("Account")).toHaveAttribute("data-active", "true");
    });

    it("should_not_mark_billing_active_on_the_account_route", () => {
        currentPath = "/settings/account";
        renderSidebar();

        expect(activeOf("Billing")).toHaveAttribute("data-active", "false");
    });

    it("should_mark_billing_active_on_the_billing_route", () => {
        currentPath = "/settings/billing";
        renderSidebar();

        expect(activeOf("Billing")).toHaveAttribute("data-active", "true");
    });

    it("should_mark_general_active_on_the_general_route", () => {
        currentPath = "/settings/general";
        renderSidebar();

        expect(activeOf("General")).toHaveAttribute("data-active", "true");
    });

    it("should_not_mark_general_active_on_the_account_route", () => {
        currentPath = "/settings/account";
        renderSidebar();

        expect(activeOf("General")).toHaveAttribute("data-active", "false");
    });
});
