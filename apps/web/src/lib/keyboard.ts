import type { KeyboardEvent } from "react";

/**
 * Enter that commits, not Enter that confirms an IME candidate (Japanese,
 * Chinese, Korean input). Safari can report `isComposing: false` on the
 * confirming keydown, so also treat keyCode 229 (VK_PROCESSKEY) as composing.
 */
export function isCommitEnter(event: KeyboardEvent<HTMLElement>): boolean {
    return (
        event.key === "Enter" &&
        !event.nativeEvent.isComposing &&
        event.keyCode !== 229
    );
}
