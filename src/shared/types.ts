import { NoteContent, NoteInfo, NoteSearchResult } from './models'

export type GetNotes = () => Promise<NoteInfo[]>
export type ReadNote = (title: NoteInfo['title']) => Promise<NoteContent>
export type WriteNote = (title: NoteInfo['title'], content: NoteContent) => Promise<void>
export type WriteNoteTags = (title: NoteInfo['title'], tags: NoteInfo['tags']) => Promise<NoteInfo>
export type CreateNote = () => Promise<NoteInfo['title'] | false>
export type DeleteNote = (title: NoteInfo['title']) => Promise<boolean>
export type SearchNotes = (query: string) => Promise<NoteSearchResult[]>
