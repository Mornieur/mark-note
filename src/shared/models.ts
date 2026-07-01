export type NoteInfo = {
  title: string
  lastEditTime: number
  tags: string[]
}

export type NoteContent = string

export type NoteSearchResult = NoteInfo & {
  excerpt?: string
}
