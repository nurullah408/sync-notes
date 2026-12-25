import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { GripVertical } from "lucide-react";
import type { PropertyType, SelectOption } from "@sync-notes/shared";
import IconV1 from "@/assets/variant-1.svg?react";
import { Button } from "@/components/ui/button";
import { EDITOR_THEME } from "@/lib/constants";
import {
    INTERACTIVE_SURFACE,
    OPTION_COLOR_CLASSES,
    PROPERTY_TYPE_UI,
} from "@/lib/note-property-ui";
import { cn } from "@/lib/utils";
import { LandingTitle } from "./-components/LandingTitle";

export const Route = createFileRoute("/")({
    component: RouteComponent,
});

// The page is a SyncNotes note: an editable title, a property list, then
// blocks styled with the editor's own theme, so it looks like the product.

const SLIDE_LEFT = { types: ["slide-left"] };

type SampleProperty = {
    name: string;
    type: PropertyType;
    options?: SelectOption[];
};

const SAMPLE_PROPERTIES: SampleProperty[] = [
    {
        name: "Status",
        type: "select",
        options: [{ id: "draft", name: "Draft", color: "chart-4" }],
    },
    {
        name: "Tags",
        type: "multiSelect",
        options: [
            { id: "ideas", name: "Ideas", color: "chart-2" },
            { id: "work", name: "Work", color: "chart-1" },
        ],
    },
    { name: "Created", type: "createdTime" },
];

const SHORTCUTS = [
    { type: "#", result: "Heading" },
    { type: "-", result: "Bulleted list" },
    { type: "1.", result: "Numbered list" },
    { type: "[ ]", result: "Checklist" },
    { type: ">", result: "Quote" },
];

const FIRST_STEPS = [
    "Create an account",
    "Write your first note",
    "Give it a status and a few tags",
];

function RouteComponent() {
    return (
        <div className="[view-transition-name:main-content] h-full overflow-y-auto bg-background text-foreground">
            <header className="sticky top-0 z-(--z-sticky) border-b border-border bg-background">
                <div className="mx-auto flex h-14 max-w-editor items-center justify-between px-8">
                    <Link
                        to="/"
                        className="flex items-center gap-2 rounded-md font-heading text-lg font-bold"
                    >
                        <IconV1 aria-hidden className="size-7 text-brand" />
                        SyncNotes
                    </Link>
                    <nav
                        aria-label="Account"
                        className="flex items-center gap-1"
                    >
                        <Button
                            variant="ghost"
                            nativeButton={false}
                            render={
                                <Link
                                    to="/login"
                                    viewTransition={SLIDE_LEFT}
                                    preload={false}
                                />
                            }
                            className={cn(
                                "h-8 px-3 text-sm",
                                INTERACTIVE_SURFACE,
                            )}
                        >
                            Log in
                        </Button>
                        <Button
                            nativeButton={false}
                            render={
                                <Link
                                    to="/signup"
                                    viewTransition={SLIDE_LEFT}
                                    preload={false}
                                />
                            }
                            className="h-8 px-3 text-sm"
                        >
                            Sign up
                        </Button>
                    </nav>
                </div>
            </header>

            <main className="mx-auto w-full max-w-editor px-8 pt-16 pb-24 sm:pt-24">
                <LandingTitle />

                <NotePropertyList />

                <div className="mt-10 text-editor">
                    <Block>
                        <p>
                            SyncNotes is a block editor for everything you write
                            down. Every change saves as you type, and your notes
                            are waiting the next time you log in, from any
                            browser.
                        </p>
                    </Block>

                    <Button
                        nativeButton={false}
                        render={
                            <Link
                                to="/signup"
                                viewTransition={SLIDE_LEFT}
                                preload={false}
                            />
                        }
                        className="mt-6 h-10 px-4 text-sm"
                    >
                        Create an account
                    </Button>

                    <Block>
                        <h2 className={cn(EDITOR_THEME.heading.h2, "mt-16")}>
                            Write in blocks
                        </h2>
                    </Block>
                    <Block>
                        <p>
                            Type{" "}
                            <code className={EDITOR_THEME.text.code}>/</code> on
                            an empty line to add a heading, list, quote or
                            table. Or start a line with a Markdown shortcut:
                        </p>
                    </Block>
                    <Block>
                        <div className={EDITOR_THEME.tableScrollableWrapper}>
                            <table className={EDITOR_THEME.table}>
                                <thead>
                                    <tr>
                                        <th
                                            scope="col"
                                            className={cn(
                                                EDITOR_THEME.tableCell,
                                                EDITOR_THEME.tableCellHeader,
                                            )}
                                        >
                                            Type
                                        </th>
                                        <th
                                            scope="col"
                                            className={cn(
                                                EDITOR_THEME.tableCell,
                                                EDITOR_THEME.tableCellHeader,
                                            )}
                                        >
                                            To get
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {SHORTCUTS.map((shortcut) => (
                                        <tr key={shortcut.type}>
                                            <td
                                                className={
                                                    EDITOR_THEME.tableCell
                                                }
                                            >
                                                <code
                                                    className={
                                                        EDITOR_THEME.text.code
                                                    }
                                                >
                                                    {shortcut.type}
                                                </code>
                                            </td>
                                            <td
                                                className={
                                                    EDITOR_THEME.tableCell
                                                }
                                            >
                                                {shortcut.result}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Block>

                    <Block>
                        <h2 className={cn(EDITOR_THEME.heading.h2, "mt-12")}>
                            Rearrange as you go
                        </h2>
                    </Block>
                    <Block>
                        <p>
                            Point at a block and a handle appears on its left,
                            like the one beside this paragraph. Drag it to move
                            the block, or click it to turn the block into a
                            heading, quote or code block.
                        </p>
                    </Block>

                    <Block>
                        <h2 className={cn(EDITOR_THEME.heading.h2, "mt-12")}>
                            Keep details in properties
                        </h2>
                    </Block>
                    <Block>
                        <p>
                            The status, tags and date at the top of this page
                            are properties. A note can have text, number,
                            select, multi-select, checkbox, URL, email and
                            created-time properties, and they save just like the
                            text does.
                        </p>
                    </Block>

                    <Block>
                        <h2 className={cn(EDITOR_THEME.heading.h2, "mt-12")}>
                            First steps
                        </h2>
                    </Block>
                    <Block>
                        <ul className="my-2 flex flex-col gap-1">
                            {FIRST_STEPS.map((step) => (
                                <li key={step}>
                                    <ChecklistItem>{step}</ChecklistItem>
                                </li>
                            ))}
                        </ul>
                    </Block>
                </div>
            </main>

            <footer className="border-t border-border">
                <div className="mx-auto flex max-w-editor flex-wrap items-center justify-between gap-4 px-8 py-8 text-sm text-muted-foreground">
                    <span className="font-heading font-bold text-foreground">
                        SyncNotes
                    </span>
                    <nav aria-label="Footer" className="flex gap-4">
                        <Link
                            to="/login"
                            viewTransition={SLIDE_LEFT}
                            preload={false}
                            className="rounded-sm transition-colors duration-(--duration-fast) ease-(--ease-standard) hover:text-foreground"
                        >
                            Log in
                        </Link>
                        <Link
                            to="/signup"
                            viewTransition={SLIDE_LEFT}
                            preload={false}
                            className="rounded-sm transition-colors duration-(--duration-fast) ease-(--ease-standard) hover:text-foreground"
                        >
                            Sign up
                        </Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}

/** A block of the note, with the editor's drag handle shown on hover. */
function Block({ children }: { children: ReactNode }) {
    return (
        <div className="group/block relative">
            <GripVertical
                aria-hidden
                className="absolute top-1.5 -left-6 size-4 text-muted-foreground opacity-0 transition-opacity duration-(--duration-fast) ease-(--ease-standard) group-hover/block:opacity-100"
            />
            {children}
        </div>
    );
}

/** Mirrors PropertyRow: icon and name on the left, the value beside it. */
function NotePropertyList() {
    const created = new Date().toLocaleDateString(undefined, {
        dateStyle: "long",
    });

    return (
        <dl className="mt-8 flex flex-col gap-0.5">
            {SAMPLE_PROPERTIES.map((property) => {
                const { icon: Icon } = PROPERTY_TYPE_UI[property.type];
                return (
                    <div key={property.name} className="flex items-start gap-2">
                        <dt className="flex w-32 shrink-0 items-start gap-1.5 text-muted-foreground sm:w-44">
                            <Icon
                                aria-hidden
                                className="mt-2.5 size-3.5 shrink-0"
                            />
                            <span className="flex h-8 items-center px-1 text-sm">
                                {property.name}
                            </span>
                        </dt>
                        <dd className="flex min-h-8 min-w-0 flex-1 flex-wrap items-center gap-1 px-1 text-sm">
                            {property.options ? (
                                property.options.map((option) => (
                                    <span
                                        key={option.id}
                                        className={cn(
                                            "max-w-full truncate rounded-sm px-1.5 py-0.5 text-xs",
                                            OPTION_COLOR_CLASSES[option.color],
                                        )}
                                    >
                                        {option.name}
                                    </span>
                                ))
                            ) : (
                                <time className="text-muted-foreground">
                                    {created}
                                </time>
                            )}
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
}

/** A real checkbox drawn with the editor's checklist glyphs (☐ / ✓). */
function ChecklistItem({ children }: { children: ReactNode }) {
    return (
        <label className="relative flex cursor-pointer pl-6 has-checked:text-muted-foreground has-checked:line-through">
            <input type="checkbox" className="peer sr-only" />
            <span
                aria-hidden
                className="absolute top-0 left-0 rounded-xs text-muted-foreground peer-checked:hidden peer-focus-visible:outline-2 peer-focus-visible:outline-ring"
            >
                ☐
            </span>
            <span
                aria-hidden
                className="absolute top-0 left-0 hidden rounded-xs text-primary peer-checked:inline peer-focus-visible:outline-2 peer-focus-visible:outline-ring"
            >
                ✓
            </span>
            {children}
        </label>
    );
}
