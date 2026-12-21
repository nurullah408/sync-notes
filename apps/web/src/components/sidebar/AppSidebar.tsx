import {
    Sidebar,
    SidebarHeader,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { NotesSidebarContent } from "./NoteSidebarContent";
import { useLocation } from "@tanstack/react-router";
import { SettingsSidebarContent } from "./SettingsSidebarContent";

export function AppSidebar() {
    const location = useLocation();

    const isSettings = location.pathname.includes("settings");

    return (
        <Sidebar>
            <SidebarHeader className="flex-row items-center justify-between font-bold text-primary px-2">
                <SidebarTrigger className="rounded-xl" />
            </SidebarHeader>
            {isSettings ? <SettingsSidebarContent /> : <NotesSidebarContent />}
        </Sidebar>
    );
}
