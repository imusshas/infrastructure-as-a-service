import { Skeleton } from '@/components/ui/skeleton'

export const DashboardSkeleton = () => {
  return (
    <div className="glass-prominent relative mx-auto w-full max-w-xl rounded-2xl border-0 p-6 shadow-2xl">
      {/* Header Mock */}
      <div className="pb-6">
        <Skeleton className="h-7 w-1/3" />
      </div>

      <div className="space-y-8">
        {/* Dropdown Mock */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-10 w-full rounded-full" />
        </div>

        {/* RAM Cart Mock */}
        <div>
          <div className="mb-5 flex items-center justify-between">
            <Skeleton className="h-4 w-16" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-2 w-full rounded-lg" />
        </div>

        {/* CPU Cart Mock */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>

        {/* Disk Cart Mock */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>

        {/* Buttons Mock */}
        <div className="mb-6 flex gap-3">
          <Skeleton className="h-12 flex-1 rounded-full" />
          <Skeleton className="h-12 flex-1 rounded-full" />
          <Skeleton className="h-12 flex-1 rounded-full" />
        </div>

        {/* Cache Manager Button Mock */}
        <Skeleton className="mb-4 h-10 w-full rounded-full" />

        {/* Progress Bar & Status Text Mock */}
        <Skeleton className="mb-2 h-2.5 w-full rounded-full" />
        <Skeleton className="mx-auto h-3 w-1/3" />
      </div>
    </div>
  )
}
