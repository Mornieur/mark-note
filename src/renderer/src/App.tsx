import {
  ActionButtonsRow,
  CommandPalette,
  Content,
  DraggableTopBar,
  FloatingNoteTitle,
  MarkdownEditor,
  NotePreviewList,
  NoteSearchInput,
  NoteTagFilter,
  RootLayout,
  Sidebar
} from '@/components'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { notesAtom } from '@/store'
import { useAtomValue } from 'jotai'
import { useEffect, useRef, useState } from 'react'

const App = () => {
  const contentContainerRef = useRef<HTMLDivElement>(null)
  const notes = useAtomValue(notesAtom)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 250)
  const availableTags = Array.from(new Set(notes?.flatMap((note) => note.tags) ?? [])).sort()

  const resetScroll = () => {
    contentContainerRef.current?.scrollTo(0, 0)
  }

  useEffect(() => {
    if (selectedTag && !availableTags.includes(selectedTag)) {
      setSelectedTag(null)
    }
  }, [availableTags, selectedTag])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsCommandPaletteOpen((isOpen) => !isOpen)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <>
      <DraggableTopBar />
      <RootLayout>
        <Sidebar className="p-2">
          <ActionButtonsRow className="flex justify-between mt-1" />
          <NoteSearchInput
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search notes"
            className="mt-3"
          />
          <NoteTagFilter tags={availableTags} selectedTag={selectedTag} onSelect={setSelectedTag} />
          <NotePreviewList
            className="mt-3 space-y-1"
            searchQuery={debouncedSearchQuery}
            selectedTag={selectedTag}
            onSelect={resetScroll}
          />
        </Sidebar>

        <Content ref={contentContainerRef} className="border-l bg-zinc-900/50 border-l-white/20">
          <FloatingNoteTitle className="pt-2" />
          <MarkdownEditor />
        </Content>
      </RootLayout>
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </>
  )
}

export default App
