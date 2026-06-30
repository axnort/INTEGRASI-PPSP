function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded-3xl bg-[#eef2f7] ${className}`.trim()} />
}

function PenilaianInputPageSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <SkeletonBlock className="h-11 w-72" />
        <SkeletonBlock className="h-12 w-64" />
      </div>

      <div className="flex min-h-0 flex-1 rounded-[28px] border border-[#e3e5ea] bg-white p-6 shadow-[0_18px_45px_rgba(31,41,55,0.04)]">
        <div className="mr-6 w-[280px] border-r border-[#e9edf3] pr-6">
          <SkeletonBlock className="mb-4 h-9 w-40" />
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        </div>

        <div className="flex-1">
          <SkeletonBlock className="mb-4 h-10 w-56" />
          <SkeletonBlock className="mb-3 h-16 w-full" />
          <SkeletonBlock className="h-[360px] w-full" />
        </div>
      </div>
    </div>
  )
}

export default PenilaianInputPageSkeleton
