import { Skeleton } from "@/components/ui/skeleton";

// Placeholders for the parts of a note that need its data. The page shell (pane,
// pinned header, reading column) is rendered by `Note` in both states, so the
// skeleton cannot drift from the real layout; only these pieces swap.

/** Same box as the title input: `my-2 px-8`, one `text-3xl` line (2.25rem). */
export function NoteTitleSkeleton() {
    return (
        <div aria-hidden className="my-2 px-8">
            <Skeleton className="h-9 w-1/2 rounded-md" />
        </div>
    );
}

const PROPERTY_ROWS = 2;
const PARAGRAPH_LINES = ["w-full", "w-11/12", "w-full", "w-4/5", "w-2/3"];

/** Property rows (as in `PropertyRow`), the divider, then editor lines. */
export function NoteBodySkeleton() {
    return (
        <div role="status" aria-label="Loading note" className="flex flex-col gap-2">
            <div aria-hidden className="flex flex-col gap-0.5 px-8">
                {Array.from({ length: PROPERTY_ROWS }, (_, index) => (
                    <div key={index} className="flex h-8 items-center gap-2">
                        <div className="w-44 shrink-0">
                            <Skeleton className="h-4 w-24 rounded-sm" />
                        </div>
                        <Skeleton className="h-4 w-48 rounded-sm" />
                    </div>
                ))}
            </div>
            <hr />
            <div aria-hidden className="flex flex-col gap-3 px-8 pt-1.5">
                {PARAGRAPH_LINES.map((width, index) => (
                    <Skeleton key={index} className={`h-4 rounded-sm ${width}`} />
                ))}
            </div>
        </div>
    );
}
