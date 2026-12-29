import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { $getRoot, $isElementNode, type LexicalEditor } from "lexical";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Editor } from "@/components/LexicalEditor";

const paragraph = JSON.stringify({
    root: {
        type: "root",
        version: 1,
        format: "",
        indent: 0,
        direction: null,
        children: [
            {
                type: "paragraph",
                version: 1,
                format: "",
                indent: 0,
                direction: null,
                children: [
                    {
                        type: "text",
                        version: 1,
                        text: "a ",
                        format: 0,
                        detail: 0,
                        mode: "normal",
                        style: "",
                    },
                ],
            },
        ],
    },
});

beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
});

function Capture({ onReady }: { onReady: (editor: LexicalEditor) => void }) {
    const [editor] = useLexicalComposerContext();
    useEffect(() => {
        onReady(editor);
    }, [editor, onReady]);
    return null;
}

async function openSlashMenu() {
    const ready: LexicalEditor[] = [];
    render(
        <Editor initialContent={paragraph} onChange={() => {}}>
            <Capture onReady={(editor) => void ready.push(editor)} />
        </Editor>,
    );
    const [editor] = ready;
    const root = editor?.getRootElement();
    if (!editor || !root) throw new Error("the editor did not mount");
    await waitFor(() =>
        expect(editor.getEditorState().isEmpty()).toBe(false),
    );
    root.focus();
    await act(async () => {
        editor.update(
            () => {
                const block = $getRoot().getFirstChild();
                if ($isElementNode(block)) block.selectEnd().insertText("/");
            },
            { discrete: true },
        );
        await Promise.resolve();
    });
    const [option] = await screen.findAllByRole("option", { hidden: true });
    return { root, option: option! };
}

/** jsdom has no layout: gives the window, the caret line and the menu a size. */
function fakeLayout(caretTop: number) {
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1024);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(768);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(180);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
        180,
    );
    vi.spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(100, caretTop, 0, 20),
    );
}

describe("slash menu", () => {
    it.each([
        ["bottom", "there_is_room_below", 100],
        ["top", "there_is_no_room_below", 730],
    ])("should_open_on_the_%s_when_%s", async (side, _when, caretTop) => {
        fakeLayout(caretTop);

        const { option } = await openSlashMenu();

        await waitFor(() =>
            expect(option.closest("[data-side]")).toHaveAttribute(
                "data-side",
                side,
            ),
        );
    });

    it("should_leave_the_keyboard_in_the_editor_until_escape", async () => {
        const { root } = await openSlashMenu();
        expect(root).toHaveFocus();

        fireEvent.keyDown(root, { key: "Escape" });

        await waitFor(() =>
            expect(screen.queryByRole("option", { hidden: true })).toBeNull(),
        );
    });
});
