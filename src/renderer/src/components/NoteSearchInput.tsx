import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type NoteSearchInputProps = Omit<ComponentProps<'input'>, 'type'>

export const NoteSearchInput = ({ className, ...props }: NoteSearchInputProps) => {
  return (
    <input
      type="search"
      aria-label="Search notes"
      className={cn(
        'h-8 w-full rounded-md border border-zinc-400/40 bg-zinc-950/40 px-2.5 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-yellow-500/70 focus:ring-2 focus:ring-yellow-500/30',
        className
      )}
      {...props}
    />
  )
}
