import { Input } from "@/components/ui/input";
import { isCommitEnter } from "@/lib/keyboard";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

interface RenameInputProps {
    name: string;
    label: string;
    onSave: (name: string) => void;
    onClose: () => void;
}

export function RenameInput({ name, label, onSave, onClose }: RenameInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const closed = useRef(false);
    const [draft, setDraft] = useState(name);

    // Deferred: a menu that opened this still traps focus until the next tick.
    useEffect(() => {
        const timer = setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
        });
        return () => clearTimeout(timer);
    }, []);

    // Closing removes the input, which can fire a second, stale blur.
    const close = (save: boolean) => {
        if (closed.current) return;
        closed.current = true;
        const next = draft.trim();
        if (save && next && next !== name) onSave(next);
        onClose();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (isCommitEnter(event)) close(true);
        if (event.key === "Escape") close(false);
    };

    return (
        <Input
            ref={inputRef}
            aria-label={label}
            className="h-7 text-ellipsis max-md:h-10"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onBlur={() => close(true)}
            onKeyDown={onKeyDown}
        />
    );
}
