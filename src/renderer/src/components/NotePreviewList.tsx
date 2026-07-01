import { EmptyState, NotePreview } from '@/components'
import { useNotesList } from '@/hooks/useNotesList'
import { isEmpty } from 'lodash'
import { ComponentProps } from 'react'

export type NotePreviewListProps = ComponentProps<'ul'> & {
  onSelect?: () => void
  searchQuery?: string
}

export const NotePreviewList = ({
  onSelect,
  searchQuery,
  className,
  ...props
}: NotePreviewListProps) => {
  const { notes, isSearchActive, isSearching, selectedNoteTitle, handleNoteSelect } = useNotesList({
    onSelect,
    searchQuery
  })

  if (!notes) return null

  if (isSearching) {
    return (
      <ul className={className} {...props}>
        <li>
          <EmptyState>Searching notes...</EmptyState>
        </li>
      </ul>
    )
  }

  if (isEmpty(notes)) {
    return (
      <ul className={className} {...props}>
        <li>
          <EmptyState>{isSearchActive ? 'No matching notes.' : 'No Notes Yet!'}</EmptyState>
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
