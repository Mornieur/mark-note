import { notesAtom, selectedNoteTitleAtom } from '@/store'
import { NoteInfo, NoteSearchResult } from '@shared/models'
import { useAtom, useAtomValue } from 'jotai'
import { useEffect, useState } from 'react'

type UseNotesListOptions = {
  onSelect?: () => void
  searchQuery?: string
  selectedTag?: string | null
}

export const useNotesList = ({
  onSelect,
  searchQuery = '',
  selectedTag = null
}: UseNotesListOptions) => {
  const notes = useAtomValue(notesAtom)
  const [searchResults, setSearchResults] = useState<NoteSearchResult[] | null>(null)
  const [isSearching, setIsSearching] = useState(false)

  const [selectedNoteTitle, setSelectedNoteTitle] = useAtom(selectedNoteTitleAtom)
  const normalizedSearchQuery = searchQuery.trim()

  useEffect(() => {
    let isCurrentSearch = true

    if (!normalizedSearchQuery) {
      setSearchResults(null)
      setIsSearching(false)
      return
    }

    setIsSearching(true)

    window.context
      .searchNotes(normalizedSearchQuery)
      .then((results) => {
        if (isCurrentSearch) {
          setSearchResults(results)
        }
      })
      .catch(() => {
        if (isCurrentSearch) {
          setSearchResults([])
        }
      })
      .finally(() => {
        if (isCurrentSearch) {
          setIsSearching(false)
        }
      })

    return () => {
      isCurrentSearch = false
    }
  }, [normalizedSearchQuery])

  const handleNoteSelect = (title: NoteInfo['title']) => async () => {
    setSelectedNoteTitle(title)

    if (onSelect) {
      onSelect()
    }
  }

  return {
    notes: (searchResults ?? notes)?.filter((note) => {
      if (!selectedTag) return true

      return note.tags.includes(selectedTag)
    }),
    isSearching,
    isSearchActive: Boolean(normalizedSearchQuery),
    selectedNoteTitle,
    handleNoteSelect
  }
}
