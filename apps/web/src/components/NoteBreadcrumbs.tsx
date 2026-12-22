import { getSidebar } from "@/api/sidebar.api";
import { QUERY_KEYS } from "@/lib/query-keys";
import { buildBreadCrumb } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { Link } from "@tanstack/react-router";
import { FileText, Folder, Home } from "lucide-react";
import { Skeleton } from "./ui/skeleton";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export function NoteBreadcrumbs({ noteId }: { noteId?: string }) {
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
                    <BreadcrumbSeparator />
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
                <BreadcrumbSeparator />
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
