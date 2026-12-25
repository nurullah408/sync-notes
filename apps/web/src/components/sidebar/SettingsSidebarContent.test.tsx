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
