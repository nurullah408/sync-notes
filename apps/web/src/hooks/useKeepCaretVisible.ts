import { useEffect, type RefObject } from "react";

const CARET_MARGIN = 16;

function caretBottom(): number | null {
    const selection = window.getSelection();
    if (!selection?.rangeCount) return null;
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.height) return rect.bottom;
    // An empty line has no range rect.
    const node = selection.focusNode;
    const element = node instanceof Element ? node : node?.parentElement;
    return element?.getBoundingClientRect().bottom ?? null;
}

/** Scrolls the caret back into view when a keyboard shrinks the container. */
export function useKeepCaretVisible(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const container = ref.current;
        if (!container) return;
        let height = container.clientHeight;

        const observer = new ResizeObserver(() => {
            const shrank = container.clientHeight < height;
            height = container.clientHeight;
            const focused = document.activeElement;
            if (!shrank || !(focused instanceof HTMLElement)) return;
            if (!focused.isContentEditable) return;

            const bottom = caretBottom();
            if (bottom === null) return;
            const hidden =
                bottom + CARET_MARGIN -
                container.getBoundingClientRect().bottom;
            if (hidden > 0) container.scrollTop += hidden;
        });

        observer.observe(container);
        return () => observer.disconnect();
    }, [ref]);
}
