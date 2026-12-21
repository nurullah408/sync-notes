import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INTERACTIVE_SURFACE } from "@/lib/note-property-ui";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";

const THEMES = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
] as const;

export function ThemeSelect() {
    const { theme = "system", setTheme } = useTheme();
    const current = THEMES.find((t) => t.value === theme) ?? THEMES[2];

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    id="theme"
                    variant="outline"
                    aria-label="Theme"
                    className={cn("w-fit justify-between gap-2", INTERACTIVE_SURFACE)}
                >
                    {current.label}
                    <ChevronDown className="size-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                side="bottom"
                align="start"
                sideOffset={4}
                collisionPadding={8}
                className="rounded-xl overscroll-contain"
            >
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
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
