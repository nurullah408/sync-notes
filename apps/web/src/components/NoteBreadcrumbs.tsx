import { sidebarQueryOptions } from "@/queries/sidebar.queries";
import { buildBreadCrumb } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useMemo } from "react";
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

// Phones keep the path on one line and cut long names short.
const PATH = "max-md:order-last max-md:w-full max-md:min-w-0 max-md:px-2";
const LIST = "max-md:min-h-7 max-md:flex-nowrap max-md:text-base";
const CRUMB = "max-md:min-w-0";
const NAME = "max-md:truncate";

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
        <Breadcrumb className={PATH}>
            <BreadcrumbList className={LIST}>
                <BreadcrumbItem>
                    <Link
                        to="/notes"
                        aria-label="Notes"
                        className="rounded-md hover:bg-accent"
                    >
                        <Home className="size-4 shrink-0" />
                    </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="max-md:shrink-0" />
                <BreadcrumbItem>
                    <Link
                        to="/settings/general"
                        className="flex items-center gap-1 rounded-sm p-0.5 hover:bg-accent"
                    >
                        <Settings className="size-4 shrink-0" /> Settings
                    </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="max-md:shrink-0" />
                <BreadcrumbItem className={CRUMB}>
                    <PageIcon className="size-4 shrink-0" />
                    <BreadcrumbPage className={NAME}>
                        {page.label}
                    </BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );
}

function NotePathBreadcrumbs({ noteId }: { noteId?: string }) {
    const params = useParams({ strict: false });

    const hasParams = Object.keys(params).length > 0;

    const { data, isLoading } = useQuery(sidebarQueryOptions);

    const breadcrumbs = useMemo(() => {
        if (isLoading || !data) return [];
        const { notes, folders } = data.data;
        return buildBreadCrumb({ folders, notes, noteId });
    }, [data, isLoading, noteId]);

    if (isLoading || !data) {
        return (
            <Breadcrumb className={PATH}>
                <BreadcrumbList className={LIST}>
                    <BreadcrumbItem>
                        <Link
                            to="/notes"
                            className="rounded-md hover:bg-accent"
                        >
                            <Home className="size-4 shrink-0" />
                        </Link>
                    </BreadcrumbItem>
                    {hasParams ? <BreadcrumbSeparator className="max-md:shrink-0" /> : null}
                    <BreadcrumbItem>
                        <Skeleton />
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="max-md:shrink-0" />
                    <BreadcrumbItem>
                        <Skeleton />
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
        );
    }
    return (
        <Breadcrumb className={PATH}>
            <BreadcrumbList className={LIST}>
                <BreadcrumbItem>
                    <Link to="/notes" className="rounded-md hover:bg-accent">
                        <Home className="size-4 shrink-0" />
                    </Link>
                </BreadcrumbItem>
                {hasParams ? <BreadcrumbSeparator className="max-md:shrink-0" /> : null}
                {breadcrumbs.map((crumb) => {
                    if (crumb.type === "folder") {
                        return (
                            <Fragment key={`folder-${crumb.id}`}>
                                <BreadcrumbItem className={CRUMB}>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger className="hover:bg-accent rounded-sm p-0.5 flex items-center gap-1 max-md:min-w-0">
                                            <Folder className="size-4 shrink-0" />
                                            <span className={NAME}>
                                                {crumb.name}
                                            </span>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            collisionPadding={8}
                                            className="rounded-md max-md:w-max max-md:max-w-(--radix-dropdown-menu-content-available-width)"
                                        >
                                            {data?.data.notes
                                                .filter(
                                                    (n) =>
                                                        n.folderId === crumb.id,
                                                )
                                                .map((note) => (
                                                    <DropdownMenuItem
                                                        key={`note-${note.id}`}
                                                        asChild
                                                        className="max-md:text-base"
                                                    >
                                                        <Link
                                                            to="/notes/$noteId"
                                                            params={{
                                                                noteId: note.id,
                                                            }}
                                                            className="flex items-center gap-1"
                                                        >
                                                            <FileText className="size-4 shrink-0" />
                                                            <span className={NAME}>
                                                                {note.title}
                                                            </span>
                                                        </Link>
                                                    </DropdownMenuItem>
                                                ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator className="max-md:shrink-0" />
                            </Fragment>
                        );
                    }
                    return (
                        <BreadcrumbItem
                            key={`note-${crumb.id}`}
                            className={CRUMB}
                        >
                            <FileText className="size-4 shrink-0" />
                            <span className={NAME}>{crumb.name}</span>
                        </BreadcrumbItem>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}
