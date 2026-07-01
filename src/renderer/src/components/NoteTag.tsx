import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type NoteTagProps = ComponentProps<'span'> & {
  tag: string
}

export const NoteTag = ({ tag, className, ...props }: NoteTagProps) => {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center rounded-sm border border-yellow-500/30 bg-yellow-500/10 px-1.5 py-0.5 text-xs text-yellow-200',
        className
      )}
      {...props}
    >
      {tag}
    </span>
  )
}
