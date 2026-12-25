import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetPassword } from "@/api/users.api";
import { ResetPasswordForm } from "./ResetPasswordForm";

vi.mock("@/api/users.api", () => ({
    resetPassword: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
    Link: ({ to, children }: { to: string; children: ReactNode }) => (
        <a href={to}>{children}</a>
    ),
}));

beforeEach(() => {
    vi.mocked(resetPassword).mockReset();
    vi.mocked(resetPassword).mockResolvedValue({
        statusCode: 200,
        message: "sent",
        data: { message: "Password reset successfully" },
    });
});

function renderForm() {
    const client = new QueryClient({
        defaultOptions: { mutations: { retry: false } },
    });
    return render(
        <QueryClientProvider client={client}>
            <ResetPasswordForm token="tok-123" />
        </QueryClientProvider>,
    );
}

async function fill(password: string, confirm: string) {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("New password"), password);
    await user.type(screen.getByLabelText("Confirm password"), confirm);
    await user.click(screen.getByRole("button", { name: "Reset password" }));
}

describe("ResetPasswordForm", () => {
    it("should_show_an_error_when_the_password_is_shorter_than_8_characters", async () => {
        renderForm();

        await fill("short", "short");

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "at least 8 characters",
        );
    });

    it("should_show_an_error_when_the_passwords_do_not_match", async () => {
        renderForm();

        await fill("password-one", "password-two");

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Passwords do not match",
        );
    });

    it("should_not_call_the_api_when_the_form_is_invalid", async () => {
        renderForm();

        await fill("short", "short");
        await screen.findByRole("alert");

        expect(resetPassword).not.toHaveBeenCalled();
    });

    it("should_send_the_token_and_password_when_valid", async () => {
        renderForm();

        await fill("correct-horse", "correct-horse");

        await waitFor(() =>
            expect(resetPassword).toHaveBeenCalledWith(
                "tok-123",
                "correct-horse",
            ),
        );
    });

    it("should_link_to_login_after_a_successful_reset", async () => {
        renderForm();

        await fill("correct-horse", "correct-horse");

        expect(
            await screen.findByRole("link", { name: "Log in" }),
        ).toHaveAttribute("href", "/login");
    });

    it("should_show_the_server_error_when_the_reset_fails", async () => {
        vi.mocked(resetPassword).mockRejectedValue(
            new Error("Invalid or expired token"),
        );
        renderForm();

        await fill("correct-horse", "correct-horse");

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Invalid or expired token",
        );
    });
});
