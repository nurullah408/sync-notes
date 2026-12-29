import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
// TypeAheadPlugin
import {
    LexicalTypeaheadMenuPlugin,
    useBasicTypeaheadTriggerMatch,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
// functions and commands
import { $createHeadingNode, $createQuoteNode } from "@lexical/rich-text";
import { $createCodeNode } from "@lexical/code";
import { $setBlocksType } from "@lexical/selection";
import {
    $createParagraphNode,
    $getSelection,
    $isRangeSelection,
    TextNode,
    type LexicalEditor,
} from "lexical";
import {
    INSERT_CHECK_LIST_COMMAND,
    INSERT_ORDERED_LIST_COMMAND,
    INSERT_UNORDERED_LIST_COMMAND,
} from "@lexical/list";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
// React Imports
import { useCallback, useMemo, useState, type SyntheticEvent } from "react";
import {
    CheckSquare,
    Code,
    Heading1,
    Heading2,
    Heading3,
    Heading4,
    List,
    ListOrdered,
    Quote,
    Table,
    Type,
} from "lucide-react";
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
} from "@/components/ui/popover";
import { SlashMenuOption } from "@/lib/lexical/classes/SlashMenuOption";
import { escapeRegExp } from "@/lib/lexical/utils";
import { $addParagraphAfterCode } from "@/lib/lexical/code";

export function SlashMenuPlugin() {
    const [editor] = useLexicalComposerContext();
    const [queryString, setQueryString] = useState<string | null>("");

    const checkForTriggerMatch = useBasicTypeaheadTriggerMatch("/", {
        minLength: 0,
    });

    const options = useMemo(() => {
        const baseOptions = [
            new SlashMenuOption(
                "Paragraph",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createParagraphNode(),
                                    );
                                });
                            }
                        });
                    },
                },
                <Type key={"type-paragraph-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Heading 1",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createHeadingNode("h1"),
                                    );
                                });
                            }
                        });
                    },
                },
                <Heading1 key={"heading-1-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Heading 2",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createHeadingNode("h2"),
                                    );
                                });
                            }
                        });
                    },
                },
                <Heading2 key={"heading-2-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Heading 3",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createHeadingNode("h3"),
                                    );
                                });
                            }
                        });
                    },
                },
                <Heading3 key={"heading-3-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Heading 4",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createHeadingNode("h4"),
                                    );
                                });
                            }
                        });
                    },
                },
                <Heading4 key={"heading-4-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Bullet List",
                {
                    onSelect: () => {
                        editor.dispatchCommand(
                            INSERT_UNORDERED_LIST_COMMAND,
                            undefined,
                        );
                    },
                },
                <List key={"bullet-list-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Ordered List",
                {
                    onSelect: () => {
                        editor.dispatchCommand(
                            INSERT_ORDERED_LIST_COMMAND,
                            undefined,
                        );
                    },
                },
                <ListOrdered key={"ordered-list-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Checkbox",
                {
                    onSelect: () => {
                        editor.dispatchCommand(
                            INSERT_CHECK_LIST_COMMAND,
                            undefined,
                        );
                    },
                },
                <CheckSquare
                    key={"checksquare-list-icon"}
                    className="size-4"
                />,
            ),
            new SlashMenuOption(
                "Quote",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                selection.getNodes().forEach((node) => {
                                    node.getTopLevelElementOrThrow().replace(
                                        $createQuoteNode(),
                                    );
                                });
                            }
                        });
                    },
                },
                <Quote key={"quote-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Code Block",
                {
                    onSelect: () => {
                        editor.update(() => {
                            const selection = $getSelection();
                            if ($isRangeSelection(selection)) {
                                // Keeps the text already in the block.
                                $setBlocksType(selection, () =>
                                    $createCodeNode(),
                                );
                                $addParagraphAfterCode();
                            }
                        });
                    },
                },
                <Code key={"code-icon"} className="size-4" />,
            ),
            new SlashMenuOption(
                "Table",
                {
                    onSelect: () => {
                        editor.dispatchCommand(INSERT_TABLE_COMMAND, {
                            columns: String(3),
                            includeHeaders: {
                                rows: true,
                                columns: false,
                            },
                            rows: String(3),
                        });
                    },
                },
                <Table key={"table-icon"} className="size-4" />,
            ),
        ];

        if (queryString) {
            const regex = new RegExp(escapeRegExp(queryString), "i");
            return baseOptions.filter((option) => regex.test(option.title));
        }

        return baseOptions;
    }, [editor, queryString]);

    const onSelectOption = useCallback(
        (
            option: SlashMenuOption,
            textNodeContainingQuery: TextNode | null,
            closeMenu: () => void,
        ) => {
            editor.update(() => {
                if (textNodeContainingQuery) {
                    textNodeContainingQuery.remove();
                }
                option.onSelect(queryString || "");
                closeMenu();
            });
        },
        [editor, queryString],
    );

    return (
        <LexicalTypeaheadMenuPlugin<SlashMenuOption>
            onQueryChange={setQueryString}
            onSelectOption={onSelectOption}
            triggerFn={checkForTriggerMatch}
            options={options}
            // Lexical's empty anchor hangs below the caret. Left absolute, it
            // makes the page scrollable and arrow keys scroll the app to it.
            anchorClassName="fixed!"
            menuRenderFn={(
                anchorElementRef,
                { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex },
            ) => {
                if (!anchorElementRef.current || options.length === 0)
                    return null;
                return (
                    <SlashMenu
                        anchorElement={anchorElementRef.current}
                        selectedIndex={selectedIndex}
                        selectOptionAndCleanUp={selectOptionAndCleanUp}
                        setHighlightedIndex={setHighlightedIndex}
                        options={options}
                    />
                );
            }}
        />
    );
}

const preventDefault = (event: Event | SyntheticEvent) => {
    event.preventDefault();
};

function createCaretAnchor(editor: LexicalEditor, slashElement: HTMLElement) {
    let line = new DOMRect();
    return {
        current: {
            getBoundingClientRect: () => {
                const selection = window.getSelection();
                if (selection?.rangeCount) {
                    const range = selection.getRangeAt(0);
                    const rect = range.getBoundingClientRect();
                    // Some browsers report an all-zero rect for a caret.
                    if (
                        rect.height &&
                        editor.getRootElement()?.contains(range.startContainer)
                    )
                        line = rect;
                }
                const { left } = slashElement.getBoundingClientRect();
                return new DOMRect(left, line.top, 0, line.height);
            },
        },
    };
}

function SlashMenu({
    anchorElement,
    selectedIndex,
    selectOptionAndCleanUp,
    setHighlightedIndex,
    options,
}: {
    anchorElement: HTMLElement;
    selectedIndex: number | null;
    selectOptionAndCleanUp: (option: SlashMenuOption) => void;
    setHighlightedIndex: (index: number) => void;
    options: SlashMenuOption[];
}) {
    const [editor] = useLexicalComposerContext();
    const [caretRef] = useState(() => createCaretAnchor(editor, anchorElement));

    return (
        <Popover open>
            <PopoverAnchor virtualRef={caretRef} />
            <PopoverContent
                role="presentation"
                side="bottom"
                align="start"
                collisionPadding={8}
                // A virtual anchor isn't inside the note's scroll container,
                // so only measuring every frame follows its scrolling.
                updatePositionStrategy="always"
                // Typing, arrows and Enter stay with the editor.
                onOpenAutoFocus={preventDefault}
                onCloseAutoFocus={preventDefault}
                onMouseDown={preventDefault}
                className="block max-h-[min(--spacing(45),var(--radix-popover-content-available-height))] min-w-30 max-w-50 overflow-auto rounded-xl border-2 border-accent bg-background p-1 text-foreground shadow-lg ring-0"
            >
                <ul>
                    {options.map((option, index) => {
                        const isSelected = selectedIndex === index;
                        return (
                            <li
                                key={option.key}
                                ref={(el) => option.setRefElement(el)}
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setHighlightedIndex(index)}
                                onClick={() => selectOptionAndCleanUp(option)}
                                className={`flex items-center gap-2 cursor-pointer rounded-md px-3 py-2 ${isSelected ? "bg-accent font-medium" : ""}`}
                            >
                                {option.icon && option.icon} {option.title}
                            </li>
                        );
                    })}
                </ul>
            </PopoverContent>
        </Popover>
    );
}
