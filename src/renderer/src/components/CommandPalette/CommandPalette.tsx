import { Card } from '@/components/ui'
import { createEmptyNoteAtom, deleteNoteAtom, selectedNoteAtom } from '@/store'
import { cn } from '@renderer/utils'
import { useAtomValue, useSetAtom } from 'jotai'
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'

type Command = {
  id: string
  label: string
  description: string
  disabled?: boolean
  action: () => Promise<void> | void
}

export type CommandPaletteProps = {
  isOpen: boolean
  onClose: () => void
}

const focusEditor = () => {
  const editor = document.querySelector<HTMLElement>('[contenteditable="true"]')

  editor?.focus()
}

export const CommandPalette = ({ isOpen, onClose }: CommandPaletteProps) => {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const selectedNote = useAtomValue(selectedNoteAtom)
  const createEmptyNote = useSetAtom(createEmptyNoteAtom)
  const deleteNote = useSetAtom(deleteNoteAtom)

  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'focus-editor',
        label: 'Focus editor',
        description: 'Move the cursor to the current note editor.',
        action: focusEditor
      },
      {
        id: 'create-note',
        label: 'Create note',
        description: 'Open the native dialog to create a new note.',
        action: createEmptyNote
      },
      {
        id: 'delete-note',
        label: 'Delete selected note',
        description: 'Delete the currently selected note.',
        disabled: !selectedNote?.title,
        action: deleteNote
      }
    ],
    [createEmptyNote, deleteNote, selectedNote?.title]
  )

  const filteredCommands = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    if (!normalizedQuery) return commands

    return commands.filter((command) => {
      return (
        command.label.toLowerCase().includes(normalizedQuery) ||
        command.description.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [commands, query])

  const activeCommand = filteredCommands[activeIndex]

  useEffect(() => {
    if (!isOpen) return

    setQuery('')
    setActiveIndex(0)

    window.setTimeout(() => {
      inputRef.current?.focus()
    }, 0)
  }, [isOpen])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (activeIndex <= filteredCommands.length - 1) return

    setActiveIndex(Math.max(filteredCommands.length - 1, 0))
  }, [activeIndex, filteredCommands.length])

  const runCommand = async (command: Command | undefined) => {
    if (!command || command.disabled) return

    await command.action()
    onClose()
  }

  const handleKeyDown = async (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((currentIndex) =>
        filteredCommands.length ? (currentIndex + 1) % filteredCommands.length : 0
      )
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((currentIndex) =>
        filteredCommands.length
          ? (currentIndex - 1 + filteredCommands.length) % filteredCommands.length
          : 0
      )
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      await runCommand(activeCommand)
    }
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
      className="fixed inset-0 z-50 flex justify-center bg-black/50 px-4 pt-24"
      onClick={onClose}
    >
      <Card
        className="h-fit w-[min(520px,calc(100vw-32px))] border border-zinc-400/30 bg-slate-900 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-zinc-700/70 px-3 py-3">
          <h2 id="command-palette-title" className="sr-only">
            Command palette
          </h2>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Search commands"
            placeholder="Search commands"
            className="w-full bg-transparent px-2 py-1 text-sm text-white outline-none placeholder:text-zinc-500"
          />
        </div>

        <ul className="max-h-80 overflow-auto p-2">
          {filteredCommands.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-zinc-400">No commands found.</li>
          ) : (
            filteredCommands.map((command, index) => (
              <li key={command.id}>
                <button
                  type="button"
                  disabled={command.disabled}
                  onClick={() => runCommand(command)}
                  className={cn(
                    'w-full rounded-md px-3 py-2 text-left transition-colors duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80 disabled:cursor-not-allowed disabled:opacity-50',
                    {
                      'bg-zinc-600/60': index === activeIndex,
                      'hover:bg-zinc-600/50': index !== activeIndex
                    }
                  )}
                >
                  <span className="block text-sm font-bold text-white">{command.label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-400">{command.description}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </Card>
    </div>
  )
}
