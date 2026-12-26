import {
    Sidebar,
    SidebarHeader,
    SidebarTrigger,
    useSidebar,
} from "@/components/ui/sidebar";
import { NotesSidebarContent } from "./NoteSidebarContent";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { MOBILE_ICON_BUTTON } from "@/lib/mobile-ui";
import { cn } from "@/lib/utils";
import { SettingsSidebarContent } from "./SettingsSidebarContent";

export function AppSidebar() {
    const location = useLocation();

    const router = useRouter();
    const { setOpenMobile } = useSidebar();

    // Not keyed on the pathname: choosing the page already shown must close it too.
    useEffect(
        () =>
            router.subscribe("onBeforeNavigate", () => setOpenMobile(false)),
        [router, setOpenMobile],
    );

    const isSettings = location.pathname.includes("settings");

    return (
        <Sidebar>
            <SidebarHeader className="flex-row items-center justify-between font-bold text-primary px-2">
                <SidebarTrigger className={cn("rounded-xl", MOBILE_ICON_BUTTON)} />
            </SidebarHeader>
            {isSettings ? <SettingsSidebarContent /> : <NotesSidebarContent />}
        </Sidebar>
    );
}
