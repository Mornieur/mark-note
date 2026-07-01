export type NoteInfo = {
  title: string
  lastEditTime: number
}

export type NoteContent = string

export type NoteSearchResult = NoteInfo & {
  excerpt?: string
}
