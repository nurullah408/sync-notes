import { getSidebar } from "@/api/sidebar.api";
import { QUERY_KEYS } from "@/lib/query-keys";
import { buildBreadCrumb } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { Link, useMatches, useParams } from "@tanstack/react-router";
import { FileText, Folder, Home, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "./ui/skeleton";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";

/** Home › Settings › <current page> on settings routes, the note's folder path everywhere else. */
export function NoteBreadcrumbs({ noteId }: { noteId?: string }) {
    const page = useMatches()
        .map((m) => m.staticData.settingsPage)
        .find((p) => p !== undefined);

    if (page) return <SettingsBreadcrumbs page={page} />;
    return <NotePathBreadcrumbs {...(noteId ? { noteId } : {})} />;
}

function SettingsBreadcrumbs({
    page,
}: {
    page: { label: string; icon: LucideIcon };
}) {
    const PageIcon = page.icon;
    return (
        <Breadcrumb>
            <BreadcrumbList>
                <BreadcrumbItem>
                    <Link
                        to="/notes"
                        aria-label="Notes"
                        className="rounded-md hover:bg-accent"
                    >
                        <Home className="size-4" />
                    </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                    <Link
                        to="/settings/general"
                        className="flex items-center gap-1 rounded-sm p-0.5 hover:bg-accent"
                    >
                        <Settings className="size-4" /> Settings
                    </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                    <PageIcon className="size-4" />
                    <BreadcrumbPage>{page.label}</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );
}

function NotePathBreadcrumbs({ noteId }: { noteId?: string }) {
    const params = useParams({ strict: false });

    const hasParams = Object.keys(params).length > 0;

    const { data, isLoading } = useQuery({
        queryKey: QUERY_KEYS.sidebar,
        queryFn: getSidebar,
        staleTime: 1000 * 60 * 5,
    });

    const breadcrumbs = useMemo(() => {
        if (isLoading || !data) return [];
        const { notes, folders } = data.data;
        return buildBreadCrumb({ folders, notes, noteId });
    }, [data, isLoading, noteId]);

    if (isLoading || !data) {
        return (
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <Link
                            to="/notes"
                            className="rounded-md hover:bg-accent"
                        >
                            <Home className="size-4" />
                        </Link>
                    </BreadcrumbItem>
                    {hasParams ? <BreadcrumbSeparator /> : null}
                    <BreadcrumbItem>
                        <Skeleton />
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <Skeleton />
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
        );
    }
    return (
        <Breadcrumb>
            <BreadcrumbList>
                <BreadcrumbItem>
                    <Link to="/notes" className="rounded-md hover:bg-accent">
                        <Home className="size-4" />
                    </Link>
                </BreadcrumbItem>
                {hasParams ? <BreadcrumbSeparator /> : null}
                {breadcrumbs.map((crumb) => {
                    if (crumb.type === "folder") {
                        return (
                            <>
                                <BreadcrumbItem>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger className="hover:bg-accent rounded-sm p-0.5 flex items-center gap-1">
                                            <Folder className="size-4" />{" "}
                                            {crumb.name}
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent className="rounded-md">
                                            {data?.data.notes
                                                .filter(
                                                    (n) =>
                                                        n.folderId === crumb.id,
                                                )
                                                .map((note) => (
                                                    <DropdownMenuItem className="">
                                                        <Link
                                                            to="/notes/$noteId"
                                                            params={{
                                                                noteId: note.id,
                                                            }}
                                                            className="flex items-center gap-1"
                                                        >
                                                            <FileText className="size-4" />{" "}
                                                            {note.title}
                                                        </Link>
                                                    </DropdownMenuItem>
                                                ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator />
                            </>
                        );
                    }
                    return (
                        <BreadcrumbItem>
                            <FileText className="size-4" /> {crumb.name}
                        </BreadcrumbItem>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}
