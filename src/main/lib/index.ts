import { appDirectoryName, fileEncoding, welcomeNoteFilename } from '@shared/constants'
import { NoteInfo } from '@shared/models'
import { CreateNote, DeleteNote, GetNotes, ReadNote, SearchNotes, WriteNote } from '@shared/types'
import { dialog } from 'electron'
import { ensureDir, readFile, readdir, remove, stat, writeFile } from 'fs-extra'
import { isEmpty } from 'lodash'
import { homedir } from 'os'
import path from 'path'
import welcomeNoteFile from '../../../resources/welcomeNote.md?asset'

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

  return {
    title: filename.replace(/\.md$/, ''),
    lastEditTime: fileStats.mtimeMs
  }
}

export const getNotes: GetNotes = async () => {
  const rootDir = getResolvedRootDir()

  await ensureDir(rootDir)

  const notesFileNames = await readdir(rootDir, {
    encoding: fileEncoding,
    withFileTypes: false
  })

  const notes = notesFileNames.filter((fileName) => {
    if (!fileName.endsWith('.md')) return false
    if (!isSafeNoteTitle(fileName.replace(/\.md$/, ''))) return false

    return isPathInsideRootDir(path.join(rootDir, fileName), rootDir)
  })

  if (isEmpty(notes)) {
    console.info('No notes found, creating a welcome note')

    const content = await readFile(welcomeNoteFile, { encoding: fileEncoding })

    // create the welcome note
    await writeFile(path.join(rootDir, welcomeNoteFilename), content, { encoding: fileEncoding })

    notes.push(welcomeNoteFilename)
  }

  return Promise.all(notes.map(getNoteInfoFromFilename))
}

export const getNoteInfoFromFilename = async (filename: string): Promise<NoteInfo> => {
  return getNoteInfoFromFilePath(path.join(getResolvedRootDir(), filename))
}

export const readNote: ReadNote = async (title) => {
  return readFile(getNoteFilePath(title), { encoding: fileEncoding })
}

export const searchNotes: SearchNotes = async () => {
  return []
}

export const writeNote: WriteNote = async (title, content) => {
  const noteTitle = validateNoteTitle(title)
  const noteContent = validateNoteContent(content)

  console.info(`Writing note ${noteTitle}`)
  return writeFile(getNoteFilePath(noteTitle), noteContent, { encoding: fileEncoding })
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
