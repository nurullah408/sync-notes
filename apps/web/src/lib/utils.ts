import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { HEIGHT } from "./constants";
import type { Point } from "@/types/Point";
import { toast } from "sonner";
import type { Folder } from "@/types/entities/Folder";
import type { NoteMeta } from "@/types/entities/Note";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function generatePoints(
    freq: number,
    amp: number,
    length: number,
    phase: number,
): Point[] {
    return Array.from({ length }, (_, i) => {
        return {
            x: 150 + Math.sin(i * freq + phase) * amp,
            y: (i / length) * HEIGHT,
        };
    });
}

export function showRetryCountdownToast(
    initialSeconds = 30,
    errorMessage = "Something went wrong.",
) {
    const toastId = "retry-toast-id";
    let remaining = initialSeconds;

    const show = () => {
        toast.error(errorMessage, {
            id: toastId,
            description: `Retrying in ${remaining}s`,
            // Each tick replaces the previous toast, so let it expire just
            // after the next tick instead of for the whole remaining time.
            duration: 1000,
        });
    };

    show();

    const interval = setInterval(() => {
        remaining -= 1;

        if (remaining <= 0) {
            clearInterval(interval);
            toast.dismiss(toastId);
            return;
        }

        show();
    }, 1000);

    return () => {
        clearInterval(interval);
        toast.dismiss(toastId);
    };
}

export function buildBreadCrumb({
    folders,
    notes,
    noteId,
}: {
    folders: Folder[];
    notes: NoteMeta[];
    noteId?: string | undefined;
}) {
    const result: { type: "folder" | "note"; id: string; name: string }[] = [];
    if (noteId) {
        const foundNote = notes.find((n) => n.id === noteId);
        if (foundNote) {
            const parentFolder = folders.find(
                (f) => f.id === foundNote.folderId,
            );
            if (parentFolder) {
                result.push({
                    type: "folder",
                    id: parentFolder.id,
                    name: parentFolder.name,
                });
            }
            result.push({
                type: "note",
                id: foundNote.id,
                name: foundNote.title,
            });
        }
    }
    return result;
}
