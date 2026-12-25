import { createFileRoute, redirect } from "@tanstack/react-router";
import { Login } from "./-components/Login";
import { authQueryOptions } from "@/queries/auth.queries";
import { Loader } from "lucide-react";

export const Route = createFileRoute("/login/")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient
      .query(authQueryOptions)
      .catch((error: unknown) => {
        console.error("User not authenticated", error);
        return null;
      });

    if (result?.data?.id) {
      throw redirect({ to: "/notes" });
    }
  },
  pendingComponent: () => (
    <div className="flex h-screen flex-col items-center justify-center">
      <div className="">
        <Loader className="animate-spin" />
      </div>
    </div>
  ),
  component: Login,
});
