import { saveNoteTagsAtom, selectedNoteAtom } from '@renderer/store'
import { useAtomValue, useSetAtom } from 'jotai'
import { FormEvent, useState } from 'react'
import { NoteTag } from './NoteTag'

const tagPattern = /^[a-z0-9][a-z0-9_-]{0,29}$/

const normalizeTag = (tag: string) => {
  return tag.trim().toLowerCase()
}

export const NoteTagsEditor = () => {
  const selectedNote = useAtomValue(selectedNoteAtom)
  const saveNoteTags = useSetAtom(saveNoteTagsAtom)
  const [tagInput, setTagInput] = useState('')

  if (!selectedNote?.title) return null

  const saveTags = async (tags: string[]) => {
    await saveNoteTags({
      title: selectedNote.title,
      tags
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const tag = normalizeTag(tagInput)

    if (!tagPattern.test(tag) || selectedNote.tags.includes(tag)) {
      setTagInput('')
      return
    }

    await saveTags([...selectedNote.tags, tag])
    setTagInput('')
  }

  const handleRemove = (tagToRemove: string) => async () => {
    await saveTags(selectedNote.tags.filter((tag) => tag !== tagToRemove))
  }

  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 px-8">
      {selectedNote.tags.map((tag) => (
        <button
          key={tag}
          type="button"
          aria-label={`Remove tag ${tag}`}
          onClick={handleRemove(tag)}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80"
        >
          <NoteTag tag={tag} className="hover:border-red-400/60 hover:text-red-200" />
        </button>
      ))}

      <form onSubmit={handleSubmit}>
        <input
          value={tagInput}
          onChange={(event) => setTagInput(event.target.value)}
          aria-label="Add tag"
          placeholder="Add tag"
          className="h-6 w-24 rounded-sm border border-zinc-500/50 bg-zinc-950/40 px-1.5 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-yellow-500/70 focus:ring-2 focus:ring-yellow-500/30"
        />
      </form>
    </div>
  )
}
