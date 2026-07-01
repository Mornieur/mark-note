import { selectedNoteAtom } from '@renderer/store'
import { useAtomValue } from 'jotai'
import { ComponentProps } from 'react'
import { twMerge } from 'tailwind-merge'
import { NoteTagsEditor } from './NoteTagsEditor'

export const FloatingNoteTitle = ({ className, ...props }: ComponentProps<'div'>) => {
  const selectedNote = useAtomValue(selectedNoteAtom)

  if (!selectedNote?.title) return null

  return (
    <div className={twMerge('text-center', className)} {...props}>
      <span className="text-gray-400">{selectedNote.title}</span>
      <NoteTagsEditor />
    </div>
  )
}
