import { notesAtom, selectedNoteTitleAtom } from '@/store'
import { NoteInfo } from '@shared/models'
import { useAtom, useAtomValue } from 'jotai'

export const useNotesList = ({ onSelect }: { onSelect?: () => void }) => {
  const notes = useAtomValue(notesAtom)

  const [selectedNoteTitle, setSelectedNoteTitle] = useAtom(selectedNoteTitleAtom)

  const handleNoteSelect = (title: NoteInfo['title']) => async () => {
    setSelectedNoteTitle(title)

    if (onSelect) {
      onSelect()
    }
  }

  return {
    notes,
    selectedNoteTitle,
    handleNoteSelect
  }
}
