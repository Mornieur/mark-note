import { ElectronApplication, Page, expect, test } from '@playwright/test'
import { _electron as electron } from 'playwright'
import { mkdir, mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'

const demoNoteTitle = 'Demo Portfolio Note'
const demoMarkdown = `# Demo Portfolio Note

This note demonstrates **Markdown preview** in a local-first Electron app.

- Secure IPC
- Full-text search
- Tags and filtering
`
const demoTag = 'portfolio'
const pauseMs = 450

const getEditor = (page: Page) => {
  return page.locator('[contenteditable="true"]').first()
}

const pause = async () => {
  await new Promise((resolve) => setTimeout(resolve, pauseMs))
}

test.describe('NoteMark video demo', () => {
  test.setTimeout(90000)

  let electronApp: ElectronApplication
  let testDataDir: string

  test.afterEach(async () => {
    await electronApp?.close()
    await rm(testDataDir, { recursive: true, force: true })
  })

  test('records the core product workflow', async ({ browserName }, testInfo) => {
    void browserName

    testDataDir = await mkdtemp(path.join(tmpdir(), 'notemark-demo-'))
    const notesDir = path.join(testDataDir, 'NoteMark')
    const demoNotePath = path.join(notesDir, `${demoNoteTitle}.md`)
    const videoDir = path.join(process.cwd(), 'test-results', 'demo-video')

    await mkdir(notesDir, { recursive: true })

    electronApp = await electron.launch({
      args: ['out/main/index.js'],
      env: {
        ...process.env,
        NOTEMARK_HOME: notesDir
      },
      recordVideo: {
        dir: videoDir,
        size: {
          width: 1280,
          height: 720
        }
      }
    })

    await electronApp.evaluate(async ({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({
        canceled: false,
        filePath
      })
    }, demoNotePath)

    const page = await electronApp.firstWindow()
    const video = page.video()

    await page.getByRole('button', { name: 'Create note' }).click()
    await expect(page.getByRole('button', { name: new RegExp(demoNoteTitle) })).toBeVisible()
    await pause()

    await getEditor(page).click()
    await page.keyboard.type(demoMarkdown, { delay: 18 })
    await pause()

    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: demoNoteTitle })).toBeVisible()
    await expect(page.locator('strong').filter({ hasText: 'Markdown preview' })).toBeVisible()
    await pause()

    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Add tag').fill(demoTag)
    await page.getByLabel('Add tag').press('Enter')
    await expect(page.getByLabel(`Remove tag ${demoTag}`)).toBeVisible()
    await pause()

    await page
      .locator('[aria-label="Filter notes by tag"]')
      .getByRole('button', { name: demoTag })
      .click()
    await expect(page.getByRole('button', { name: new RegExp(demoNoteTitle) })).toBeVisible()
    await pause()

    await page.getByLabel('Search notes').fill('secure ipc')
    await expect(page.getByRole('button', { name: new RegExp(demoNoteTitle) })).toBeVisible()
    await pause()

    await page.keyboard.press('Control+K')
    await expect(page.getByLabel('Search commands')).toBeVisible()
    await pause()

    await electronApp.close()

    if (video) {
      const videoPath = await video.path()

      await testInfo.attach('demo-video', {
        path: videoPath,
        contentType: 'video/webm'
      })
    }
  })
})
