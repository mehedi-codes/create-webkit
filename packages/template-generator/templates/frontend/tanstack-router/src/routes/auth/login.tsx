import { useAuth } from "@/hooks/use-auth";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Button } from "@/components/button";

const LoginPage = () => {
  const auth = useAuth();

  if (auth.status === "logged-in") {
    return <Navigate to="/" />;
  }

  return (
    <div className="flex h-screen items-center justify-center bg-white">
      <Button
        onClick={auth.login}
        pending={auth.status === "loading"}
        className="w-36 border-gray-200 text-black hover:bg-gray-200"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
        Login
      </Button>
    </div>
  );
};

export const Route = createFileRoute("/auth/login")({
  component: LoginPage,
});
