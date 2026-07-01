import { Card } from '@/components/ui'
import { cn, formatDateFromMs } from '@renderer/utils'
import { NoteSearchResult } from '@shared/models'
import { ComponentProps } from 'react'
import { NoteTag } from './NoteTag'

export type NotePreviewProps = NoteSearchResult & {
  isActive?: boolean
} & ComponentProps<'button'>

export const NotePreview = ({
  title,
  excerpt,
  lastEditTime,
  tags,
  isActive = false,
  className,
  ...props
}: NotePreviewProps) => {
  const date = formatDateFromMs(lastEditTime)

  return (
    <Card
      as="button"
      type="button"
      aria-pressed={isActive}
      className={cn(
        'block w-full cursor-pointer px-2.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80',
        {
          'bg-zinc-400/75': isActive,
          'hover:bg-zinc-500/75': !isActive
        },
        className
      )}
      {...props}
    >
      <h3 className="mb-1 font-bold truncate">{title}</h3>
      <span className="inline-block w-full mb-2 text-xs font-light text-left">{date}</span>
      {tags.length ? (
        <span className="mb-2 flex flex-wrap gap-1">
          {tags.map((tag) => (
            <NoteTag key={tag} tag={tag} />
          ))}
        </span>
      ) : null}
      {excerpt ? <p className="line-clamp-2 text-xs text-zinc-300">{excerpt}</p> : null}
    </Card>
  )
}
