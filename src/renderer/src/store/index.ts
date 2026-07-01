import { NoteContent, NoteInfo } from '@shared/models'
import { atom } from 'jotai'
import { unwrap } from 'jotai/utils'

type SaveNotePayload = {
  title: NoteInfo['title']
  content: NoteContent
}

type SaveNoteTagsPayload = {
  title: NoteInfo['title']
  tags: NoteInfo['tags']
}

const loadNotes = async () => {
  const notes = await window.context.getNotes()

  return notes.sort((a, b) => b.lastEditTime - a.lastEditTime)
}

const notesAtomAsync = atom<NoteInfo[] | Promise<NoteInfo[]>>(loadNotes())

export const notesAtom = unwrap(notesAtomAsync, (prev) => prev)

export const selectedNoteTitleAtom = atom<NoteInfo['title'] | null>(null)

const selectedNoteAtomAsync = atom(async (get) => {
  const notes = get(notesAtom)
  const selectedNoteTitle = get(selectedNoteTitleAtom)

  if (!selectedNoteTitle || !notes) return null

  const selectedNote = notes.find((note) => note.title === selectedNoteTitle)

  if (!selectedNote) return null

  const noteContent = await window.context.readNote(selectedNote.title)

  return {
    ...selectedNote,
    content: noteContent
  }
})

export const selectedNoteAtom = unwrap(
  selectedNoteAtomAsync,
  (prev) =>
    prev ?? {
      title: '',
      content: '',
      lastEditTime: Date.now(),
      tags: []
    }
)

export const saveNoteAtom = atom(null, async (get, set, { title, content }: SaveNotePayload) => {
  const notes = get(notesAtom)

  if (!title || !notes) return

  await window.context.writeNote(title, content)

  set(
    notesAtom,
    notes.map((note) => {
      if (note.title === title) {
        return {
          ...note,
          lastEditTime: Date.now()
        }
      }

      return note
    })
  )
})

export const createEmptyNoteAtom = atom(null, async (get, set) => {
  const notes = get(notesAtom)

  if (!notes) return

  const title = await window.context.createNote()

  if (!title) return

  const newNote: NoteInfo = {
    title,
    lastEditTime: Date.now(),
    tags: []
  }

  set(notesAtom, [newNote, ...notes.filter((note) => note.title !== newNote.title)])

  set(selectedNoteTitleAtom, newNote.title)
})

export const deleteNoteAtom = atom(null, async (get, set) => {
  const notes = get(notesAtom)
  const selectedNote = get(selectedNoteAtom)

  if (!selectedNote || !notes) return

  const isDeleted = await window.context.deleteNote(selectedNote.title)

  if (!isDeleted) return

  set(
    notesAtom,
    notes.filter((note) => note.title !== selectedNote.title)
  )

  set(selectedNoteTitleAtom, null)
})

export const saveNoteTagsAtom = atom(
  null,
  async (get, set, { title, tags }: SaveNoteTagsPayload) => {
    const notes = get(notesAtom)

    if (!title || !notes) return

    const updatedNote = await window.context.writeNoteTags(title, tags)

    set(
      notesAtom,
      notes.map((note) => {
        if (note.title === updatedNote.title) {
          return updatedNote
        }

        return note
      })
    )
  }
)
