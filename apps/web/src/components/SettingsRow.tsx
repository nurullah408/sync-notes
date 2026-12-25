import type { ReactNode } from "react";
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
} from "@/components/ui/field";

type SettingsRowProps = {
    /** The control's `id`; the label points at it. */
    id: string;
    label: string;
    description?: string;
    error?: string | undefined;
    children: ReactNode;
};

/** One labelled setting: text on the left, the control on the right (stacked on narrow containers). */
export function SettingsRow({
    id,
    label,
    description,
    error,
    children,
}: SettingsRowProps) {
    return (
        <Field orientation="responsive" data-invalid={error ? true : undefined}>
            <FieldContent>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {description && <FieldDescription>{description}</FieldDescription>}
            </FieldContent>
            <div className="flex flex-col gap-1 @md/field-group:flex-2">
                {children}
                {error && <FieldError errors={[{ message: error }]} />}
            </div>
        </Field>
    );
}

/** Page heading block shared by every settings page. */
export function SettingsPageHeader({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <header className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
        </header>
    );
}
