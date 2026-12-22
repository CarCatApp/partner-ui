import { createFileRoute, redirect } from "@tanstack/react-router";

/** `/partner/` is the cached shell. The list lives on /dashboard. */
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
