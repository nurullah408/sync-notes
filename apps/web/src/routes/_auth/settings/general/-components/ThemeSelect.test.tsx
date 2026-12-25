import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeSelect } from "./ThemeSelect";

beforeEach(() => {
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

function renderSelect() {
    return render(
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <ThemeSelect />
        </ThemeProvider>,
    );
}

async function choose(name: string) {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /theme/i }));
    await user.click(await screen.findByRole("menuitemradio", { name }));
}

describe("ThemeSelect", () => {
    it("should_default_to_the_system_theme", () => {
        renderSelect();

        expect(screen.getByRole("button", { name: /theme/i })).toHaveTextContent(
            "System",
        );
    });

    it("should_add_the_dark_class_when_dark_is_chosen", async () => {
        renderSelect();

        await choose("Dark");

        expect(document.documentElement).toHaveClass("dark");
    });

    it("should_remove_the_dark_class_when_light_is_chosen", async () => {
        renderSelect();
        await choose("Dark");

        await choose("Light");

        expect(document.documentElement).not.toHaveClass("dark");
    });

    it("should_remember_the_choice", async () => {
        renderSelect();

        await choose("Dark");

        expect(localStorage.getItem("theme")).toBe("dark");
    });

    // A view transition snapshots the page as soon as `update` returns.
    it("should_apply_the_theme_before_the_view_transition_captures_it", async () => {
        let darkAtCapture = false;
        const startViewTransition = ({ update }: { update: () => void }) => {
            update();
            darkAtCapture = document.documentElement.classList.contains("dark");
        };
        Object.assign(document, { startViewTransition });
        vi.stubGlobal("CSS", { supports: () => true });
        renderSelect();

        await choose("Dark");

        Reflect.deleteProperty(document, "startViewTransition");
        expect(darkAtCapture).toBe(true);
    });
});
