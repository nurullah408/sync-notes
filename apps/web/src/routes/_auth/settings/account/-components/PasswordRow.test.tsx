import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestPasswordReset } from "@/api/users.api";
import { ApiError } from "@/lib/ApiError";
import { PasswordRow } from "./PasswordRow";

vi.mock("@/api/users.api", () => ({
    requestPasswordReset: vi.fn(),
}));

beforeEach(() => {
    vi.mocked(requestPasswordReset).mockReset();
    vi.mocked(requestPasswordReset).mockResolvedValue({
        statusCode: 200,
        message: "sent",
        data: { message: "sent" },
    });
});

function renderRow() {
    const client = new QueryClient({
        defaultOptions: { mutations: { retry: false } },
    });
    return render(
        <QueryClientProvider client={client}>
            <PasswordRow email="me@example.com" />
        </QueryClientProvider>,
    );
}

const sendButton = () =>
    screen.getByRole("button", { name: "Reset Password" });

describe("PasswordRow", () => {
    it("should_request_a_reset_for_the_signed_in_email", async () => {
        renderRow();

        await userEvent.click(sendButton());

        expect(requestPasswordReset).toHaveBeenCalledWith("me@example.com");
    });

    it("should_confirm_that_the_link_was_sent", async () => {
        renderRow();

        await userEvent.click(sendButton());

        expect(await screen.findByRole("status")).toHaveTextContent(
            "me@example.com",
        );
    });

    it("should_ask_the_user_to_wait_when_rate_limited", async () => {
        vi.mocked(requestPasswordReset).mockRejectedValue(
            new ApiError(429, "Too Many Requests"),
        );
        renderRow();

        await userEvent.click(sendButton());

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Please wait a minute",
        );
    });

    it("should_show_the_error_message_when_the_request_fails", async () => {
        vi.mocked(requestPasswordReset).mockRejectedValue(
            new ApiError(500, "Mail is down"),
        );
        renderRow();

        await userEvent.click(sendButton());

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Mail is down",
        );
    });
});
