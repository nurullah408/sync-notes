import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Pencil } from "lucide-react";

export function RenameMenuItem({ onClick }: { onClick: () => void }) {
    return (
        <DropdownMenuItem asChild>
            <Button
                variant={"outline"}
                className="w-full rounded-sm"
                onClick={onClick}
            >
                <Pencil className="size-4" />
                Rename
            </Button>
        </DropdownMenuItem>
    );
}
