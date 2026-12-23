export function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F9F6] dark:bg-[#0A1410] flex">
      {/* Sidebar skeleton */}
      <aside className="hidden lg:flex w-[256px] shrink-0 flex-col border-r border-[#E2E8E0] dark:border-[#1E3126] bg-white dark:bg-[#0E1A14] p-5 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E6ECE7] dark:bg-[#192A21] animate-pulse" />
          <div className="h-5 w-24 rounded-md bg-[#E6ECE7] dark:bg-[#192A21] animate-pulse" />
        </div>
        <div className="space-y-2.5 flex-1">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="h-10 rounded-xl bg-[#EEF3EE] dark:bg-[#15241C] animate-pulse"
            />
          ))}
        </div>
        <div className="h-16 rounded-xl bg-[#EEF3EE] dark:bg-[#15241C] animate-pulse" />
      </aside>

      {/* Main skeleton */}
      <div className="flex-1 min-w-0">
        <div className="h-16 border-b border-[#E2E8E0] dark:border-[#1E3126] bg-white dark:bg-[#0E1A14] px-6 flex items-center justify-between">
          <div className="h-5 w-36 rounded-md bg-[#E6ECE7] dark:bg-[#192A21] animate-pulse" />
          <div className="h-9 w-32 rounded-xl bg-[#E6ECE7] dark:bg-[#192A21] animate-pulse" />
        </div>
        <div className="max-w-[1320px] mx-auto p-6 lg:p-8 space-y-6">
          <div className="h-36 rounded-2xl bg-[#E6ECE7] dark:bg-[#15241C] animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#1E3126] animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-80 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#1E3126] animate-pulse" />
            <div className="h-80 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#1E3126] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CoachSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading Smart Carbon Reduction Coach">
      <div className="h-44 rounded-3xl bg-[#E6ECE7] dark:bg-[#15241C] animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] animate-pulse"
          />
        ))}
      </div>
      <div className="h-48 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] animate-pulse" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-36 rounded-2xl bg-white dark:bg-[#111E17] border border-[#E2E8E0] dark:border-[#23372B] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
