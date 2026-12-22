import { SettingsLayout } from "@/components/settings-layout";
import { SettingsPageHeader, SettingsRow } from "@/components/settings-row";
import { Settings } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { ThemeSelect } from "./-components/ThemeSelect";

export const Route = createFileRoute("/_auth/settings/general/")({
    staticData: { settingsPage: { label: "General", icon: Settings } },
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <SettingsLayout>
            <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <SettingsPageHeader
                    title="General"
                    description="How SyncNotes looks on this device"
                />
                <SettingsRow
                    id="theme"
                    label="Theme"
                    description="Choose light, dark, or follow your system"
                >
                    <ThemeSelect />
                </SettingsRow>
            </section>
        </SettingsLayout>
    );
}
