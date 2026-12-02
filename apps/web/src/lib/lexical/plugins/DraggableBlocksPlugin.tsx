import { cn } from "@/lib/utils";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import { $createParagraphNode, $getNearestNodeFromDOMNode } from "lexical";
import {
    Code,
    GripVertical,
    Heading1,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Plus,
    Quote,
    Trash2,
    Type,
} from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { findBlockAt, transformBlock, type BlockType } from "../utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type DraggableBlockPluginProps = {
    anchorElement: HTMLElement;
};

type BlockMenuState = {
    open: boolean;
    /**
     * Viewport rect of the grip, captured on open and deliberately kept after
     * closing: Radix keeps the content mounted while its exit animation runs,
     * and the popper re-anchors on every render. Dropping the rect on close
     * would make the menu fly to the top-left corner as it fades out.
     */
    anchor: { top: number; left: number; width: number; height: number } | null;
    blockEl: HTMLElement | null;
};

const CLOSED_MENU: BlockMenuState = {
    open: false,
    anchor: null,
    blockEl: null,
};

export function DraggableBlocksPlugin({
    anchorElement,
}: DraggableBlockPluginProps) {
    const [editor] = useLexicalComposerContext();

    const menuRef = useRef<HTMLDivElement>(null);
    const targetLineRef = useRef<HTMLDivElement>(null);

    const [menu, setMenu] = useState<BlockMenuState>(CLOSED_MENU);
    const { open, anchor, blockEl } = menu;

    const closeMenu = () =>
        setMenu((prev) => (prev.open ? { ...prev, open: false } : prev));

    const handleGripClick = (e: MouseEvent<HTMLDivElement>) => {
        if (open) {
            closeMenu();
            return;
        }
        const grip = e.currentTarget.getBoundingClientRect();
        const nextBlockEl = findBlockAt(editor, grip.top + grip.height / 2);
        if (!nextBlockEl) return;
        setMenu({
            open: true,
            anchor: {
                top: grip.top,
                left: grip.left,
                width: grip.width,
                height: grip.height,
            },
            blockEl: nextBlockEl,
        });
    };

    // Dismissal is owned by Radix's DismissableLayer: `onSelect` closes the menu
    // itself, outside pointerdown and Escape dismiss it. No manual listeners.
    const runOnBlock = (action: (element: HTMLElement) => void) => {
        if (!blockEl) return;
        editor.update(() => {
            action(blockEl);
        });
    };

    const deleteBlock = (element: HTMLElement) => {
        $getNearestNodeFromDOMNode(element)?.remove();
    };

    const insertBlockBelow = (element: HTMLElement) => {
        $getNearestNodeFromDOMNode(element)?.insertAfter($createParagraphNode());
    };

    const transform = (type: BlockType) => {
        if (!blockEl) return;
        transformBlock(editor, blockEl, type);
    };

    // Radix's own dismissable layer already handles outside pointerdown, Escape
    // and focus loss. Hand-rolled document listeners must not be added here: a
    // capture-phase `scroll` listener fires for scrolls *inside* the menu content
    // (which is `overflow-y-auto` and therefore scrolling on short viewports),
    // and a `pointerdown` listener unmounts the menu before `onSelect` can run.
    //
    // Page scrolling is locked by `modal` on the root instead: Radix then wraps
    // the content in RemoveScroll with the menu as its only scrollable shard, and
    // disables pointer events outside. That is the same machinery every other
    // Radix menu in this app uses, and it also covers wheel, touch and pinch.

    return createPortal(
        <>
            <DraggableBlockPlugin_EXPERIMENTAL
                anchorElem={anchorElement}
                menuRef={menuRef}
                targetLineRef={targetLineRef}
                menuComponent={
                    <div
                        ref={menuRef}
                        onClick={handleGripClick}
                        className={cn(
                            "absolute top-0 left-0 flex size-5 cursor-grab items-center justify-center rounded-md",
                            "text-muted-foreground opacity-0",
                            // Animate
                            "transition-[opacity,transform,background-color,color] duration-(--duration-fast) ease-(--ease-standard) hover:bg-accent hover:text-accent-foreground",
                            "active:cursor-grabbing",
                        )}
                    >
                        <GripVertical className="size-4 transition-transform duration-(--duration-fast) ease-(--ease-out-soft) group-hover:-translate-y-px" />
                    </div>
                }
                targetLineComponent={
                    <div
                        ref={targetLineRef}
                        className={cn(
                            "pointer-events-none absolute top-0 left-0 h-0.5 rounded-full bg-primary opacity-0",
                            // Fade only. Position changes must snap
                            "transition-opacity duration-(--duration-fast) ease-(--ease-standard)",
                        )}
                    />
                }
                isOnMenu={(element) =>
                    menuRef.current?.contains(element) ?? false
                }
            />
            {/*
                The root must stay mounted once an anchor exists: Radix owns the
                close through <Presence>, which keeps the content in the DOM for
                the duration of the `data-closed:animate-out` animation and only
                then unmounts it. Rendering `{open && …}` would remove the node
                in the same commit and the exit animation would never play.

                `anchor` therefore outlives `open`; it is only null before the
                menu has ever been opened.
            */}
            {anchor && (
                <DropdownMenu
                    open={open}
                    onOpenChange={(next) => {
                        if (!next) closeMenu();
                    }}
                    // default `modal` is what locks page scrolling while open
                >
                    {/*
                        Radix menus have no anchor slot (unlike Popover), so the
                        anchor is a hit-testable-free proxy pinned to the grip's
                        rect. The grip itself cannot be the trigger:
                        DropdownMenuTrigger calls preventDefault() on pointerdown,
                        which cancels the native `dragstart` that Lexical's
                        draggable-block plugin depends on.
                    */}
                    <DropdownMenuTrigger asChild>
                        <div
                            aria-hidden
                            className="fixed pointer-events-none"
                            style={{
                                top: anchor.top,
                                left: anchor.left,
                                width: anchor.width,
                                height: anchor.height,
                            }}
                        />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        side="bottom"
                        align="start"
                        sideOffset={4}
                        collisionPadding={8}
                        // Never let scrolling the menu chain to the editor.
                        className="rounded-xl overscroll-contain"
                    >
                        <DropdownMenuLabel>Turn Into</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onSelect={() => transform("paragraph")}
                        >
                            <Type className="size-4" /> Text
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("h1")}>
                            <Heading1 className="size-4" />
                            Heading 1
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("h2")}>
                            <Heading2 className="size-4" />
                            Heading 2
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("h3")}>
                            <Heading3 className="size-4" /> Heading 3
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("bullet")}>
                            <List className="size-4" />
                            Bulleted list
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("number")}>
                            <ListOrdered className="size-4" />
                            Numbered list
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("quote")}>
                            <Quote className="size-4" />
                            Quote
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => transform("code")}>
                            <Code className="size-4" />
                            Code
                        </DropdownMenuItem>
                        <div className="my-1 h-px bg-border" />
                        <DropdownMenuItem
                            onSelect={() => runOnBlock(insertBlockBelow)}
                        >
                            <Plus className="size-4" />
                            Insert Below
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onSelect={() => runOnBlock(deleteBlock)}
                        >
                            <Trash2 className="size-4 text-danger-500" /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </>,
        anchorElement,
    );
}
