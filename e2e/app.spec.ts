import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const shot = async (page: Page, testInfo: TestInfo, file: string) => {
  await page.screenshot({ path: testInfo.outputPath(`${file}.png`) })
}
const noOverflow = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
}
test.beforeEach(async ({ context, page }) => {
  // Keep page loads independent of outbound network access.
  await context.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.goto('/')
})

test('desktop deck, editor and two shuffled rounds', async ({ page }, testInfo) => {
  await shot(page, testInfo, 'welcome')
  await button(page, 'Create deck').click()
  await page.getByLabel('Deck name').fill('Everyday')
  await page.getByRole('dialog').getByText('Create deck').click()
  for (const [q, a] of [
    ['雪', 'Snow'],
    ['海', 'Sea'],
  ]) {
    await button(page, 'Add card').click()
    await page.getByLabel('Question').fill(q)
    await page.getByLabel('Front note').fill('例文')
    await page.getByLabel('Answer').fill(a)
    await page.getByLabel('Back note').fill('Reading')
    await page.getByRole('dialog').getByText('Add card', { exact: true }).last().click()
    await expect(button(page, 'Edit ' + q)).toBeVisible()
  }
  await page.getByLabel('Select all').check()
  await button(page, 'Start study (2)').click()
  const questions: string[] = []
  for (let i = 0; i < 4; i++) {
    const q = await page.locator('.study-card h1[lang="ja"]').innerText()
    expect(['雪', '海']).toContain(q)
    questions.push(q)
    await expect(page.getByText('例文')).toBeVisible()
    if (!i) await shot(page, testInfo, 'study')
    await button(page, 'Show answer').click()
    await expect(page.locator('h1')).toHaveText(q === '海' ? 'Sea' : 'Snow')
    await expect(page.getByText('Reading')).toBeVisible()
    await button(page, 'Next card').click()
  }
  expect(questions[0]).not.toEqual(questions[1])
  expect(questions.slice(0, 2)).toEqual(questions.slice(2))
  await button(page, 'Stop study').click()
  await expect(page.getByText('1 session', { exact: true })).toHaveCount(2)
  await button(page, 'Edit 雪').click()
  await page.getByLabel('Question').fill('ゆき')
  await button(page, 'Save changes').click()
  await button(page, 'Edit ゆき').click()
  await button(page, 'Delete card').click()
  await button(page, 'Delete card').click()
  await expect(button(page, 'Edit ゆき')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText('0 selected')).toBeVisible()
})

test('mobile filters, mixed decks, flexible limit and saved preferences', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await shot(page, testInfo, 'mobile')
  await noOverflow(page)
  await button(page, 'Add Vocabulary starter deck').click()
  await button(page, 'New deck').click()
  await button(page, 'Kanji').click()
  await expect(page.getByRole('listitem')).toHaveCount(20)
  await button(page, 'Filters').click()
  await page.getByLabel('Card limit').fill('2')
  await page.getByLabel('Pick randomly').check()
  await shot(page, testInfo, 'filters')
  await button(page, 'Select 2 cards').click()
  await expect(button(page, 'Start study (2)')).toBeEnabled()
  await page.locator('li:not(.checked)').last().getByRole('checkbox').check()
  await button(page, 'Start study (3)').click()
  await button(page, 'Stop study').click()
  await expect(page.getByText('1 session', { exact: true })).toHaveCount(3)
  await noOverflow(page)
  await page.reload()
  await expect(page.getByText('0 selected')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(20)
  await button(page, 'Filters').click()
  await expect(page.getByLabel('Card limit')).toHaveValue('2')
  await expect(page.getByLabel('Pick randomly')).toBeChecked()
  await page.getByLabel('Never seen').uncheck()
  await page.getByLabel('Card limit').fill('0')
  await button(page, 'Select 3 cards').click()
  await shot(page, testInfo, 'list')
  await page.setViewportSize({ width: 1280, height: 900 })
  await shot(page, testInfo, 'desktop')
  await button(page, 'Start study (3)').click()
  await expect(button(page, 'Show answer')).toBeVisible()
  await page.reload()
  await expect(page.getByText('2 sessions', { exact: true })).toHaveCount(3)
})

test('narrow layouts, deck changes, and storage failure recovery', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await shot(page, testInfo, 'tablet')
  await noOverflow(page)
  await page.setViewportSize({ width: 320, height: 630 })
  await noOverflow(page)
  await button(page, 'Add Grammar starter deck').click()
  await expect(page.getByRole('listitem')).toHaveCount(10)
  await page.getByLabel('Select all').check()
  await noOverflow(page)
  await button(page, 'Filters').click()
  await noOverflow(page)
  await button(page, 'Close').click()
  await button(page, 'Settings').click()
  await button(page, 'Manage decks').click()
  await button(page, 'Rename Grammar').click()
  await page.getByLabel('Deck name').fill('JLPT N5')
  await button(page, 'Save changes').click()
  await expect(button(page, 'JLPT N5')).toBeVisible()
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = original
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
  })
  await button(page, 'Start study (10)').click()
  await expect(page.getByText(/Could not save changes/)).toBeVisible()
  await expect(page.getByText('Never seen', { exact: true })).toHaveCount(10)
  await button(page, 'Start study (10)').click()
  await button(page, 'Stop study').click()
  await expect(page.getByText('1 session', { exact: true })).toHaveCount(10)
  await noOverflow(page)
  await shot(page, testInfo, 'narrow')
})

test('CSV download and import with preserved progress, reset across tabs', async ({ page, context }) => {
  await button(page, 'Add Kanji starter deck').click()
  await button(page, 'Export CSV').click()
  const pending = page.waitForEvent('download')
  await button(page, 'Download CSV').click()
  const csv = await readFile(await (await pending).path(), 'utf8')
  expect(csv).toContain('水を飲みます。')
  await page.getByLabel('Select 水', { exact: true }).check()
  await button(page, 'Start study (1)').click()
  await button(page, 'Stop study').click()
  await button(page, 'Import CSV').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({
      name: 'edit.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv.replace('水を飲みます。', '水です。')),
    })
  await expect(page.getByText('0 new · 10 to update')).toBeVisible()
  await button(page, 'Import cards').click()
  await expect(page.getByText('1 session', { exact: true })).toBeVisible()
  await button(page, 'Start study (1)').click()
  await expect(page.getByText('水です。')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/')
  await other.evaluate(() => localStorage.setItem('unrelated', 'keep'))
  await button(other, 'Settings').click()
  await button(other, 'Reset all data').click()
  await button(other, 'Cancel').click()
  await expect(other.getByText('2 sessions')).toBeVisible()
  await button(other, 'Settings').click()
  await button(other, 'Reset all data').click()
  const backupDownload = other.waitForEvent('download')
  await other.getByRole('dialog').getByRole('button', { name: 'Export CSV' }).click()
  const backup = await readFile(await (await backupDownload).path())
  await button(other, 'Delete all data').click()
  await expect(button(page, 'Create deck')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Create deck')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('unrelated'))).toBe('keep')
  await button(page, 'Import CSV').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'backup.csv', mimeType: 'text/csv', buffer: backup })
  await button(page, 'Import cards').click()
  await expect(page.getByRole('listitem')).toHaveCount(10)
  await expect(page.getByText('2 sessions', { exact: true })).toBeVisible()
})
