import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SettingsLayout } from "./settings-layout";

vi.mock("@/components/NoteHeader", () => ({
    default: () => <header data-testid="note-header" />,
}));

describe("SettingsLayout", () => {
    it("should_render_the_note_header_so_the_sidebar_can_be_reopened", () => {
        render(<SettingsLayout>content</SettingsLayout>);

        expect(screen.getByTestId("note-header")).toBeInTheDocument();
    });

    it("should_render_its_children", () => {
        render(<SettingsLayout>content</SettingsLayout>);

        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("should_put_the_header_before_the_content", () => {
        render(<SettingsLayout>content</SettingsLayout>);

        const header = screen.getByTestId("note-header");
        const content = screen.getByText("content");
        expect(
            header.compareDocumentPosition(content) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });
});
