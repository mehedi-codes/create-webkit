import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/button";
import { Link, useLocation } from "@tanstack/react-router";
import { APP_NAME } from "@/config/app";

export const AppSidebar = () => {
  const auth = useAuth();
  const location = useLocation()
  return (
    <aside className="flex w-60 flex-col pr-2">
      <div className="flex h-10 items-center justify-center mb-2 rounded-xl bg-white">
        <span className="font-semibold tracking-tight text-black">{APP_NAME}</span>
      </div>
      <nav className="flex-1 gap-y-0.5" >
        <Link to="/" className={`h-10 border border-gray-300 text-center flex items-center justify-center rounded-xl text-black ${location.pathname === '/' ? 'bg-gray-300' : 'bg-transparent'}`}>
          <span className=" text-sm font-medium">Dashboard</span>
        </Link>
      </nav>
      <Button onClick={auth.logout} pending={auth.status === "loading"} className="w-full hover:bg-gray-300 border border-gray-300 text-black">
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
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Logout
      </Button>
    </aside>
  );
};
