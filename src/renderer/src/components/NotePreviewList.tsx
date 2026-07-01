import { EmptyState, NotePreview } from '@/components'
import { useNotesList } from '@/hooks/useNotesList'
import { isEmpty } from 'lodash'
import { ComponentProps } from 'react'

export type NotePreviewListProps = ComponentProps<'ul'> & {
  onSelect?: () => void
  searchQuery?: string
  selectedTag?: string | null
}

export const NotePreviewList = ({
  onSelect,
  searchQuery,
  selectedTag,
  className,
  ...props
}: NotePreviewListProps) => {
  const { notes, isSearchActive, isSearching, selectedNoteTitle, handleNoteSelect } = useNotesList({
    onSelect,
    searchQuery,
    selectedTag
  })

  if (!notes) return null

  if (isSearching) {
    return (
      <ul className={className} {...props}>
        <li>
          <EmptyState title="Searching notes" description="Checking titles and note content." />
        </li>
      </ul>
    )
  }

  if (isEmpty(notes)) {
    const title = isSearchActive || selectedTag ? 'No matching notes' : 'No notes yet'
    const description =
      isSearchActive || selectedTag
        ? 'Try a different search term, clear the tag filter, or add tags to more notes.'
        : 'Create your first Markdown note to start building your local knowledge base.'

    return (
      <ul className={className} {...props}>
        <li>
          <EmptyState title={title} description={description} />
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
