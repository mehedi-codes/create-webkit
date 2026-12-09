import { AppSidebar } from "@/components/app-sidebar";
import { LayoutShimmer } from "@/components/layout-shimmer";
import { NotFoundPage } from "@/components/not-found";
import { useAuth } from "@/hooks/use-auth";
import { createRootRoute, Outlet, useLocation } from "@tanstack/react-router";

const RootComponent = () => {
  const { status } = useAuth();
  const { pathname } = useLocation();

  if (status === "restoring") {
    return <LayoutShimmer />;
  }

  if (pathname === "/auth/login") {
    return <Outlet />;
  }

  return (
    <div className="h-screen overflow-hidden bg-gray-200 p-2">
      <div className="flex h-full w-full gap-1 overflow-hidden">
        <AppSidebar />
        <main className="flex-1 overflow-y-auto rounded-xl bg-white">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundPage,
});
