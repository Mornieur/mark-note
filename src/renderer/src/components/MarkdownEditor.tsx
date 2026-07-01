import {
  MDXEditor,
  headingsPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  quotePlugin
} from '@mdxeditor/editor'
import { useMarkdownEditor } from '@renderer/hooks/useMarkdownEditor'
import { useEffect, useState } from 'react'
import { EmptyState } from './ui'
import { MarkdownPreview } from './MarkdownPreview'
import { MarkdownViewMode, MarkdownViewModeToggle } from './MarkdownViewModeToggle'

export const MarkdownEditor = () => {
  const { editorRef, selectedNote, handleAutoSaving, handleBlur } = useMarkdownEditor()
  const [viewMode, setViewMode] = useState<MarkdownViewMode>('edit')
  const [draftNoteTitle, setDraftNoteTitle] = useState('')
  const [draftMarkdown, setDraftMarkdown] = useState('')

  useEffect(() => {
    setViewMode('edit')
    setDraftNoteTitle(selectedNote?.title ?? '')
    setDraftMarkdown(selectedNote?.content ?? '')
  }, [selectedNote?.title])

  if (!selectedNote?.title) {
    return (
      <div className="flex min-h-screen items-center justify-center px-8">
        <EmptyState
          title="Select a note"
          description="Choose a note from the sidebar to start writing, previewing, tagging, or searching your Markdown notes."
          className="max-w-sm"
        />
      </div>
    )
  }

  const markdown = draftNoteTitle === selectedNote.title ? draftMarkdown : selectedNote.content

  const handleChange = (markdown: string) => {
    setDraftNoteTitle(selectedNote.title)
    setDraftMarkdown(markdown)
    handleAutoSaving(markdown)
  }

  return (
    <>
      <MarkdownViewModeToggle value={viewMode} onChange={setViewMode} />
      {viewMode === 'edit' ? (
        <MDXEditor
          ref={editorRef}
          key={selectedNote.title}
          markdown={markdown}
          onChange={handleChange}
          onBlur={handleBlur}
          plugins={[headingsPlugin(), listsPlugin(), quotePlugin(), markdownShortcutPlugin()]}
          contentEditableClassName="outline-none min-h-screen max-w-none text-lg px-8 py-5 caret-yellow-500 prose prose-invert prose-p:my-3 prose-p:leading-relaxed prose-headings:my-4 prose-blockquote:my-4 prose-ul:my-2 prose-li:my-0 prose-code:px-1 prose-code:text-red-500 prose-code:before:content-[''] prose-code:after:content-['']"
        />
      ) : (
        <MarkdownPreview markdown={markdown} />
      )}
    </>
  )
}
