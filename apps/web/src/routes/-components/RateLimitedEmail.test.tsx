import { resendOtp } from "@/api/auth.api";
import { requestPasswordReset } from "@/api/users.api";
import { ApiError } from "@/lib/ApiError";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    Outlet,
    RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Route as forgotPassword } from "../forgot-password";
import { Route as verifyEmail } from "../verify-email";

vi.mock("@/api/auth.api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/api/auth.api")>()),
    resendOtp: vi.fn(),
}));
vi.mock("@/api/users.api", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/api/users.api")>()),
    requestPasswordReset: vi.fn(),
}));

const tooManyRequests = new ApiError(429, "ThrottlerException");

beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: false,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
    vi.mocked(resendOtp).mockRejectedValue(tooManyRequests);
    vi.mocked(requestPasswordReset).mockRejectedValue(tooManyRequests);
});

/** Only these two pages: loading the whole route tree slows the suite. */
function renderAt(url: string) {
    const root = createRootRoute({
        component: () => (
            <>
                <Outlet />
                <Toaster />
            </>
        ),
    });
    const pages = [
        ["/forgot-password", forgotPassword],
        ["/verify-email", verifyEmail],
    ] as const;
    const router = createRouter({
        routeTree: root.addChildren(
            pages.map(([path, page]) =>
                createRoute({
                    getParentRoute: () => root,
                    path,
                    component: page.options.component ?? (() => null),
                }),
            ),
        ),
        history: createMemoryHistory({ initialEntries: [url] }),
    });
    render(
        <QueryClientProvider client={new QueryClient()}>
            <RouterProvider router={router} />
        </QueryClientProvider>,
    );
    return userEvent.setup();
}

describe("rate-limited email requests", () => {
    it("should_ask_to_wait_when_a_reset_link_is_rate_limited", async () => {
        const user = renderAt("/forgot-password");

        await user.type(await screen.findByLabelText("Email"), "a@b.co");
        await user.click(screen.getByRole("button", { name: "Submit" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Please wait a minute",
        );
    });

    it("should_ask_to_wait_when_resending_the_code_is_rate_limited", async () => {
        const user = renderAt("/verify-email?email=a%40b.co");

        await user.click(
            await screen.findByRole("button", { name: "Resend OTP" }),
        );

        expect(
            await screen.findByText(/Please wait a minute/),
        ).toBeInTheDocument();
    });
});
