import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $createParagraphNode,
    $createRangeSelection,
    $getRoot,
    $getSelection,
    $isElementNode,
    $isRangeSelection,
    $setSelection,
    KEY_ENTER_COMMAND,
    UNDO_COMMAND,
    type EditorState,
    type LexicalEditor,
} from "lexical";
import { $createCodeNode, $isCodeNode } from "@lexical/code";
import { $setBlocksType } from "@lexical/selection";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Editor } from "./LexicalEditor";
import { $isInCode } from "@/lib/lexical/code";
import { transformBlock } from "@/lib/lexical/utils";

type SerializedNode = {
    type: string;
    text?: string;
    language?: string;
    highlightType?: string;
    children?: SerializedNode[];
};

const element = (type: string, children: object[], extra: object = {}) => ({
    type,
    version: 1,
    format: "",
    indent: 0,
    direction: null,
    children,
    ...extra,
});

const text = (value: string) => ({
    type: "text",
    version: 1,
    text: value,
    format: 0,
    detail: 0,
    mode: "normal",
    style: "",
});

const code = (value: string, language?: string) =>
    element("code", [text(value)], language ? { language } : {});

const inTableCell = (block: object) =>
    element("table", [
        element("tablerow", [
            element("tablecell", [block], { headerState: 0, colSpan: 1 }),
        ]),
    ]);

const doc = (...blocks: object[]) =>
    JSON.stringify({ root: element("root", blocks) });

const errors = vi.fn();

beforeEach(() => {
    errors.mockReset();
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
    // The editor reports failed updates to console.error instead of throwing.
    vi.spyOn(console, "error").mockImplementation(errors);
});

function Capture({ onReady }: { onReady: (editor: LexicalEditor) => void }) {
    const [editor] = useLexicalComposerContext();
    useEffect(() => {
        onReady(editor);
    }, [editor, onReady]);
    return null;
}

async function renderEditor(initialContent: string) {
    const ready: LexicalEditor[] = [];
    const onChange = vi.fn<(state: EditorState) => void>();
    render(
        <Editor initialContent={initialContent} onChange={onChange}>
            <Capture
                onReady={(editor) => {
                    ready.push(editor);
                }}
            />
        </Editor>,
    );
    const [editor] = ready;
    if (!editor) throw new Error("the editor did not mount");
    await waitFor(() =>
        expect(editor.getEditorState().isEmpty()).toBe(false),
    );
    return { editor, onChange };
}

function allNodes(editor: LexicalEditor): SerializedNode[] {
    const walk = (node: SerializedNode): SerializedNode[] => [
        node,
        ...(node.children ?? []).flatMap(walk),
    ];
    return walk(editor.getEditorState().toJSON().root);
}

const codeBlock = (editor: LexicalEditor) =>
    allNodes(editor).find((node) => node.type === "code");

const tokenTypes = (editor: LexicalEditor) =>
    allNodes(editor).flatMap((node) => node.highlightType ?? []);

async function update(editor: LexicalEditor, change: () => void) {
    await act(async () => {
        editor.update(change, { discrete: true });
        await Promise.resolve();
    });
}

function $firstBlock() {
    const block = $getRoot().getFirstChild();
    if (!$isElementNode(block)) throw new Error("no block");
    return block;
}

const blockTypes = (editor: LexicalEditor) =>
    editor
        .getEditorState()
        .toJSON()
        .root.children.map((node) => node.type);

const isCaretInCode = (editor: LexicalEditor) =>
    editor.getEditorState().read(() => {
        const selection = $getSelection();
        return (
            $isRangeSelection(selection) &&
            $isInCode(selection.anchor.getNode())
        );
    });

/** Types one character in its own update, as the keyboard would. */
async function type(editor: LexicalEditor, character: string) {
    await update(editor, () => {
        $firstBlock().selectEnd().insertText(character);
    });
}

describe("code blocks", () => {
    it.each([
        ["at the top level", doc(code("const a = 1;"))],
        ["in a table cell", doc(inTableCell(code("const a = 1;")))],
    ])(
        "should_color_a_saved_block_%s_without_saving_it",
        async (_where, saved) => {
            const { editor, onChange } = await renderEditor(saved);

            await waitFor(() =>
                expect(screen.getByText("const")).toHaveClass("text-primary"),
            );
            await act(async () => {
                editor.dispatchCommand(UNDO_COMMAND, undefined);
                await Promise.resolve();
            });

            expect(tokenTypes(editor)).toContain("keyword");
            expect(onChange).not.toHaveBeenCalled();
            expect(errors).not.toHaveBeenCalled();
        },
    );

    it.each([
        ["json", '{"a": 1}', "property"],
        ["bash", 'echo "$HOME" # hi', "comment"],
    ])("should_color_%s", async (language, source, token) => {
        const { editor } = await renderEditor(doc(code(source, language)));

        await waitFor(() => expect(tokenTypes(editor)).toContain(token));
    });

    it("should_show_an_unsupported_language_as_plain_text", async () => {
        const { editor } = await renderEditor(
            doc(code("key: value", "yaml")),
        );

        expect(
            await screen.findByRole("button", { name: "Code language: yaml" }),
        ).toBeInTheDocument();
        expect(codeBlock(editor)?.language).toBe("yaml");
        expect(screen.getByText("key: value")).toBeInTheDocument();
        expect(errors).not.toHaveBeenCalled();
    });

    it("should_recolor_and_save_when_the_language_changes", async () => {
        const { editor, onChange } = await renderEditor(
            doc(code("def f(): pass", "javascript")),
        );

        await userEvent.click(
            await screen.findByRole("button", {
                name: "Code language: JavaScript",
            }),
        );
        await userEvent.click(
            await screen.findByRole("menuitemradio", { name: "Python" }),
        );

        await waitFor(() =>
            expect(screen.getByText("def")).toHaveClass("text-primary"),
        );
        expect(codeBlock(editor)?.language).toBe("py");
        expect(onChange).toHaveBeenCalled();
    });

    it.each([
        ["space", (editor: LexicalEditor) => type(editor, " ")],
        [
            "enter",
            async (editor: LexicalEditor) => {
                await act(async () => {
                    editor.dispatchCommand(
                        KEY_ENTER_COMMAND,
                        new KeyboardEvent("keydown", { key: "Enter" }),
                    );
                    await Promise.resolve();
                });
            },
        ],
    ])("should_start_a_block_from_a_fence_and_%s", async (_key, press) => {
        const { editor } = await renderEditor(
            doc(element("paragraph", [text("```t")])),
        );
        await type(editor, "s");

        await press(editor);

        await waitFor(() => expect(codeBlock(editor)?.language).toBe("ts"));
        expect(blockTypes(editor)).toEqual(["code", "paragraph"]);
        expect(isCaretInCode(editor)).toBe(true);
    });

    it("should_leave_plain_text_when_turned_into_a_paragraph", async () => {
        const { editor } = await renderEditor(doc(code("const a = 1;")));
        await waitFor(() => expect(tokenTypes(editor)).toContain("keyword"));

        await update(editor, () => {
            $setBlocksType($firstBlock().select(0), $createParagraphNode);
        });

        expect(codeBlock(editor)).toBeUndefined();
        expect(tokenTypes(editor)).toEqual([]);
        expect(screen.getByText("const a = 1;")).toBeInTheDocument();
    });

    it("should_keep_the_text_when_the_slash_menu_makes_a_block", async () => {
        const { editor } = await renderEditor(
            doc(element("paragraph", [text("keep me ")])),
        );
        await type(editor, "/");

        // jsdom has no layout, so the menu stays hidden and nameless to roles.
        await userEvent.click(await screen.findByText("Code Block"));

        await waitFor(() => expect(codeBlock(editor)).toBeDefined());
        expect(
            codeBlock(editor)
                ?.children?.map((node) => node.text ?? "")
                .join(""),
        ).toBe("keep me ");
        expect(blockTypes(editor)).toEqual(["code", "paragraph"]);
        expect(isCaretInCode(editor)).toBe(true);
    });

    it.each([
        ["nothing", [], ["code", "paragraph"]],
        [
            "a paragraph",
            [element("paragraph", [text("next")])],
            ["code", "paragraph"],
        ],
        ["a code block", [code("b")], ["code", "paragraph", "code"]],
    ])(
        "should_leave_one_paragraph_below_a_turned_block_followed_by_%s",
        async (_what, following, expected) => {
            const { editor } = await renderEditor(
                doc(element("paragraph", [text("a")]), ...following),
            );
            const block = editor.getRootElement()!.firstElementChild;

            await act(async () => {
                transformBlock(editor, block as HTMLElement, "code");
                await Promise.resolve();
            });

            await waitFor(() => expect(blockTypes(editor)).toEqual(expected));
        },
    );

    it.each([
        ["code", code("a = 1 "), false],
        ["a paragraph", element("paragraph", [text("a = 1 ")]), true],
    ])(
        "should_open_the_slash_menu_only_outside_code_in_%s",
        async (_where, block, opens) => {
            const { editor } = await renderEditor(doc(block));

            await type(editor, "/");

            expect(
                screen.queryAllByRole("option", { hidden: true }).length > 0,
            ).toBe(opens);
        },
    );

    it.each([
        ["code", code("const a = 1;"), false],
        ["a paragraph", element("paragraph", [text("hello")]), true],
    ])(
        "should_offer_text_formatting_only_outside_code_in_%s",
        async (_where, block, offered) => {
            const { editor } = await renderEditor(doc(block));

            await update(editor, () => {
                const node = $firstBlock();
                const selection = $createRangeSelection();
                const first = node.getFirstDescendant()!;
                const last = node.getLastDescendant()!;
                selection.anchor.set(first.getKey(), 0, "text");
                selection.focus.set(
                    last.getKey(),
                    last.getTextContentSize(),
                    "text",
                );
                $setSelection(selection);
            });

            expect(screen.queryByLabelText("Toolbar") !== null).toBe(offered);
        },
    );

    it("should_give_each_block_its_own_language_control", async () => {
        const { editor } = await renderEditor(
            doc(code("a", "py"), code("b", "sql")),
        );

        expect(
            await screen.findAllByRole("button", { name: /^Code language:/ }),
        ).toHaveLength(2);

        await update(editor, () => {
            $getRoot().getChildren().filter($isCodeNode)[0]!.remove();
            $getRoot().append($createCodeNode("java"));
        });

        await waitFor(() =>
            expect(
                screen
                    .getAllByRole("button", { name: /^Code language:/ })
                    .map((button) => button.textContent),
            ).toEqual(["SQL", "Java"]),
        );
    });
});
