import { SettingsLayout } from "@/components/settings-layout";
import { SettingsPageHeader } from "@/components/settings-row";
import { CreditCard } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/settings/billing/")({
    staticData: { settingsPage: { label: "Billing", icon: CreditCard } },
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <SettingsLayout>
            <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <SettingsPageHeader
                    title="Billing"
                    description="Billing is not available yet"
                />
            </section>
        </SettingsLayout>
    );
}
