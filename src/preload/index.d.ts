import {
  CreateNote,
  DeleteNote,
  GetNotes,
  ReadNote,
  SearchNotes,
  WriteNote,
  WriteNoteTags
} from '@shared/types'

declare global {
  interface Window {
    context: {
      locale: string
      getNotes: GetNotes
      readNote: ReadNote
      searchNotes: SearchNotes
      writeNote: WriteNote
      writeNoteTags: WriteNoteTags
      createNote: CreateNote
      deleteNote: DeleteNote
    }
  }
}
