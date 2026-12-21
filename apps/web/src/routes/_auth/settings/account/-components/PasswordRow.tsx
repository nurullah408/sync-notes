import { requestPasswordReset } from "@/api/users.api";
import { SettingsRow } from "@/components/settings-row";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/ApiError";
import { useMutation } from "@tanstack/react-query";

const TOO_MANY_REQUESTS = 429;

function errorMessage(error: Error): string {
    if (error instanceof ApiError && error.statusCode === TOO_MANY_REQUESTS) {
        return "Please wait a minute before requesting another link.";
    }
    return error.message;
}

/** Sends a reset link to the signed-in user's own email. */
export function PasswordRow({ email }: { email: string }) {
    const { mutate, isPending, isSuccess, error } = useMutation({
        mutationFn: () => requestPasswordReset(email),
    });

    return (
        <SettingsRow
            id="password-reset"
            label="Password"
            description="We will email you a link to choose a new password"
            error={error ? errorMessage(error) : undefined}
        >
            {/* No id here: the row label would replace the button's own name. */}
            <Button
                type="button"
                variant="outline"
                className="w-fit"
                disabled={isPending}
                onClick={() => mutate()}
            >
                Send reset link
            </Button>
            {isSuccess && (
                <p role="status" className="text-sm text-muted-foreground">
                    A reset link was sent to {email}.
                </p>
            )}
        </SettingsRow>
    );
}
