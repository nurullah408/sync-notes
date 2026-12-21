import { buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ResetPasswordForm } from "./-components/ResetPasswordForm";
import { resetPasswordSearchSchema } from "./-schema/schema";

// Public on purpose: the link in the reset email opens here, possibly signed out.
export const Route = createFileRoute("/reset-password/")({
    validateSearch: resetPasswordSearchSchema,
    component: ResetPassword,
});

function ResetPassword() {
    const { token } = Route.useSearch();

    return (
        <div className="h-full w-full flex flex-col">
            <Card className="w-[80%] lg:w-[50%] mx-auto mt-[5%]">
                <CardHeader>
                    <CardTitle>Reset password</CardTitle>
                    <CardDescription>
                        Choose a new password for your account
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {token ? (
                        <ResetPasswordForm token={token} />
                    ) : (
                        <div className="flex flex-col gap-3 items-start">
                            <p role="alert">
                                This reset link is missing its token. Request a
                                new one.
                            </p>
                            <Link
                                to="/forgot-password"
                                className={buttonVariants()}
                            >
                                Request a new link
                            </Link>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
