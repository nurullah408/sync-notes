import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { MOBILE_ROW } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { Pencil } from "lucide-react";

export function RenameMenuItem({ onClick }: { onClick: () => void }) {
    return (
        <DropdownMenuItem asChild>
            <Button
                variant={"outline"}
                className={cn("w-full rounded-sm", MOBILE_ROW)}
                onClick={onClick}
            >
                <Pencil className="size-4" />
                Rename
            </Button>
        </DropdownMenuItem>
    );
}
