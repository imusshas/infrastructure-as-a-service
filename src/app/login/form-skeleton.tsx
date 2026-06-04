import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export const LoginFormSkeleton = () => {
  return (
    <Card className="glass-prominent mx-auto mt-20 w-full max-w-sm rounded-2xl p-8 shadow-xl">
      {/* Title */}
      <Skeleton className="mx-auto mb-6 h-8 w-3/4" />

      <div className="flex flex-col gap-4">
        {/* Username Field */}
        <div>
          <Skeleton className="mb-1.5 h-4 w-16" />
          {/* Input shape="capsule" -> rounded-full */}
          <Skeleton className="h-10 w-full rounded-full" />
        </div>

        {/* Password Field */}
        <div>
          <Skeleton className="mb-1.5 h-4 w-16" />
          <Skeleton className="h-10 w-full rounded-full" />
        </div>

        {/* Submit Button */}
        <Skeleton className="mt-4 h-10 w-full rounded-full" />
      </div>

      {/* Footer Text */}
      <Skeleton className="mx-auto mt-6 h-4 w-2/3" />
    </Card>
  )
}
