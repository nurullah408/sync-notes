import { SettingsLayout } from "@/components/SettingsLayout";
import { PasswordRow } from "./-components/PasswordRow";
import { FieldGroup } from "@/components/ui/field";
import { SettingsPageHeader, SettingsRow } from "@/components/SettingsRow";
import { User } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import { accountSchema } from "./-schema/schema";
import type z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { authQueryOptions } from "@/queries/auth.queries";

type ZFormValues = z.infer<typeof accountSchema>;

export const Route = createFileRoute("/_auth/settings/account/")({
    staticData: { settingsPage: { label: "Account", icon: User } },
    component: RouteComponent,
});

function RouteComponent() {
    const data = useQuery(authQueryOptions);

    const user = data?.data?.data;

    const accountForm = useForm<ZFormValues>({
        resolver: zodResolver(accountSchema),
        defaultValues: {
            name: user?.name ?? "",
            email: user?.email ?? "",
        },
    });

    return (
        <SettingsLayout>
            <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <SettingsPageHeader
                    title="Your Account"
                    description="Your account details"
                />
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                    }}
                >
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={accountForm.control}
                            render={({ field, fieldState }) => (
                                <SettingsRow
                                    id="name"
                                    label="Name"
                                    description="The name of your account"
                                    error={fieldState.error?.message}
                                >
                                    <Input
                                        {...field}
                                        id="name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Set Your Name"
                                        autoComplete="off"
                                    />
                                </SettingsRow>
                            )}
                        />
                        <Controller
                            name="email"
                            control={accountForm.control}
                            render={({ field, fieldState }) => (
                                <SettingsRow
                                    id="email"
                                    label="Email"
                                    description="Your current email address"
                                    error={fieldState.error?.message}
                                >
                                    <Input
                                        {...field}
                                        id="email"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Your Email"
                                        autoComplete="off"
                                    />
                                </SettingsRow>
                            )}
                        />
                    </FieldGroup>
                </form>
                {user?.email && <PasswordRow email={user.email} />}
            </section>
        </SettingsLayout>
    );
}
