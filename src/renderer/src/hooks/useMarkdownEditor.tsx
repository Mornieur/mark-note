import { MDXEditorMethods } from '@mdxeditor/editor'
import { saveNoteAtom, selectedNoteAtom } from '@renderer/store'
import { autoSavingTime } from '@shared/constants'
import { NoteContent } from '@shared/models'
import { useAtomValue, useSetAtom } from 'jotai'
import { throttle } from 'lodash'
import { useEffect, useMemo, useRef } from 'react'

export const useMarkdownEditor = () => {
  const selectedNote = useAtomValue(selectedNoteAtom)
  const saveNote = useSetAtom(saveNoteAtom)
  const editorRef = useRef<MDXEditorMethods>(null)

  const handleAutoSaving = useMemo(
    () =>
      throttle(
        async (title: string, content: NoteContent) => {
          if (!title) return

          console.info('Auto saving:', title)

          await saveNote({ title, content })
        },
        autoSavingTime,
        {
          leading: false,
          trailing: true
        }
      ),
    [saveNote]
  )

  useEffect(() => {
    return () => {
      handleAutoSaving.cancel()
    }
  }, [handleAutoSaving])

  const handleChange = (content: NoteContent) => {
    if (!selectedNote?.title) return

    handleAutoSaving(selectedNote.title, content)
  }

  const handleBlur = async () => {
    if (!selectedNote?.title) return

    handleAutoSaving.cancel()

    const content = editorRef.current?.getMarkdown()

    if (content != null) {
      await saveNote({
        title: selectedNote.title,
        content
      })
    }
  }

  return {
    editorRef,
    selectedNote,
    handleAutoSaving: handleChange,
    handleBlur
  }
}
