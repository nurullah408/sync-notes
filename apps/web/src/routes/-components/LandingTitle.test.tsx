import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LANDING_TITLE_KEY, LandingTitle } from "./LandingTitle";

// Cleared before each test, not after: a save still pending when a test ends
// runs on unmount (useDebouncedCallback flushes it) and would leak into the next.
beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
    vi.useRealTimers();
});

/** Let the debounced save run, as if the visitor stopped typing. */
function pauseTyping() {
    act(() => {
        vi.runOnlyPendingTimers();
    });
}

function title() {
    return screen.getByRole("heading", { level: 1 });
}

/**
 * user-event only types into `contenteditable="true"`, and the title is
 * `plaintext-only` (so pasted formatting can't land in the headline). Do what
 * the browser does for a keystroke: change the text, then fire `input`.
 */
function editTitle(text: string) {
    const heading = title();
    heading.textContent = text;
    fireEvent.input(heading);
}

describe("LandingTitle", () => {
    it("should_show_the_default_title_on_first_visit", () => {
        render(<LandingTitle />);

        expect(title()).toHaveTextContent("Notes that save as you type");
    });

    it("should_report_saved_before_any_edit", () => {
        render(<LandingTitle />);

        expect(screen.getByRole("status")).toHaveTextContent("Saved");
    });

    it("should_report_saving_while_the_visitor_types", () => {
        render(<LandingTitle />);

        editTitle("My title");

        expect(screen.getByRole("status")).toHaveTextContent("Saving");
    });

    it("should_report_saved_once_typing_stops", () => {
        render(<LandingTitle />);
        editTitle("My title");

        pauseTyping();

        expect(screen.getByRole("status")).toHaveTextContent("Saved");
    });

    it("should_not_store_the_title_while_the_visitor_types", () => {
        render(<LandingTitle />);

        editTitle("My title");

        expect(localStorage.getItem(LANDING_TITLE_KEY)).toBeNull();
    });

    it("should_store_the_edited_title_once_typing_stops", () => {
        render(<LandingTitle />);
        editTitle("My title");

        pauseTyping();

        expect(localStorage.getItem(LANDING_TITLE_KEY)).toBe("My title");
    });

    it("should_restore_the_stored_title_on_the_next_visit", () => {
        localStorage.setItem(LANDING_TITLE_KEY, "My own title");

        render(<LandingTitle />);

        expect(title()).toHaveTextContent("My own title");
    });

    it("should_keep_a_title_on_one_line_when_enter_is_pressed", () => {
        render(<LandingTitle />);

        const allowed = fireEvent.keyDown(title(), { key: "Enter" });

        expect(allowed).toBe(false);
    });
});
