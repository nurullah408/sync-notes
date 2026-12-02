import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $insertTableColumnAtSelection,
    $insertTableRowAtSelection,
    $isTableCellNode,
    $isTableNode,
    $isTableRowNode,
    type TableNode,
} from "@lexical/table";
import {
    $getNearestNodeFromDOMNode,
    $getNodeByKey,
    $getSelection,
    $isRangeSelection,
    $setSelection,
    type LexicalNode,
} from "lexical";
import { Plus } from "lucide-react";
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { isPointerInExpandedRect } from "../utils";
import {
    TABLE_BUTTON_THICKNESS,
    TABLE_HOVER_ZONE,
    TABLE_MENU_GAP,
} from "../constants";

const buttonBaseClasses =
    "fixed top-0 left-0 z-(--z-dropdown) flex items-center justify-center rounded-md border border-accent bg-background cursor-pointer transition-colors duration-(--duration-fast) ease-(--ease-standard) hover:border-accent-foreground";

type TableTarget = { el: HTMLTableElement; key: string };

/** Key of the nearest table enclosing the selection anchor, if any. */
function $getSelectionTableKey(): string | null {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return null;

    let node: LexicalNode | null = selection.anchor.getNode();
    while (node) {
        if ($isTableNode(node)) return node.getKey();
        node = node.getParent();
    }
    return null;
}

function preventFocusLoss(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
}

export default function TableActionButtonsPlugin() {
    const [editor] = useLexicalComposerContext();

    // Only the *identity* of the target table is React state: the strips mount
    // and unmount with it, while their geometry is written straight to the DOM
    // (see applyPosition) so following a scroll does not re-render per frame.
    const [activeKey, setActiveKey] = useState<string | null>(null);

    // Pointer hover wins over the selection: hovering one table while the caret
    // sits in another must act on the hovered one.
    const hoverRef = useRef<TableTarget | null>(null);
    const selectionRef = useRef<TableTarget | null>(null);
    const rectRef = useRef<DOMRect | null>(null);

    const frameRef = useRef<number | null>(null);
    const resizeObserverRef = useRef<ResizeObserver | null>(null);
    const observedRef = useRef<HTMLTableElement | null>(null);
    const hoverCapableRef = useRef(true);
    const pointerRef = useRef({ x: 0, y: 0 });

    const rowButtonRef = useRef<HTMLButtonElement>(null);
    const columnButtonRef = useRef<HTMLButtonElement>(null);

    /**
     * The strips overlay content, so they must not swallow clicks aimed at the
     * block underneath. On hover-capable devices they only accept pointer events
     * once the pointer is actually over them; touch devices have no hover to
     * gate on and keep them tappable.
     */
    const applyInteractivity = useCallback(() => {
        const rect = rectRef.current;
        const row = rowButtonRef.current;
        const column = columnButtonRef.current;
        if (!rect || !row || !column) return;

        if (!hoverCapableRef.current) {
            row.style.pointerEvents = "auto";
            column.style.pointerEvents = "auto";
            return;
        }

        const { x, y } = pointerRef.current;
        row.style.pointerEvents = isPointerInExpandedRect(
            {
                top: rect.bottom + TABLE_MENU_GAP,
                bottom: rect.bottom + TABLE_MENU_GAP + TABLE_BUTTON_THICKNESS,
                left: rect.left,
                right: rect.right,
            },
            x,
            y,
        )
            ? "auto"
            : "none";
        column.style.pointerEvents = isPointerInExpandedRect(
            {
                top: rect.top,
                bottom: rect.bottom,
                left: rect.right + TABLE_MENU_GAP,
                right: rect.right + TABLE_MENU_GAP + TABLE_BUTTON_THICKNESS,
            },
            x,
            y,
        )
            ? "auto"
            : "none";
    }, []);

    const applyPosition = useCallback(() => {
        const rect = rectRef.current;
        const row = rowButtonRef.current;
        const column = columnButtonRef.current;
        if (!rect || !row || !column) return;

        row.style.top = `${rect.bottom + TABLE_MENU_GAP}px`;
        row.style.left = `${rect.left}px`;
        row.style.width = `${rect.width}px`;
        row.style.height = `${TABLE_BUTTON_THICKNESS}px`;

        column.style.top = `${rect.top}px`;
        column.style.left = `${rect.right + TABLE_MENU_GAP}px`;
        column.style.width = `${TABLE_BUTTON_THICKNESS}px`;
        column.style.height = `${rect.height}px`;

        applyInteractivity();
    }, [applyInteractivity]);

    const clear = useCallback(() => {
        hoverRef.current = null;
        selectionRef.current = null;
        rectRef.current = null;
        setActiveKey(null);
    }, []);

    const measure = useCallback(() => {
        const target = hoverRef.current ?? selectionRef.current;
        if (!target || !target.el.isConnected) {
            clear();
            return;
        }

        rectRef.current = target.el.getBoundingClientRect();
        setActiveKey(target.key);
        applyPosition();

        // Container driven reflow (sidebar collapse, column resize) does not
        // fire window.resize, so follow the table itself.
        const observer = resizeObserverRef.current;
        if (observer && observedRef.current !== target.el) {
            if (observedRef.current) observer.unobserve(observedRef.current);
            observer.observe(target.el);
            observedRef.current = target.el;
        }
    }, [applyPosition, clear]);

    const scheduleMeasure = useCallback(() => {
        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = null;
            measure();
        });
    }, [measure]);

    const resolveTable = useCallback(
        (el: HTMLTableElement): TableTarget | null => {
            // `$getNearestNodeFromDOMNode` returns null for DOM owned by another
            // editor instance, so this doubles as an ownership check.
            const key = editor.read(() => {
                const node = $getNearestNodeFromDOMNode(el);
                return $isTableNode(node) ? node.getKey() : null;
            });
            return key ? { el, key } : null;
        },
        [editor],
    );

    /** Runs `mutate` on the table node, restoring the caret it has to borrow. */
    const mutateTable = useCallback(
        (key: string, mutate: (table: TableNode) => void) => {
            if (!editor.isEditable()) return;

            editor.update(() => {
                const table = $getNodeByKey(key);
                if (!$isTableNode(table)) return;

                // The insert helpers are selection based, so the insertion point
                // has to be moved into the table. Adding a row/column is a
                // structural change, not a navigation: put the caret back.
                const previous = $getSelection();
                const restore = previous ? previous.clone() : null;

                mutate(table);

                if (restore) $setSelection(restore);
            });
        },
        [editor],
    );

    const addRow = (key: string) =>
        mutateTable(key, (table) => {
            const lastRow = table.getLastChild();
            if (!$isTableRowNode(lastRow)) return;
            const lastCell = lastRow.getLastChild();
            if (!$isTableCellNode(lastCell)) return;

            lastCell.selectEnd();
            $insertTableRowAtSelection(true);
        });

    const addColumn = (key: string) =>
        mutateTable(key, (table) => {
            const firstRow = table.getFirstChild();
            if (!$isTableRowNode(firstRow)) return;
            const lastCell = firstRow.getLastChild();
            if (!$isTableCellNode(lastCell)) return;

            lastCell.selectEnd();
            $insertTableColumnAtSelection(true);
        });

    // Hover tracking. `pointermove` covers mouse and pen; touch has no hover and
    // reveals the strips through the selection instead (see below).
    useEffect(() => {
        const onPointerMove = (e: PointerEvent) => {
            pointerRef.current = { x: e.clientX, y: e.clientY };

            if (e.pointerType === "touch") return;

            if (!editor.isEditable()) {
                if (hoverRef.current) clear();
                return;
            }

            const rect = rectRef.current;
            if (
                rect &&
                isPointerInExpandedRect(
                    rect,
                    e.clientX,
                    e.clientY,
                    TABLE_HOVER_ZONE,
                )
            ) {
                // Still around the tracked table: nothing to look up or measure,
                // only the strip hit areas may have changed.
                applyInteractivity();
                return;
            }

            // `closest()` resolves nested tables to the innermost one, which a
            // document-ordered rect scan cannot do.
            const tableEl = (e.target as Element | null)?.closest("table");
            if (tableEl instanceof HTMLTableElement) {
                if (tableEl === hoverRef.current?.el) {
                    applyInteractivity();
                    return;
                }

                const target = resolveTable(tableEl);
                if (!target) {
                    clear();
                    return;
                }
                hoverRef.current = target;
                measure();
                return;
            }

            if (hoverRef.current) {
                hoverRef.current = null;
                measure();
            }
        };

        document.addEventListener("pointermove", onPointerMove, {
            passive: true,
        });
        return () => document.removeEventListener("pointermove", onPointerMove);
    }, [applyInteractivity, clear, editor, measure, resolveTable]);

    // Selection tracking: reveals the strips for keyboard and touch users, and
    // re-measures after edits such as row/column inserts.
    useEffect(() => {
        return editor.registerUpdateListener(({ editorState }) => {
            const key = editorState.read($getSelectionTableKey);
            const el = key ? editor.getElementByKey(key) : null;
            selectionRef.current =
                key && el instanceof HTMLTableElement ? { el, key } : null;
            scheduleMeasure();
        });
    }, [editor, scheduleMeasure]);

    useEffect(() => {
        return editor.registerEditableListener((editable) => {
            if (!editable) clear();
        });
    }, [editor, clear]);

    // Keep the strips glued to the table while the page scrolls or resizes.
    useEffect(() => {
        const onChange = () => scheduleMeasure();
        window.addEventListener("scroll", onChange, {
            capture: true,
            passive: true,
        });
        window.addEventListener("resize", onChange);
        return () => {
            window.removeEventListener("scroll", onChange, { capture: true });
            window.removeEventListener("resize", onChange);
        };
    }, [scheduleMeasure]);

    useEffect(() => {
        const observer = new ResizeObserver(() => scheduleMeasure());
        resizeObserverRef.current = observer;
        return () => {
            observer.disconnect();
            resizeObserverRef.current = null;
            observedRef.current = null;
        };
    }, [scheduleMeasure]);

    useEffect(() => {
        const query = window.matchMedia("(hover: hover) and (pointer: fine)");
        const update = () => {
            hoverCapableRef.current = query.matches;
            applyInteractivity();
        };

        update();
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, [applyInteractivity]);

    // Without a final `pointermove` (pointer left the window, tab switched away)
    // the strips would otherwise stay on screen forever.
    useEffect(() => {
        const onLeave = () => {
            if (!hoverRef.current) return;
            hoverRef.current = null;
            measure();
        };

        document.addEventListener("mouseleave", onLeave);
        window.addEventListener("blur", onLeave);
        return () => {
            document.removeEventListener("mouseleave", onLeave);
            window.removeEventListener("blur", onLeave);
        };
    }, [measure]);

    useEffect(() => {
        return () => {
            if (frameRef.current !== null)
                cancelAnimationFrame(frameRef.current);
        };
    }, []);

    // Position the strips in the same frame they mount in.
    useLayoutEffect(() => {
        applyPosition();
    }, [activeKey, applyPosition]);

    if (!activeKey) return null;

    return createPortal(
        <>
            <button
                ref={rowButtonRef}
                type="button"
                aria-label="Add row"
                onMouseDown={preventFocusLoss}
                onClick={() => addRow(activeKey)}
                className={buttonBaseClasses}
            >
                <Plus aria-hidden className="size-3.5" />
            </button>
            <button
                ref={columnButtonRef}
                type="button"
                aria-label="Add column"
                onMouseDown={preventFocusLoss}
                onClick={() => addColumn(activeKey)}
                className={buttonBaseClasses}
            >
                <Plus aria-hidden className="size-3.5" />
            </button>
        </>,
        document.body,
    );
}
