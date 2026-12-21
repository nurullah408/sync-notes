import { resetPassword } from "@/api/users.api";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SettingsRow } from "@/components/settings-row";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { resetPasswordSchema } from "../-schema/schema";

type ZFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({ token }: { token: string }) {
    const form = useForm<ZFormValues>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: { password: "", confirm: "" },
    });

    const { mutate, isPending, isSuccess, error } = useMutation({
        mutationFn: (values: ZFormValues) =>
            resetPassword(token, values.password),
    });

    if (isSuccess) {
        return (
            <div className="flex flex-col gap-3" role="status">
                <p>Your password has been reset.</p>
                <Link to="/login" className="underline underline-offset-4">
                    Log in
                </Link>
            </div>
        );
    }

    return (
        <form
            className="flex flex-col gap-5"
            onSubmit={form.handleSubmit((values) => mutate(values))}
        >
            <FieldGroup>
                <Controller
                    name="password"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <SettingsRow
                            id="password"
                            label="New password"
                            error={fieldState.error?.message}
                        >
                            <Input
                                {...field}
                                id="password"
                                type="password"
                                autoComplete="new-password"
                                aria-invalid={fieldState.invalid}
                            />
                        </SettingsRow>
                    )}
                />
                <Controller
                    name="confirm"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <SettingsRow
                            id="confirm"
                            label="Confirm password"
                            error={fieldState.error?.message}
                        >
                            <Input
                                {...field}
                                id="confirm"
                                type="password"
                                autoComplete="new-password"
                                aria-invalid={fieldState.invalid}
                            />
                        </SettingsRow>
                    )}
                />
            </FieldGroup>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error.message}
                </p>
            )}
            <Button type="submit" disabled={isPending}>
                Reset password
            </Button>
        </form>
    );
}
