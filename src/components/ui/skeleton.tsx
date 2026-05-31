import React from 'react'

// The generic, reusable shimmer block
export const Skeleton = ({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={`bg-surface-inset/70 animate-pulse rounded-md ${className}`}
      {...props}
    />
  )
}
