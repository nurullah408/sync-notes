import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    PROPERTY_LIMITS,
    propertyValueError,
    setPropertyValue,
    type NoteProperty,
    type PropertyValue,
} from "@sync-notes/shared";
import { useId, useState } from "react";
import type {
    EditProperties,
    PropertySaveMode,
} from "../../-hooks/useNoteProperties";
import { SelectPropertyEditor } from "./SelectPropertyEditor";

type PropertyValueEditorProps = {
    property: NoteProperty;
    createdAt: string;
    edit: EditProperties;
};

const INPUT_CLASS =
    "h-8 px-1 border-b-transparent hover:border-b-input text-foreground";

/**
 * Remount this (key on id + type) when the type changes: the inputs are
 * uncontrolled or hold a local draft, which must reset with the value.
 */
export function PropertyValueEditor({
    property,
    createdAt,
    edit,
}: PropertyValueEditorProps) {
    const label = property.name || "Property value";
    const commit = (value: PropertyValue, mode: PropertySaveMode) =>
        edit((ps) => setPropertyValue(ps, property.id, value), mode);

    switch (property.type) {
        case "text":
            return (
                <Input
                    defaultValue={
                        typeof property.value === "string" ? property.value : ""
                    }
                    onChange={(e) => commit(e.currentTarget.value, "debounced")}
                    maxLength={PROPERTY_LIMITS.textValueLength}
                    placeholder="Empty"
                    aria-label={label}
                    className={INPUT_CLASS}
                />
            );
        case "number":
            return (
                <Input
                    type="number"
                    inputMode="decimal"
                    defaultValue={
                        typeof property.value === "number"
                            ? String(property.value)
                            : ""
                    }
                    onChange={(e) => {
                        const { value, valueAsNumber } = e.currentTarget;
                        if (value === "") {
                            commit(null, "debounced");
                        } else if (Number.isFinite(valueAsNumber)) {
                            commit(valueAsNumber, "debounced");
                        }
                        // Otherwise a partial entry ("-", "1e"): keep typing, save nothing.
                    }}
                    placeholder="Empty"
                    aria-label={label}
                    className={INPUT_CLASS}
                />
            );
        case "url":
        case "email":
            return (
                <ValidatedTextInput
                    type={property.type}
                    initialValue={
                        typeof property.value === "string" ? property.value : ""
                    }
                    label={label}
                    onValid={(value) => commit(value, "debounced")}
                />
            );
        case "checkbox":
            return (
                <div className="flex h-8 items-center px-1">
                    <Checkbox
                        checked={property.value === true}
                        onCheckedChange={(checked) =>
                            commit(checked === true, "immediate")
                        }
                        aria-label={label}
                    />
                </div>
            );
        case "select":
        case "multiSelect":
            return <SelectPropertyEditor property={property} edit={edit} />;
        case "createdTime":
            return (
                <time
                    dateTime={createdAt}
                    className="flex h-8 items-center px-1 text-sm text-foreground"
                >
                    {new Date(createdAt).toLocaleString()}
                </time>
            );
    }
}

const ERROR_MESSAGES = {
    url: "Enter a full URL, starting with https:// or http://.",
    email: "Enter an email address in the format you@example.com.",
} as const;

type ValidatedTextInputProps = {
    type: "url" | "email";
    initialValue: string;
    label: string;
    onValid: (value: string) => void;
};

/**
 * Saves only valid values, so a half-typed URL never reaches the API (it would
 * reject the whole properties array). The error shows after the first blur and
 * clears as soon as the value is valid again.
 */
function ValidatedTextInput({
    type,
    initialValue,
    label,
    onValid,
}: ValidatedTextInputProps) {
    const [draft, setDraft] = useState(initialValue);
    const [touched, setTouched] = useState(false);
    const errorId = useId();
    const showError =
        touched && propertyValueError({ type, value: draft }) !== null;

    return (
        <div className="flex flex-col">
            <Input
                type={type}
                value={draft}
                onChange={(e) => {
                    const value = e.currentTarget.value;
                    setDraft(value);
                    if (propertyValueError({ type, value }) === null) {
                        onValid(value);
                    }
                }}
                onBlur={() => setTouched(true)}
                maxLength={PROPERTY_LIMITS.textValueLength}
                autoComplete="off"
                placeholder="Empty"
                aria-label={label}
                aria-invalid={showError}
                aria-describedby={showError ? errorId : undefined}
                className={INPUT_CLASS}
            />
            {showError && (
                <p id={errorId} className="px-1 text-xs text-destructive">
                    {ERROR_MESSAGES[type]}
                </p>
            )}
        </div>
    );
}
