const skeleton = "animate-pulse bg-gray-200";

export const LayoutShimmer = () => {
  return (
    <div className="h-screen overflow-hidden bg-gray-200 p-2">
      <div className="flex h-full w-full gap-1 overflow-hidden">
        <aside className="flex w-60 shrink-0 flex-col bg-gray-200 pr-2">
          {/* header row */}
          <div className={`${skeleton} mb-2 h-10 rounded-xl bg-white text-black`} />
          {/* nav area: flex-1, one dashboard link row */}
          <nav className="flex-1">
            <div className={`${skeleton} h-10 rounded-xl bg-black text-white`} />
          </nav>
          {/* logout button row */}
          <div className={`${skeleton} h-10 rounded-xl border border-black`} />
        </aside>
        <main className="flex-1 overflow-y-auto rounded-xl bg-white" />
      </div>
    </div>
  );
};
