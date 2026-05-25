import clsx from 'clsx'

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export default function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={clsx(
        'animate-pulse bg-surface-container-high dark:bg-surface-container-highest rounded-lg',
        className
      )}
      {...props}
    />
  )
}
