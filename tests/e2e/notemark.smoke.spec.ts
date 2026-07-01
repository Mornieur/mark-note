import { ElectronApplication, Page, expect, test } from '@playwright/test'
import { _electron as electron } from 'playwright'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'

const noteTitle = 'Playwright Smoke Note'
const noteFileName = `${noteTitle}.md`
const initialContent = '# Playwright smoke note\n\nInitial content.'
const updatedContent = 'Updated autosave content from Playwright.'

const waitForNoteContent = async (notePath: string, expectedContent: string) => {
  await expect
    .poll(async () => readFile(notePath, 'utf8'), {
      timeout: 10000
    })
    .toContain(expectedContent)
}

const getEditor = (page: Page) => {
  return page.locator('[contenteditable="true"]').first()
}

test.describe('NoteMark smoke test', () => {
  let electronApp: ElectronApplication
  let testDataDir: string
  let notesDir: string
  let notePath: string

  test.beforeEach(async () => {
    testDataDir = await mkdtemp(path.join(tmpdir(), 'notemark-e2e-'))
    notesDir = path.join(testDataDir, 'NoteMark')
    notePath = path.join(notesDir, noteFileName)

    await mkdir(notesDir, { recursive: true })
    await writeFile(notePath, initialContent, 'utf8')

    electronApp = await electron.launch({
      args: ['out/main/index.js'],
      env: {
        ...process.env,
        NOTEMARK_HOME: notesDir
      }
    })
  })

  test.afterEach(async () => {
    await electronApp?.close()
    await rm(testDataDir, { recursive: true, force: true })
  })

  test('opens, edits, autosaves, and persists a note after reload', async () => {
    const page = await electronApp.firstWindow()

    await expect(page.getByText(noteTitle)).toBeVisible()

    await page.getByText(noteTitle).click()
    await expect(getEditor(page).getByText('Initial content.')).toBeVisible()

    await getEditor(page).click()
    await page.keyboard.press('Control+A')
    await page.keyboard.type(updatedContent)

    await waitForNoteContent(notePath, updatedContent)

    await page.reload()

    await expect(page.getByText(noteTitle)).toBeVisible()
    await page.getByText(noteTitle).click()
    await expect(getEditor(page).getByText(updatedContent)).toBeVisible()
    await waitForNoteContent(notePath, updatedContent)
  })
})
