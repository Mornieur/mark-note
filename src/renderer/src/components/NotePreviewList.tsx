import { EmptyState, NotePreview } from '@/components'
import { useNotesList } from '@/hooks/useNotesList'
import { isEmpty } from 'lodash'
import { ComponentProps } from 'react'

export type NotePreviewListProps = ComponentProps<'ul'> & {
  onSelect?: () => void
}

export const NotePreviewList = ({ onSelect, className, ...props }: NotePreviewListProps) => {
  const { notes, selectedNoteTitle, handleNoteSelect } = useNotesList({ onSelect })

  if (!notes) return null

  if (isEmpty(notes)) {
    return (
      <ul className={className} {...props}>
        <li>
          <EmptyState>No Notes Yet!</EmptyState>
        </li>
      </ul>
    )
  }

  return (
    <ul className={className} {...props}>
      {notes.map((note) => (
        <NotePreview
          key={note.title + note.lastEditTime}
          isActive={selectedNoteTitle === note.title}
          onClick={handleNoteSelect(note.title)}
          {...note}
        />
      ))}
    </ul>
  )
}
