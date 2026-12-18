---
name: editor-plugin
description: Add or change a Lexical editor plugin in apps/web (toolbars, menus, drag handles, table affordances, slash menu). Use when touching apps/web/src/lib/lexical/** or the editor theme in src/lib/constants.ts.
---

# Editor plugins

Scope: `apps/web/src/lib/lexical/**`, `apps/web/src/components/lexical-editor.tsx`, and the
`EDITOR_THEME` object in `apps/web/src/lib/constants.ts`.

Read `apps/web/AGENTS.md` first for the overlay and measurement rules — this skill is the
step-by-step procedure for them.

## Procedure

1. **Decide the anchoring model before writing code.**

    | Need                         | Use |
    | ---------------------------- | --- |
    | Opens from a real button the |

can also reach by keyboard | `DropdownMenuTrigger` on that button |
| Follows the caret or a block, not a durable element | computed rect + `pointer-events-none` proxy trigger |
| Arbitrary panel with inputs | `Popover` (Radix `Popover.Anchor`) |

2. **Open/close state**: one reducer-ish object in `useState`
   (`{ open, anchor, target }`), not several booleans. `anchor`/`target` must survive
   `open: false`, because Radix keeps the content mounted for the exit animation and
   re-anchors on every render.

3. **Render the Radix root unconditionally** once an anchor exists. `{open && <DropdownMenu>}`
   kills the closing animation.

4. **Never register `document`-level dismissal.** No `pointerdown`, `keydown` or `scroll`
   listeners. If clicks are being swallowed, the fix is a Radix prop
   (`onPointerDownOutside`, `modal`, `collisionPadding`), not another listener.
   Scroll locking comes from `modal` (RemoveScroll), never from toggling `overflow` yourself.

5. **Position with rAF + direct `style` writes.** Read the target rect once per frame:

    ```ts
    const schedule = () => {
        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = null;
            const rect = el.getBoundingClientRect();
            panel.style.top = `${rect.bottom + 4}px`;
        });
    };
    ```

    Subscribe to `scroll` with `{ capture: true, passive: true }` (element scrolls don't
    bubble), `resize`, and a `ResizeObserver` on the target — container reflow (collapsing the
    sidebar) fires neither `window` event.

6. **Resolve the target through Lexical, not the DOM alone.**
   `editor.read(() => $getNearestNodeFromDOMNode(el))` also acts as an ownership check: it
   returns `null` for DOM owned by another editor instance. Use `el.closest("table")`-style
   hit-testing; a rect scan over `querySelectorAll` picks the _outer_ table for nested ones.

7. **Editor mutations**: `editor.update(() => …)`. Selection-based helpers
   (`$insertTableRowAtSelection`, `$setBlocksType`, …) move the caret to work — capture
   `$getSelection()?.clone()` and `$setSelection()` it back afterwards.
   Re-check `editor.isEditable()` inside the command; visibility checked at hover time goes stale.

8. **Classes**: token utilities only (`text-muted-foreground`, `bg-popover`,
   `z-(--z-dropdown)`, `rounded-md`, `no-scrollbar`). `radius-*` and `scrollbar-width-none`
   do not exist. Merge with `cn()`.

9. **Register** the plugin in `components/lexical-editor.tsx`, after the nodes/plugins it
   depends on.

## Verify

```sh
pnpm --filter @sync-notes/web typecheck
pnpm --filter @sync-notes/web build
```

Then, in the browser:

- Open the overlay, then close it. The content must stay in the DOM ~100 ms with
  `data-state="closed"` and `animation-name: exit` (Elements panel).
- Click an item → it must actually run. If nothing happens, a `pointerdown` listener is
  eating the event before `onSelect`.
- Short viewport (or devtools device mode): scroll _inside_ the menu. It must scroll, not close.
- Scroll the page while open: the page must not move (`modal` → RemoveScroll).
- Rebuild and `grep` the class in `dist/assets/*.css` — Tailwind drops unknown utilities
  silently, so "looks like nothing happened" is usually a class that never compiled.

## Traps already paid for

- Capture-phase `scroll` listener on `window` receives scrolls from the menu content.
- `DropdownMenuTrigger` calls `preventDefault()` on `pointerdown` → cancels `dragstart`,
  so the Lexical drag grip can never be the trigger.
- `EDITOR_THEME` is typed with `satisfies EditorThemeClasses`, which has
  `[key: string]: any` — a misspelled theme key is not a type error, just dead config.
- Portalling into `anchorElement` is only required by `DraggableBlockPlugin_EXPERIMENTAL`.
