import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type EmptyStateProps = ComponentProps<'div'>

export const EmptyState = ({ className, children, ...props }: EmptyStateProps) => {
  return (
    <div className={cn('px-3 py-4 text-center text-sm text-zinc-400', className)} {...props}>
      {children}
    </div>
  )
}
