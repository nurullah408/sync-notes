import { Button } from "@/components/ui/button";
import { ThemeMenu } from "@/components/ThemeMenu";
import { INTERACTIVE_SURFACE } from "@/lib/note-property-ui";
import { MOBILE_ICON_BUTTON } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { findTheme } from "@/lib/themes";
import { useTheme } from "next-themes";

export function HeaderThemeMenu() {
    const { theme } = useTheme();
    const { icon: Icon } = findTheme(theme);

    return (
        <ThemeMenu align="end">
            {/* Not named plain "Theme": General settings already has that control. */}
            <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Change theme"
                className={cn(INTERACTIVE_SURFACE, MOBILE_ICON_BUTTON)}
            >
                <Icon className="size-4" />
            </Button>
        </ThemeMenu>
    );
}
