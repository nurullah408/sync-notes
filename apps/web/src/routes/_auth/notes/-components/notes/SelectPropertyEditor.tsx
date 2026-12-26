import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { isCommitEnter } from "@/lib/keyboard";
import {
    INTERACTIVE_SURFACE,
    OPTION_COLOR_CLASSES,
    OPTION_COLOR_LABELS,
    OPTION_COLOR_SWATCHES,
} from "@/lib/note-property-ui";
import { cn } from "@/lib/utils";
import {
    addOption,
    nextOptionColor,
    normalizePropertyName,
    OPTION_COLORS,
    PROPERTY_LIMITS,
    removeOption,
    selectOption,
    toggleOption,
    updateOption,
    type NoteProperty,
    type OptionColor,
    type SelectOption,
} from "@sync-notes/shared";
import { Check, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import type { EditProperties } from "../../-hooks/useNoteProperties";

type SelectPropertyEditorProps = {
    property: NoteProperty;
    edit: EditProperties;
};

function isOptionColor(value: string): value is OptionColor {
    return (OPTION_COLORS as readonly string[]).includes(value);
}

function selectedIdsOf(property: NoteProperty): string[] {
    if (Array.isArray(property.value)) return property.value;
    return typeof property.value === "string" ? [property.value] : [];
}

export function OptionBadge({ option }: { option: SelectOption }) {
    return (
        <span
            className={cn(
                "max-w-full truncate rounded-sm px-1.5 py-0.5 text-xs max-md:text-base",
                OPTION_COLOR_CLASSES[option.color],
            )}
        >
            {option.name}
        </span>
    );
}

export function SelectPropertyEditor({
    property,
    edit,
}: SelectPropertyEditorProps) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState("");
    const [renamingId, setRenamingId] = useState<string | null>(null);

    const isMulti = property.type === "multiSelect";
    const options = property.options ?? [];
    const selectedIds = selectedIdsOf(property);
    const selected = options.filter((o) => selectedIds.includes(o.id));
    const atLimit = options.length >= PROPERTY_LIMITS.optionsPerProperty;

    function pick(optionId: string) {
        edit((ps) => toggleOption(ps, property.id, optionId), "immediate");
        if (!isMulti) setOpen(false);
    }

    function createOrPick() {
        const name = draft.trim();
        if (!name) return;
        const existing = options.find(
            (o) =>
                normalizePropertyName(o.name) === normalizePropertyName(name),
        );
        if (existing) {
            edit(
                (ps) => selectOption(ps, property.id, existing.id),
                "immediate",
            );
        } else if (!atLimit) {
            const option: SelectOption = {
                id: crypto.randomUUID(),
                name: name.slice(0, PROPERTY_LIMITS.nameLength),
                color: nextOptionColor(options),
            };
            edit(
                (ps) =>
                    selectOption(
                        addOption(ps, property.id, option),
                        property.id,
                        option.id,
                    ),
                "immediate",
            );
        }
        setDraft("");
        if (!isMulti) setOpen(false);
    }

    function onDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        if (isCommitEnter(event)) createOrPick();
    }

    function rename(optionId: string, name: string) {
        setRenamingId(null);
        const trimmed = name.trim();
        if (!trimmed) return;
        edit(
            (ps) =>
                updateOption(ps, property.id, optionId, {
                    name: trimmed.slice(0, PROPERTY_LIMITS.nameLength),
                }),
            "immediate",
        );
    }

    const summary = selected.map((o) => o.name).join(", ") || "Empty";

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={`${property.name}: ${summary}`}
                    className={cn(
                        "flex min-h-8 w-full min-w-0 flex-wrap items-center gap-1 rounded-sm px-1 text-left focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
                        INTERACTIVE_SURFACE,
                    )}
                >
                    {selected.length > 0 ? (
                        selected.map((o) => (
                            <OptionBadge key={o.id} option={o} />
                        ))
                    ) : (
                        <span className="text-sm text-muted-foreground">
                            Empty
                        </span>
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                side="bottom"
                sideOffset={4}
                collisionPadding={8}
                // Same surface as the property menus (DropdownMenuContent + rounded-xl).
                className="w-64 gap-1.5 rounded-xl p-1.5 overscroll-contain"
            >
                <Input
                    value={draft}
                    onChange={(e) => setDraft(e.currentTarget.value)}
                    onKeyDown={onDraftKeyDown}
                    maxLength={PROPERTY_LIMITS.nameLength}
                    placeholder={
                        atLimit
                            ? "Search options"
                            : "Search or create an option"
                    }
                    aria-label={`Search or create a ${property.name} option`}
                    className="px-3"
                />
                {atLimit && (
                    <p className="px-3 text-xs text-muted-foreground">
                        This property has the maximum of{" "}
                        {PROPERTY_LIMITS.optionsPerProperty} options.
                    </p>
                )}
                <ul className="flex max-h-60 flex-col overflow-y-auto overscroll-contain">
                    {options
                        .filter((o) =>
                            normalizePropertyName(o.name).includes(
                                normalizePropertyName(draft),
                            ),
                        )
                        .map((option) => {
                            const isSelected = selectedIds.includes(option.id);
                            return (
                                <li
                                    key={option.id}
                                    className="flex items-center gap-1"
                                >
                                    {renamingId === option.id ? (
                                        <Input
                                            autoFocus
                                            defaultValue={option.name}
                                            maxLength={
                                                PROPERTY_LIMITS.nameLength
                                            }
                                            aria-label="Option name"
                                            className="h-9 flex-1 px-3"
                                            onBlur={(e) =>
                                                rename(
                                                    option.id,
                                                    e.currentTarget.value,
                                                )
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Escape") {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setRenamingId(null);
                                                } else if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    if (isCommitEnter(e)) {
                                                        rename(
                                                            option.id,
                                                            e.currentTarget
                                                                .value,
                                                        );
                                                    }
                                                }
                                            }}
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => pick(option.id)}
                                            className={cn(
                                                "flex min-w-0 flex-1 cursor-default items-center gap-2.5 px-3 py-2 text-left outline-hidden select-none focus-visible:bg-accent focus-visible:text-accent-foreground",
                                                INTERACTIVE_SURFACE,
                                            )}
                                        >
                                            <Check
                                                aria-hidden
                                                className={cn(
                                                    "size-3.5 shrink-0",
                                                    !isSelected && "invisible",
                                                )}
                                            />
                                            <OptionBadge option={option} />
                                        </button>
                                    )}
                                    <OptionMenu
                                        option={option}
                                        onRename={() =>
                                            setRenamingId(option.id)
                                        }
                                        onRecolor={(color) =>
                                            edit(
                                                (ps) =>
                                                    updateOption(
                                                        ps,
                                                        property.id,
                                                        option.id,
                                                        { color },
                                                    ),
                                                "immediate",
                                            )
                                        }
                                        onDelete={() =>
                                            edit(
                                                (ps) =>
                                                    removeOption(
                                                        ps,
                                                        property.id,
                                                        option.id,
                                                    ),
                                                "immediate",
                                            )
                                        }
                                    />
                                </li>
                            );
                        })}
                </ul>
            </PopoverContent>
        </Popover>
    );
}

type OptionMenuProps = {
    option: SelectOption;
    onRename: () => void;
    onRecolor: (color: OptionColor) => void;
    onDelete: () => void;
};

function OptionMenu({
    option,
    onRename,
    onRecolor,
    onDelete,
}: OptionMenuProps) {
    // Rename moves focus into an input; stop the menu from returning it to the trigger.
    const keepFocusRef = useRef(false);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Options for ${option.name}`}
                    className={INTERACTIVE_SURFACE}
                >
                    <MoreHorizontal />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                side="right"
                sideOffset={4}
                collisionPadding={8}
                // Never let scrolling the menu chain to the page.
                className="rounded-xl overscroll-contain"
                onCloseAutoFocus={(e) => {
                    if (keepFocusRef.current) {
                        e.preventDefault();
                        keepFocusRef.current = false;
                    }
                }}
            >
                <DropdownMenuItem
                    onSelect={() => {
                        keepFocusRef.current = true;
                        onRename();
                    }}
                >
                    <Pencil className="size-4" />
                    Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Color</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={option.color}
                    onValueChange={(value) => {
                        if (isOptionColor(value)) onRecolor(value);
                    }}
                >
                    {OPTION_COLORS.map((color) => (
                        <DropdownMenuRadioItem key={color} value={color}>
                            <span
                                aria-hidden
                                className={cn(
                                    "size-3 rounded-sm",
                                    OPTION_COLOR_SWATCHES[color],
                                )}
                            />
                            {OPTION_COLOR_LABELS[color]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onDelete}>
                    <Trash2 className="size-4 text-danger-500" />
                    Delete
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
