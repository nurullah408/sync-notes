import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INTERACTIVE_SURFACE, PROPERTY_TYPE_UI } from "@/lib/note-property-ui";
import { cn } from "@/lib/utils";
import { PROPERTY_TYPES, type PropertyType } from "@sync-notes/shared";
import { Plus } from "lucide-react";

type AddPropertyMenuProps = {
    disabled: boolean;
    onAdd: (type: PropertyType) => void;
};

export function AddPropertyMenu({ disabled, onAdd }: AddPropertyMenuProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild disabled={disabled}>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                        "self-start text-muted-foreground max-md:text-base",
                        INTERACTIVE_SURFACE,
                    )}
                >
                    <Plus data-icon="inline-start" />
                    Add Property
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="start"
                side="bottom"
                sideOffset={4}
                collisionPadding={8}
                // Never let scrolling the menu chain to the page.
                className="rounded-xl overscroll-contain"
            >
                <DropdownMenuLabel>Property Type</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {PROPERTY_TYPES.map((type) => {
                    const { label, icon: Icon } = PROPERTY_TYPE_UI[type];
                    return (
                        <DropdownMenuItem
                            key={type}
                            onSelect={() => onAdd(type)}
                        >
                            <Icon className="size-4" />
                            {label}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
