import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";

const DashboardPage = () => {
  const auth = useAuth();

  if (auth.status === "logged-out") {
    return <Navigate to="/auth/login" />;
  }

  return <div />;
};

export const Route = createFileRoute("/")({
  component: DashboardPage,
});
