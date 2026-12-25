import { ThemeMenu } from "@/components/ThemeMenu";
import { Button } from "@/components/ui/button";
import { INTERACTIVE_SURFACE } from "@/lib/note-property-ui";
import { findTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeSelect() {
    const { theme } = useTheme();

    return (
        <ThemeMenu align="start">
            <Button
                id="theme"
                variant="outline"
                aria-label="Theme"
                className={cn("w-fit justify-between gap-2", INTERACTIVE_SURFACE)}
            >
                {findTheme(theme).label}
                <ChevronDown className="size-4" />
            </Button>
        </ThemeMenu>
    );
}
