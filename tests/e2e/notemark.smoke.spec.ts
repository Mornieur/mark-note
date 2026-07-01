import { ElectronApplication, Page, expect, test } from '@playwright/test'
import { _electron as electron } from 'playwright'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'

const noteTitle = 'Playwright Smoke Note'
const noteFileName = `${noteTitle}.md`
const initialContent = '# Playwright smoke note\n\nInitial content.'
const updatedContent = 'Updated autosave content from Playwright.'
const titleSearchNoteTitle = 'Quarterly Planning'
const titleSearchNoteFileName = `${titleSearchNoteTitle}.md`
const titleSearchContent = '# Quarterly Planning\n\nRoadmap and staffing notes.'
const contentSearchNoteTitle = 'Incident Review'
const contentSearchNoteFileName = `${contentSearchNoteTitle}.md`
const contentSearchText = 'Payment settlement reconciliation requires a second review.'
const contentSearchContent = `# Incident Review\n\n${contentSearchText}`
const previewNoteTitle = 'Markdown Preview Note'
const previewNoteFileName = `${previewNoteTitle}.md`
const previewHeading = 'Preview Heading'
const previewBoldText = 'important preview text'
const previewListItem = 'Rendered list item'
const previewNoteContent = `# ${previewHeading}\n\nThis has **${previewBoldText}**.\n\n- ${previewListItem}`

const waitForNoteContent = async (notePath: string, expectedContent: string) => {
  await expect
    .poll(async () => readFile(notePath, 'utf8'), {
      timeout: 10000
    })
    .toContain(expectedContent)
}

const waitForNoteContentNot = async (notePath: string, unexpectedContent: string) => {
  await expect
    .poll(async () => readFile(notePath, 'utf8'), {
      timeout: 10000
    })
    .not.toContain(unexpectedContent)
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
    await writeFile(path.join(notesDir, titleSearchNoteFileName), titleSearchContent, 'utf8')
    await writeFile(path.join(notesDir, contentSearchNoteFileName), contentSearchContent, 'utf8')
    await writeFile(path.join(notesDir, previewNoteFileName), previewNoteContent, 'utf8')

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

  test('searches notes by title and content', async () => {
    const page = await electronApp.firstWindow()
    const searchInput = page.getByLabel('Search notes')

    await expect(searchInput).toBeVisible()

    await searchInput.fill('Quarterly')
    await expect(page.getByRole('button', { name: new RegExp(titleSearchNoteTitle) })).toBeVisible()
    await expect(
      page.getByRole('button', { name: new RegExp(contentSearchNoteTitle) })
    ).not.toBeVisible()

    await searchInput.fill('settlement reconciliation')
    await expect(
      page.getByRole('button', { name: new RegExp(contentSearchNoteTitle) })
    ).toBeVisible()
    await expect(page.getByText(contentSearchText)).toBeVisible()
    await expect(
      page.getByRole('button', { name: new RegExp(titleSearchNoteTitle) })
    ).not.toBeVisible()

    await page.getByRole('button', { name: new RegExp(contentSearchNoteTitle) }).click()
    await expect(getEditor(page).getByText(contentSearchText)).toBeVisible()
  })

  test('toggles between markdown editing and preview', async () => {
    const page = await electronApp.firstWindow()

    await page.getByText(previewNoteTitle).click()
    await expect(getEditor(page)).toBeVisible()

    await page.getByRole('button', { name: 'Preview', exact: true }).click()

    await expect(getEditor(page)).toBeHidden()
    await expect(page.getByRole('heading', { name: previewHeading })).toBeVisible()
    await expect(page.locator('strong').filter({ hasText: previewBoldText })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: previewListItem })).toBeVisible()

    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await expect(getEditor(page)).toBeVisible()
  })

  test('adds, removes, filters, and searches notes by tag', async () => {
    const page = await electronApp.firstWindow()
    const searchInput = page.getByLabel('Search notes')
    const tagFilter = page.locator('[aria-label="Filter notes by tag"]')

    await page.getByText(noteTitle).click()
    await page.getByLabel('Add tag').fill('Finance')
    await page.getByLabel('Add tag').press('Enter')

    await expect(page.getByLabel('Remove tag finance')).toBeVisible()
    await waitForNoteContent(notePath, 'tags: [finance]')

    await tagFilter.getByRole('button', { name: 'finance' }).click()
    await expect(page.getByRole('button', { name: new RegExp(noteTitle) })).toBeVisible()
    await expect(
      page.getByRole('button', { name: new RegExp(contentSearchNoteTitle) })
    ).not.toBeVisible()

    await searchInput.fill('Initial content')
    await expect(page.getByRole('button', { name: new RegExp(noteTitle) })).toBeVisible()

    await searchInput.fill('settlement reconciliation')
    await expect(page.getByText('No matching notes.')).toBeVisible()

    await searchInput.fill('')
    await page.getByRole('button', { name: new RegExp(noteTitle) }).click()
    await page.getByLabel('Remove tag finance').click()

    await expect(page.getByLabel('Remove tag finance')).not.toBeVisible()
    await waitForNoteContentNot(notePath, 'tags: [finance]')
  })
})
