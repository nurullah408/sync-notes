import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { isCommitEnter } from "./keyboard";

function setup() {
    const onCommit = vi.fn();
    render(
        <input
            aria-label="Name"
            onKeyDown={(event) => {
                if (isCommitEnter(event)) onCommit();
            }}
        />,
    );
    return { onCommit, input: screen.getByRole("textbox", { name: "Name" }) };
}

describe("isCommitEnter", () => {
    it("commits on a plain Enter", () => {
        const { onCommit, input } = setup();
        fireEvent.keyDown(input, { key: "Enter", keyCode: 13 });
        expect(onCommit).toHaveBeenCalledOnce();
    });

    it.each([
        ["Enter while an IME is composing", { key: "Enter", keyCode: 13, isComposing: true }],
        ["Safari's IME confirm (keyCode 229)", { key: "Enter", keyCode: 229 }],
        ["another key", { key: "a", keyCode: 65 }],
    ])("ignores %s", (_case, init) => {
        const { onCommit, input } = setup();
        fireEvent.keyDown(input, init);
        expect(onCommit).not.toHaveBeenCalled();
    });
});
