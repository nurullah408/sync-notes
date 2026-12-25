import type { ReactNode } from "react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES } from "@/lib/themes";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";

type ThemeMenuProps = {
    /** The trigger; must be a single element that forwards its ref, e.g. a Button. */
    children: ReactNode;
    align: "start" | "end";
};

/** The theme choices, shared by the app header and the General settings page. */
export function ThemeMenu({ children, align }: ThemeMenuProps) {
    const { theme = "system", setTheme } = useTheme();

    // Cross-fade the page into the new theme (timed in index.css). Browsers
    // without typed view transitions switch at once.
    const changeTheme = (value: string) => {
        if (
            !("startViewTransition" in document) ||
            !CSS.supports("selector(:active-view-transition-type(theme))")
        ) {
            setTheme(value);
            return;
        }
        document.startViewTransition({
            // next-themes sets the class in an effect; flush it so the new
            // snapshot already has it.
            update: () => flushSync(() => setTheme(value)),
            types: ["theme"],
        });
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
            <DropdownMenuContent
                side="bottom"
                align={align}
                sideOffset={4}
                collisionPadding={8}
                className="rounded-xl overscroll-contain"
            >
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={theme} onValueChange={changeTheme}>
                    {THEMES.map((t) => (
                        <DropdownMenuRadioItem key={t.value} value={t.value}>
                            {t.label}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
