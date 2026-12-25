import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { DialogContent } from "../ui/dialog";

interface ModalContentProps {
    children: ReactNode;
    className?: string;
}

export function ModalContent({ children, className }: ModalContentProps) {
    return (
        <DialogContent
            // Top-aligned on phones so the on-screen keyboard doesn't cover the field.
            className={cn(
                "flex max-h-[min(36rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-2xl flex-col overflow-hidden rounded-[10px] max-sm:top-4 max-sm:translate-y-0 sm:max-w-2xl",
                className,
            )}
        >
            {children}
        </DialogContent>
    );
}
