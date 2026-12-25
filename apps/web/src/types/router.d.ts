import type { LucideIcon } from "lucide-react";

declare module "@tanstack/react-router" {
    interface StaticDataRouteOption {
        /** Set on a settings page route to list it in the settings breadcrumbs. */
        settingsPage?: { label: string; icon: LucideIcon };
    }
}
