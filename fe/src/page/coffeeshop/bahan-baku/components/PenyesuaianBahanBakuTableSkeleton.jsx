function SkeletonCell({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-[#eef2f7] ${className}`.trim()} />
}

function PenyesuaianBahanBakuTableSkeleton({ rows = 6 }) {
  const placeholderRows = Array.from({ length: rows }, (_, index) => `row-${index + 1}`)

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#e6edf7] bg-white">
      <div className="grid grid-cols-[90px,1.4fr,180px,220px,120px,140px,180px] gap-4 border-b border-[#e6edf7] bg-[#f6f9fd] px-5 py-4">
        <SkeletonCell className="h-5 w-10" />
        <SkeletonCell className="h-5 w-28" />
        <SkeletonCell className="h-5 w-24" />
        <SkeletonCell className="h-5 w-24" />
        <SkeletonCell className="h-5 w-16" />
        <SkeletonCell className="h-5 w-16" />
        <SkeletonCell className="h-5 w-20" />
      </div>

      <div className="divide-y divide-[#eef2f7]">
        {placeholderRows.map((rowId) => (
          <div
            key={rowId}
            className="grid grid-cols-[90px,1.4fr,180px,220px,120px,140px,180px] items-center gap-4 px-5 py-5"
          >
            <SkeletonCell className="h-5 w-8" />
            <SkeletonCell className="h-6 w-40" />
            <SkeletonCell className="h-5 w-20" />
            <SkeletonCell className="h-12 w-full max-w-[180px]" />
            <SkeletonCell className="h-5 w-14" />
            <SkeletonCell className="h-5 w-12" />
            <SkeletonCell className="h-8 w-28" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default PenyesuaianBahanBakuTableSkeleton
