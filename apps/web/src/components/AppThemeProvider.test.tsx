import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppThemeProvider } from "./AppThemeProvider";

it("should_render_without_console_errors", () => {
    vi.stubGlobal("matchMedia", () => ({
        matches: false,
        addListener: () => {},
        removeListener: () => {},
    }));
    const error = vi.spyOn(console, "error");

    render(<AppThemeProvider>content</AppThemeProvider>);

    expect(error).not.toHaveBeenCalled();
});
