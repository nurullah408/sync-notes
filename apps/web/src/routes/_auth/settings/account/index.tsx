import Layout from "@/components/layout";
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field";
import { createFileRoute } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import { accountSchema } from "./-schema/schema";
import type z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { authQueryOptions } from "@/lib/auth-query";

type ZFormValues = z.infer<typeof accountSchema>;

export const Route = createFileRoute("/_auth/settings/account/")({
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

    const onSubmit = (values: ZFormValues) => {};

    return (
        <Layout>
            <section className="p-1">
                <h2 className="text-xl font-semibold text-secondary-foreground">
                    Your Account
                </h2>
                <p>Your Account Details</p>
                <article className="p-0.5 sm:max-w-full md:max-w-2/3 lg:max-w-4/5 mx-auto rounded-md">
                    <form
                        className="grid gap-4"
                        onSubmit={accountForm.handleSubmit(onSubmit)}
                    >
                        <FieldGroup>
                            <Controller
                                name="name"
                                control={accountForm.control}
                                render={({ field, fieldState }) => (
                                    <Field
                                        className=""
                                        data-invalid={fieldState.invalid}
                                    >
                                        <div className="sm:grid lg:flex items-center justify-between">
                                            <div className="flex-1">
                                                <FieldLabel htmlFor="name">
                                                    Name
                                                </FieldLabel>
                                                <FieldDescription>
                                                    The name of your account
                                                </FieldDescription>
                                            </div>
                                            <div className="flex-2">
                                                <Input
                                                    {...field}
                                                    id="name"
                                                    aria-invalid={
                                                        fieldState.invalid
                                                    }
                                                    placeholder="Set Your Name"
                                                    autoComplete="off"
                                                    className="border-b-0"
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        errors={[
                                                            fieldState.error,
                                                        ]}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </Field>
                                )}
                            />
                        </FieldGroup>

                        <FieldGroup>
                            <Controller
                                name="email"
                                control={accountForm.control}
                                render={({ field, fieldState }) => (
                                    <Field
                                        className=""
                                        data-invalid={fieldState.invalid}
                                    >
                                        <div className="sm:grid lg:flex items-center justify-between">
                                            <div className="flex-1">
                                                <FieldLabel htmlFor="email">
                                                    Email
                                                </FieldLabel>
                                                <FieldDescription>
                                                    Your current email address
                                                </FieldDescription>
                                            </div>
                                            <div className="flex-2">
                                                <Input
                                                    {...field}
                                                    id="email"
                                                    aria-invalid={
                                                        fieldState.invalid
                                                    }
                                                    placeholder="Your Email"
                                                    autoComplete="off"
                                                    className="border-b-0"
                                                />
                                                {fieldState.invalid && (
                                                    <FieldError
                                                        errors={[
                                                            fieldState.error,
                                                        ]}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </Field>
                                )}
                            />
                        </FieldGroup>
                    </form>
                </article>
            </section>
        </Layout>
    );
}
