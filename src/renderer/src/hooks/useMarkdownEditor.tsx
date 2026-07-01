import { MDXEditorMethods } from '@mdxeditor/editor'
import { addAutosaveBreadcrumb, captureRendererException } from '@renderer/observability/sentry'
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
          addAutosaveBreadcrumb('autosave scheduled', {
            title,
            contentLength: content.length
          })

          try {
            await saveNote({ title, content })
          } catch (error) {
            addAutosaveBreadcrumb(
              'autosave error',
              {
                title,
                contentLength: content.length
              },
              'error'
            )
            captureRendererException(error, {
              title,
              contentLength: content.length,
              source: 'autosave'
            })
          }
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
      addAutosaveBreadcrumb('autosave blur save', {
        title: selectedNote.title,
        contentLength: content.length
      })

      try {
        await saveNote({
          title: selectedNote.title,
          content
        })
      } catch (error) {
        addAutosaveBreadcrumb(
          'autosave error',
          {
            title: selectedNote.title,
            contentLength: content.length
          },
          'error'
        )
        captureRendererException(error, {
          title: selectedNote.title,
          contentLength: content.length,
          source: 'blur'
        })
      }
    }
  }

  return {
    editorRef,
    selectedNote,
    handleAutoSaving: handleChange,
    handleBlur
  }
}
