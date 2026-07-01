import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type EmptyStateProps = ComponentProps<'div'> & {
  title?: string
  description?: string
}

export const EmptyState = ({
  title,
  description,
  className,
  children,
  ...props
}: EmptyStateProps) => {
  return (
    <div className={cn('px-3 py-4 text-center text-sm text-zinc-400', className)} {...props}>
      {title ? <p className="font-medium text-zinc-200">{title}</p> : null}
      {description ? <p className="mt-1 leading-relaxed">{description}</p> : null}
      {children ? <div className={cn({ 'mt-2': title || description })}>{children}</div> : null}
    </div>
  )
}
