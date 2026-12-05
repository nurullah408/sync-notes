import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { INTERACTIVE_SURFACE, PROPERTY_TYPE_UI } from "@/lib/note-property-ui";
import { cn } from "@/lib/utils";
import {
    changePropertyType,
    isPropertyType,
    moveProperty,
    normalizePropertyName,
    PROPERTY_LIMITS,
    PROPERTY_TYPES,
    removeProperty,
    renameProperty,
    type NoteProperty,
} from "@sync-notes/shared";
import {
    ArrowDown,
    ArrowUp,
    MoreHorizontal,
    Shapes,
    Trash2,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import type { EditProperties } from "../-hooks/useNoteProperties";
import { PropertyValueEditor } from "./PropertyValueEditor";

type PropertyRowProps = {
    property: NoteProperty;
    properties: NoteProperty[];
    index: number;
    createdAt: string;
    edit: EditProperties;
};

export function PropertyRow({
    property,
    properties,
    index,
    createdAt,
    edit,
}: PropertyRowProps) {
    const { icon: Icon } = PROPERTY_TYPE_UI[property.type];

    return (
        <div className="group/property flex items-start gap-2">
            <div className="flex w-44 shrink-0 items-start gap-1.5 text-muted-foreground">
                <Icon aria-hidden className="mt-2.5 size-3.5 shrink-0" />
                <PropertyNameInput
                    property={property}
                    properties={properties}
                    edit={edit}
                />
            </div>
            <div className="min-w-0 flex-1">
                <PropertyValueEditor
                    // Remount on type change: value drafts must reset with it.
                    key={property.type}
                    property={property}
                    createdAt={createdAt}
                    edit={edit}
                />
            </div>
            <PropertyMenu
                property={property}
                isFirst={index === 0}
                isLast={index === properties.length - 1}
                edit={edit}
            />
        </div>
    );
}

type PropertyNameInputProps = {
    property: NoteProperty;
    properties: NoteProperty[];
    edit: EditProperties;
};

/**
 * Saves valid names as you type. An empty or duplicate name reverts on blur to
 * the name from when editing started: typing toward a duplicate saves its
 * prefixes ("summar" on the way to "summary"), so the current name may be one
 * the user never meant.
 */
function PropertyNameInput({
    property,
    properties,
    edit,
}: PropertyNameInputProps) {
    const [draft, setDraft] = useState(property.name);
    const nameOnFocus = useRef(property.name);
    const errorId = useId();

    const isTaken = (name: string) =>
        properties.some(
            (p) =>
                p.id !== property.id &&
                normalizePropertyName(p.name) === normalizePropertyName(name),
        );
    const isDuplicate = isTaken(draft);

    return (
        <div className="flex min-w-0 flex-1 flex-col">
            <Input
                value={draft}
                onChange={(e) => {
                    const name = e.currentTarget.value;
                    setDraft(name);
                    if (name.trim() && !isTaken(name)) {
                        edit(
                            (ps) =>
                                renameProperty(ps, property.id, name.trim()),
                            "debounced",
                        );
                    }
                }}
                onFocus={() => {
                    nameOnFocus.current = property.name;
                }}
                onBlur={() => {
                    if (draft.trim() && !isDuplicate) return;
                    const original = nameOnFocus.current;
                    setDraft(original);
                    if (property.name !== original) {
                        edit(
                            (ps) => renameProperty(ps, property.id, original),
                            "immediate",
                        );
                    }
                }}
                maxLength={PROPERTY_LIMITS.nameLength}
                aria-label="Property name"
                aria-invalid={isDuplicate}
                aria-describedby={isDuplicate ? errorId : undefined}
                className="h-8 px-1 text-sm text-muted-foreground border-b-transparent hover:border-b-input"
            />
            {isDuplicate && (
                <p id={errorId} className="px-1 text-xs text-destructive">
                    Another property already has this name.
                </p>
            )}
        </div>
    );
}

type PropertyMenuProps = {
    property: NoteProperty;
    isFirst: boolean;
    isLast: boolean;
    edit: EditProperties;
};

function PropertyMenu({ property, isFirst, isLast, edit }: PropertyMenuProps) {
    const move = (offset: number) =>
        edit((ps) => moveProperty(ps, property.id, offset), "immediate");

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Options for ${property.name || "property"}`}
                    className={cn(
                        "text-muted-foreground rounded-md opacity-0",
                        INTERACTIVE_SURFACE,
                        "group-hover/property:opacity-100 group-focus-within/property:opacity-100",
                        "focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100",
                    )}
                >
                    <MoreHorizontal />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                side="bottom"
                sideOffset={4}
                collisionPadding={8}
                // Never let scrolling the menu chain to the page.
                className="rounded-xl overscroll-contain"
            >
                <DropdownMenuLabel className="max-w-56 truncate">
                    {property.name || "Property"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Shapes className="size-4" />
                        Change Type
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="rounded-xl overscroll-contain">
                        <DropdownMenuRadioGroup
                            value={property.type}
                            onValueChange={(type) => {
                                if (!isPropertyType(type)) return;
                                edit(
                                    (ps) =>
                                        changePropertyType(
                                            ps,
                                            property.id,
                                            type,
                                        ),
                                    "immediate",
                                );
                            }}
                        >
                            {PROPERTY_TYPES.map((type) => {
                                const { label, icon: TypeIcon } =
                                    PROPERTY_TYPE_UI[type];
                                return (
                                    <DropdownMenuRadioItem
                                        key={type}
                                        value={type}
                                    >
                                        <TypeIcon className="size-4" />
                                        {label}
                                    </DropdownMenuRadioItem>
                                );
                            })}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuItem disabled={isFirst} onSelect={() => move(-1)}>
                    <ArrowUp className="size-4" />
                    Move Up
                </DropdownMenuItem>
                <DropdownMenuItem disabled={isLast} onSelect={() => move(1)}>
                    <ArrowDown className="size-4" />
                    Move Down
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onSelect={() =>
                        edit(
                            (ps) => removeProperty(ps, property.id),
                            "immediate",
                        )
                    }
                >
                    <Trash2 className="size-4 text-danger-500" />
                    Delete
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
