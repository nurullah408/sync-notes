import {
    $isCodeNode,
    getCodeLanguageOptions,
    normalizeCodeLanguage,
    type CodeNode,
} from "@lexical/code";
import { CODE, type MultilineElementTransformer } from "@lexical/markdown";
import {
    $createParagraphNode,
    $getRoot,
    $getSelection,
    $isElementNode,
    $isParagraphNode,
    $isRangeSelection,
    type ElementNode,
    type LexicalNode,
} from "lexical";

/** `[stored value, label]`. Bash and JSON are loaded by CodeHighlightPlugin. */
export const CODE_LANGUAGES: ReadonlyArray<readonly [string, string]> = [
    ...getCodeLanguageOptions(),
    ["bash", "Bash"] as const,
    ["json", "JSON"] as const,
].sort(([, a], [, b]) => a.localeCompare(b));

const SHELL_ALIASES: Record<string, string> = { sh: "bash", shell: "bash" };

/** Maps what a fence or an old note stored (`javascript`, `sh`) to an option. */
export function codeLanguageValue(language: string): string {
    return SHELL_ALIASES[language] ?? normalizeCodeLanguage(language);
}

export function codeLanguageLabel(value: string): string {
    return CODE_LANGUAGES.find(([option]) => option === value)?.[1] ?? value;
}

/** Every code block, including those nested in table cells. */
export function $findCodeNodes(parent: ElementNode = $getRoot()): CodeNode[] {
    return parent.getChildren().flatMap((child) => {
        if ($isCodeNode(child)) return [child];
        return $isElementNode(child) ? $findCodeNodes(child) : [];
    });
}

export function $isInCode(node: LexicalNode): boolean {
    return $isCodeNode(node) || $isCodeNode(node.getParent());
}

/** Leaves somewhere to type below the code block that was just made. */
export function $addParagraphAfterCode(): void {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    const node = selection.anchor.getNode();
    const block = $isCodeNode(node) ? node : node.getParent();
    if (!$isCodeNode(block) || $isParagraphNode(block.getNextSibling())) return;
    block.insertAfter($createParagraphNode());
}

/** Lexical's ``` fence, plus the paragraph below. */
export const CODE_FENCE: MultilineElementTransformer = {
    ...CODE,
    replace: (...args) => {
        const result = CODE.replace(...args);
        $addParagraphAfterCode();
        return result;
    },
};
