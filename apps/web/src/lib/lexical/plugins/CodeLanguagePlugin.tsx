import { $isCodeNode } from "@lexical/code";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey, SKIP_DOM_SELECTION_TAG } from "lexical";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    $findCodeNodes,
    CODE_LANGUAGES,
    codeLanguageLabel,
    codeLanguageValue,
} from "../code";
import { CODE_CONTROL_INSET } from "../constants";

type CodeBlock = { key: string; language: string };

const isSame = (a: CodeBlock[], b: CodeBlock[]) =>
    a.length === b.length &&
    a.every(
        (block, i) =>
            block.key === b[i]?.key && block.language === b[i].language,
    );

/**
 * A language menu pinned to the top-right corner of every code block. The
 * buttons sit in the editor's own wrapper, so they scroll with the note.
 */
export function CodeLanguagePlugin() {
    const [editor] = useLexicalComposerContext();
    // Identity only; geometry is written straight to the DOM.
    const [blocks, setBlocks] = useState<CodeBlock[]>([]);

    const layerRef = useRef<HTMLDivElement>(null);
    const buttonsRef = useRef(new Map<string, HTMLButtonElement>());
    const frameRef = useRef<number | null>(null);

    const position = useCallback(() => {
        const layer = layerRef.current?.getBoundingClientRect();
        if (!layer) return;
        for (const [key, button] of buttonsRef.current) {
            const rect = editor.getElementByKey(key)?.getBoundingClientRect();
            if (!rect) continue;
            button.style.top = `${rect.top - layer.top + CODE_CONTROL_INSET}px`;
            button.style.right = `${layer.right - rect.right + CODE_CONTROL_INSET}px`;
        }
    }, [editor]);

    const schedule = useCallback(() => {
        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = null;
            position();
        });
    }, [position]);

    useEffect(() => {
        const sync = () => {
            const next = editor.getEditorState().read(() =>
                $findCodeNodes().map((node) => ({
                    key: node.getKey(),
                    language: node.getLanguage() ?? "javascript",
                })),
            );
            setBlocks((prev) => (isSame(prev, next) ? prev : next));
            // Text added above a block moves it without changing the list.
            schedule();
        };
        sync();
        return editor.registerUpdateListener(sync);
    }, [editor, schedule]);

    useEffect(() => {
        const observer = new ResizeObserver(schedule);
        const scroll = { capture: true, passive: true };
        const unregister = editor.registerRootListener((root, previous) => {
            previous?.removeEventListener("scroll", schedule, scroll);
            observer.disconnect();
            if (!root) return;
            // Tables scroll sideways inside the editor.
            root.addEventListener("scroll", schedule, scroll);
            observer.observe(root);
        });
        return () => {
            unregister();
            observer.disconnect();
            if (frameRef.current !== null) {
                cancelAnimationFrame(frameRef.current);
                frameRef.current = null;
            }
        };
    }, [editor, schedule]);

    useLayoutEffect(position, [blocks, position]);

    const setLanguage = (key: string, language: string) => {
        if (!editor.isEditable()) return;
        editor.update(
            () => {
                const node = $getNodeByKey(key);
                if ($isCodeNode(node)) node.setLanguage(language);
            },
            // Picking a language must not pull focus (and a phone keyboard)
            // back into the editor.
            { tag: SKIP_DOM_SELECTION_TAG },
        );
    };

    return (
        <div ref={layerRef} className="absolute inset-x-0 top-0">
            {blocks.map(({ key, language }) => {
                const value = codeLanguageValue(language);
                const label = codeLanguageLabel(value);
                return (
                    <DropdownMenu key={key}>
                        <DropdownMenuTrigger asChild>
                            <Button
                                ref={(button) => {
                                    if (!button) return;
                                    buttonsRef.current.set(key, button);
                                    return () => {
                                        buttonsRef.current.delete(key);
                                    };
                                }}
                                type="button"
                                variant="ghost"
                                size="xs"
                                aria-label={`Code language: ${label}`}
                                className="absolute text-muted-foreground"
                            >
                                {label}
                                <ChevronDown />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            collisionPadding={8}
                            className="w-48 rounded-xl overscroll-contain"
                        >
                            <DropdownMenuRadioGroup
                                value={value}
                                onValueChange={(next) => setLanguage(key, next)}
                            >
                                {CODE_LANGUAGES.map(([option, name]) => (
                                    <DropdownMenuRadioItem
                                        key={option}
                                        value={option}
                                    >
                                        {name}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            })}
        </div>
    );
}
