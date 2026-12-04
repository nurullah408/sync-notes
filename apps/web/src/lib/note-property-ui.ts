import type { OptionColor, PropertyType } from "@sync-notes/shared";
import {
    AtSign,
    CircleChevronDown,
    Clock,
    Hash,
    Link,
    ListChecks,
    SquareCheck,
    Type,
    type LucideIcon,
} from "lucide-react";

// Web-only presentation for note properties. Types, rules and edit helpers live
// in @sync-notes/shared — see apps/web/docs/TODO-note-properties.md.

export const PROPERTY_TYPE_UI: Record<
    PropertyType,
    { label: string; icon: LucideIcon }
> = {
    text: { label: "Text", icon: Type },
    number: { label: "Number", icon: Hash },
    select: { label: "Select", icon: CircleChevronDown },
    multiSelect: { label: "Multi-select", icon: ListChecks },
    checkbox: { label: "Checkbox", icon: SquareCheck },
    url: { label: "URL", icon: Link },
    email: { label: "Email", icon: AtSign },
    createdTime: { label: "Created time", icon: Clock },
};

// The app's hover/open surface (menu items, the editor's block grip): accent
// tokens, timed by the motion tokens. Also overrides the ghost Button's
// muted hover, including its separate `dark:hover:bg-muted/50`. Merge with
// cn() so it wins over a component's own classes.
export const INTERACTIVE_SURFACE =
    "transition-[opacity,background-color,color] duration-(--duration-fast) ease-(--ease-standard) hover:bg-accent dark:hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground";

// Literal class strings: Tailwind only generates classes it can see verbatim.
export const OPTION_COLOR_CLASSES: Record<OptionColor, string> = {
    default: "bg-muted text-foreground",
    "chart-1": "bg-chart-1/20 text-foreground",
    "chart-2": "bg-chart-2/20 text-foreground",
    "chart-3": "bg-chart-3/20 text-foreground",
    "chart-4": "bg-chart-4/20 text-foreground",
    "chart-5": "bg-chart-5/20 text-foreground",
};

// Swatches in the color picker: the solid token, so the choice is easy to see.
export const OPTION_COLOR_SWATCHES: Record<OptionColor, string> = {
    default: "bg-muted-foreground",
    "chart-1": "bg-chart-1",
    "chart-2": "bg-chart-2",
    "chart-3": "bg-chart-3",
    "chart-4": "bg-chart-4",
    "chart-5": "bg-chart-5",
};

export const OPTION_COLOR_LABELS: Record<OptionColor, string> = {
    // Hues of the --chart-* tokens in src/styles/tokens.css.
    default: "Gray",
    "chart-1": "Blue",
    "chart-2": "Teal",
    "chart-3": "Violet",
    "chart-4": "Ochre",
    "chart-5": "Rose",
};
