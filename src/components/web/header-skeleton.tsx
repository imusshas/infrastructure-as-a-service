import { Skeleton } from '@/components/ui/skeleton'

export const HeaderSkeleton = () => {
  return (
    <header className="flex w-full items-center justify-between px-6 py-4">
      {/* Logo Skeleton */}
      <Skeleton className="h-8 w-16" />

      <div className="flex items-center gap-4">
        {/* Theme Toggle Skeleton - Overriding to rounded-full */}
        <Skeleton className="h-10 w-10 rounded-full" />

        {/* Logout Button Skeleton - Overriding to rounded-full */}
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
    </header>
  )
}
