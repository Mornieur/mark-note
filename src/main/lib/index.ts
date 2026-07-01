import { appDirectoryName, fileEncoding, welcomeNoteFilename } from '@shared/constants'
import { NoteInfo } from '@shared/models'
import {
  CreateNote,
  DeleteNote,
  GetNotes,
  ReadNote,
  SearchNotes,
  WriteNote,
  WriteNoteTags
} from '@shared/types'
import { dialog } from 'electron'
import { ensureDir, readFile, readdir, remove, stat, writeFile } from 'fs-extra'
import { isEmpty } from 'lodash'
import { homedir } from 'os'
import path from 'path'
import welcomeNoteFile from '../../../resources/welcomeNote.md?asset'

const maxSearchQueryLength = 200
const excerptRadius = 60
const tagPattern = /^[a-z0-9][a-z0-9_-]{0,29}$/

export const getRootDir = () => {
  return process.env.NOTEMARK_HOME ?? path.join(homedir(), appDirectoryName)
}

const getResolvedRootDir = () => {
  return path.resolve(getRootDir())
}

const isPathInsideRootDir = (filePath: string, rootDir = getResolvedRootDir()) => {
  const relativePath = path.relative(rootDir, path.resolve(filePath))

  return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath))
}

const isSafeNoteTitle = (title: unknown): title is string => {
  if (typeof title !== 'string') return false

  const trimmedTitle = title.trim()

  if (!trimmedTitle || trimmedTitle === '.' || trimmedTitle === '..') return false
  if (title.includes('/') || title.includes('\\')) return false
  if (path.isAbsolute(title)) return false

  return true
}

const validateNoteTitle = (title: unknown): string => {
  if (!isSafeNoteTitle(title)) {
    throw new Error('Invalid note title')
  }

  return title
}

const validateNoteContent = (content: unknown): string => {
  if (typeof content !== 'string') {
    throw new Error('Invalid note content')
  }

  return content
}

const normalizeTag = (tag: unknown): string => {
  if (typeof tag !== 'string') {
    throw new Error('Invalid tag')
  }

  const normalizedTag = tag.trim().toLowerCase()

  if (!tagPattern.test(normalizedTag)) {
    throw new Error('Invalid tag')
  }

  return normalizedTag
}

const normalizeTags = (tags: unknown): string[] => {
  if (!Array.isArray(tags)) {
    throw new Error('Invalid tags')
  }

  return Array.from(new Set(tags.map(normalizeTag)))
}

const normalizeSearchQuery = (query: unknown): string => {
  if (typeof query !== 'string') {
    throw new Error('Invalid search query')
  }

  const normalizedQuery = query.trim()

  if (normalizedQuery.length > maxSearchQueryLength) {
    throw new Error('Search query is too long')
  }

  return normalizedQuery
}

const parseTagsLine = (line: string) => {
  const tagsMatch = line.match(/^tags:\s*\[(.*)\]\s*$/)

  if (!tagsMatch) return []

  const rawTags = tagsMatch[1]
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  return normalizeTags(rawTags)
}

const parseNoteDocument = (document: string) => {
  const frontmatterMatch = document.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)

  if (!frontmatterMatch) {
    return {
      tags: [],
      content: document
    }
  }

  const tagsLine = frontmatterMatch[1]
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith('tags:'))

  return {
    tags: tagsLine ? parseTagsLine(tagsLine.trim()) : [],
    content: document.slice(frontmatterMatch[0].length)
  }
}

const serializeNoteDocument = (content: string, tags: string[]) => {
  if (!tags.length) return content

  return `---\ntags: [${tags.join(', ')}]\n---\n${content}`
}

const getNoteFilePath = (title: unknown) => {
  const noteTitle = validateNoteTitle(title)
  const rootDir = getResolvedRootDir()
  const noteFilePath = path.resolve(rootDir, `${noteTitle}.md`)

  if (!isPathInsideRootDir(noteFilePath, rootDir)) {
    throw new Error('Note path is outside the notes directory')
  }

  return noteFilePath
}

const getNoteInfoFromFilePath = async (filePath: string): Promise<NoteInfo> => {
  const fileStats = await stat(filePath)
  const filename = path.basename(filePath)
  const document = await readFile(filePath, { encoding: fileEncoding })
  const { tags } = parseNoteDocument(document)

  return {
    title: filename.replace(/\.md$/, ''),
    lastEditTime: fileStats.mtimeMs,
    tags
  }
}

const getSafeNoteFilenames = async (rootDir: string) => {
  const notesFileNames = await readdir(rootDir, {
    encoding: fileEncoding,
    withFileTypes: false
  })

  return notesFileNames.filter((fileName) => {
    if (!fileName.endsWith('.md')) return false
    if (!isSafeNoteTitle(fileName.replace(/\.md$/, ''))) return false

    return isPathInsideRootDir(path.join(rootDir, fileName), rootDir)
  })
}

const createExcerpt = (content: string, normalizedQuery: string) => {
  const matchIndex = content.toLowerCase().indexOf(normalizedQuery.toLowerCase())

  if (matchIndex === -1) return undefined

  const excerptStart = Math.max(matchIndex - excerptRadius, 0)
  const excerptEnd = Math.min(matchIndex + normalizedQuery.length + excerptRadius, content.length)
  const excerpt = content.slice(excerptStart, excerptEnd).replace(/\s+/g, ' ').trim()

  return `${excerptStart > 0 ? '...' : ''}${excerpt}${excerptEnd < content.length ? '...' : ''}`
}

export const getNotes: GetNotes = async () => {
  const rootDir = getResolvedRootDir()

  await ensureDir(rootDir)

  const notes = await getSafeNoteFilenames(rootDir)

  if (isEmpty(notes)) {
    console.info('No notes found, creating a welcome note')

    const content = await readFile(welcomeNoteFile, { encoding: fileEncoding })

    await writeFile(path.join(rootDir, welcomeNoteFilename), content, { encoding: fileEncoding })

    notes.push(welcomeNoteFilename)
  }

  return Promise.all(notes.map(getNoteInfoFromFilename))
}

export const getNoteInfoFromFilename = async (filename: string): Promise<NoteInfo> => {
  return getNoteInfoFromFilePath(path.join(getResolvedRootDir(), filename))
}

export const readNote: ReadNote = async (title) => {
  const document = await readFile(getNoteFilePath(title), { encoding: fileEncoding })

  return parseNoteDocument(document).content
}

export const searchNotes: SearchNotes = async (query) => {
  const normalizedQuery = normalizeSearchQuery(query)

  if (!normalizedQuery) return []

  const rootDir = getResolvedRootDir()
  const normalizedQueryLower = normalizedQuery.toLowerCase()

  await ensureDir(rootDir)

  const notes = await getSafeNoteFilenames(rootDir)
  const results = await Promise.all(
    notes.map(async (fileName) => {
      const filePath = path.join(rootDir, fileName)
      const noteInfo = await getNoteInfoFromFilePath(filePath)
      const document = await readFile(filePath, { encoding: fileEncoding })
      const { content } = parseNoteDocument(document)
      const titleMatches = noteInfo.title.toLowerCase().includes(normalizedQueryLower)
      const contentMatches = content.toLowerCase().includes(normalizedQueryLower)

      if (!titleMatches && !contentMatches) return null

      return {
        ...noteInfo,
        excerpt: createExcerpt(content, normalizedQuery)
      }
    })
  )

  return results
    .filter((note): note is NonNullable<(typeof results)[number]> => note !== null)
    .sort((a, b) => b.lastEditTime - a.lastEditTime)
}

export const writeNote: WriteNote = async (title, content) => {
  const noteTitle = validateNoteTitle(title)
  const noteContent = validateNoteContent(content)
  const noteFilePath = getNoteFilePath(noteTitle)
  const currentDocument = await readFile(noteFilePath, { encoding: fileEncoding })
  const { tags } = parseNoteDocument(currentDocument)

  console.info(`Writing note ${noteTitle}`)
  return writeFile(noteFilePath, serializeNoteDocument(noteContent, tags), {
    encoding: fileEncoding
  })
}

export const writeNoteTags: WriteNoteTags = async (title, tags) => {
  const noteTitle = validateNoteTitle(title)
  const noteTags = normalizeTags(tags)
  const noteFilePath = getNoteFilePath(noteTitle)
  const currentDocument = await readFile(noteFilePath, { encoding: fileEncoding })
  const { content } = parseNoteDocument(currentDocument)

  await writeFile(noteFilePath, serializeNoteDocument(content, noteTags), {
    encoding: fileEncoding
  })

  return getNoteInfoFromFilePath(noteFilePath)
}

export const createNote: CreateNote = async () => {
  const rootDir = getResolvedRootDir()

  await ensureDir(rootDir)

  const { filePath, canceled } = await dialog.showSaveDialog({
    title: 'New note',
    defaultPath: path.join(rootDir, 'Untitled.md'),
    buttonLabel: 'Create',
    properties: ['showOverwriteConfirmation'],
    showsTagField: false,
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  })

  if (canceled || !filePath) {
    console.info('Note creation canceled')
    return false
  }

  const resolvedFilePath = path.resolve(filePath)
  const { name: filename } = path.parse(resolvedFilePath)

  if (!isPathInsideRootDir(resolvedFilePath, rootDir) || !isSafeNoteTitle(filename)) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'Creation failed',
      message: `All notes must be saved under ${rootDir}.
      Avoid using other directories!`
    })

    return false
  }

  console.info(`Creating note: ${resolvedFilePath}`)
  await writeFile(resolvedFilePath, '')

  return filename
}

export const deleteNote: DeleteNote = async (title) => {
  const noteTitle = validateNoteTitle(title)

  const { response } = await dialog.showMessageBox({
    type: 'warning',
    title: 'Delete note',
    message: `Are you sure you want to delete ${noteTitle}?`,
    buttons: ['Delete', 'Cancel'],
    defaultId: 1,
    cancelId: 1
  })

  if (response === 1) {
    console.info('Note deletion canceled')
    return false
  }

  console.info(`Deleting note: ${noteTitle}`)
  await remove(getNoteFilePath(noteTitle))
  return true
}
