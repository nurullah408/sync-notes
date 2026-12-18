import { useState } from "react";
import { Check } from "lucide-react";
import { useDebouncedCallback } from "@/hooks/useDebounce";

export const LANDING_TITLE_KEY = "sync-notes:landing-title";
const DEFAULT_TITLE = "Notes that save as you type";
// Same feel as the editor's autosave: save once the visitor pauses.
const SAVE_DELAY_MS = 500;

function readStoredTitle(): string {
    try {
        return localStorage.getItem(LANDING_TITLE_KEY) ?? DEFAULT_TITLE;
    } catch {
        // Storage can be blocked (private mode, disabled cookies).
        return DEFAULT_TITLE;
    }
}

/**
 * The landing page's headline is an editable note title. Edits are kept in
 * this browser, so the "Saved" status it shows is true.
 */
export function LandingTitle() {
    // Read once: the heading is uncontrolled, React must not rewrite its text
    // while the visitor is typing in it.
    const [initialTitle] = useState(readStoredTitle);
    const [saving, setSaving] = useState(false);

    const save = useDebouncedCallback((text: string) => {
        try {
            localStorage.setItem(LANDING_TITLE_KEY, text);
        } catch {
            // Nothing to keep it in; the title still works for this visit.
        }
        setSaving(false);
    }, SAVE_DELAY_MS);

    return (
        <div className="flex flex-col gap-3">
            <h1
                contentEditable="plaintext-only"
                suppressContentEditableWarning
                spellCheck={false}
                aria-describedby="landing-title-hint"
                onInput={(event) => {
                    setSaving(true);
                    save(event.currentTarget.textContent ?? "");
                }}
                onKeyDown={(event) => {
                    // A title is one line, as in the app.
                    if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                    }
                }}
                className="-mx-2 rounded-md px-2 font-heading text-display font-extrabold tracking-tight text-balance text-foreground caret-brand empty:before:text-muted-foreground empty:before:content-['Untitled']"
            >
                {initialTitle}
            </h1>
            <p
                id="landing-title-hint"
                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground"
            >
                <span role="status" className="flex items-center gap-1">
                    {saving ? (
                        "Saving…"
                    ) : (
                        <>
                            <Check aria-hidden className="size-4 text-success" />
                            Saved
                        </>
                    )}
                </span>
                <span>This title is editable. Try it.</span>
            </p>
        </div>
    );
}
