import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label'> & {
  'aria-label': string
}

export const IconButton = ({ className, type = 'button', ...props }: IconButtonProps) => {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-7 w-8 items-center justify-center rounded-md border border-zinc-400/50 text-zinc-300 transition-colors duration-100 hover:bg-zinc-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}
