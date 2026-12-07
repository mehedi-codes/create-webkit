import { Link } from "@tanstack/react-router";

export const NotFoundPage = () => {
  return (
    <div className="flex min-h-[calc(100vh-1rem)] items-center justify-center">
      <div className="w-full text-center text-black">
        <p className="text-6xl font-bold">404</p>
        <p className="mt-2 text-lg">Page not found</p>
        <p className="mt-3 mb-6 text-sm text-gray-500">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-200"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};
