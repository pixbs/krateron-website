import AxeBuilder from '@axe-core/playwright'

import en from '../../src/i18n/en'
import { asAdmin } from './content'
import { expect, PATIENCE, test } from './visitor'

test.use({ viewport: { width: 390, height: 844 } })

test('the questionnaire is filled by keyboard and sent, and nothing of the sender is kept', async ({
  baseURL,
  page,
}) => {
  await page.goto('/en/survey')
  await page.waitForTimeout(PATIENCE)
  const mark = `Written by a test at ${Date.now()}`
  const focused = page.locator(':focus')
  // Tab goes from question to question: in each the first choice, or a few words, until the button.
  for (let step = 0; step < 80; step++) {
    await page.keyboard.press('Tab')
    const { kind, open } = await focused.evaluate((one: HTMLInputElement) => ({
      kind: one.type,
      open: !document.querySelector(`[name="${one.name}"]:checked`),
    }))
    if (kind === 'submit') break
    if (kind === 'textarea') await page.keyboard.type(mark)
    if (['radio', 'checkbox'].includes(kind) && open) await page.keyboard.press('Space')
    if (kind === 'range') await page.keyboard.press('ArrowRight')
  }
  await expect(focused).toHaveText(en.form.send)
  const form = page.locator('form')
  const questions = await form
    .getByRole('radiogroup')
    .or(form.getByRole('group'))
    .or(form.getByRole('textbox'))
    .or(form.getByRole('slider'))
    .count()
  expect(questions).toBeGreaterThan(5)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Thank you! Your answers help')).toBeVisible()
  await expect(form).toHaveCount(0)

  const api = await asAdmin(baseURL!)
  const found = await api.get(
    `/api/form-submissions?depth=0&where[submissionData.value][equals]=${encodeURIComponent(mark)}`,
  )
  const { docs } = await found.json()
  expect(docs).toHaveLength(1)
  const [{ id, day, submissionData, ...rest }] = docs
  await api.delete(`/api/form-submissions/${id}`)
  await api.dispose()
  // The form, the language and the day, always at noon: no time, no address, no device.
  expect(rest).toEqual({ form: expect.any(Number), language: 'en' })
  expect(day).toMatch(/T12:00:00\.000Z$/)
  expect(submissionData).toHaveLength(questions)
  for (const answer of submissionData)
    expect(Object.keys(answer).sort()).toEqual(['field', 'id', 'value'])
  // A slider sends the value of its step, as a radio button does.
  expect(submissionData).toContainEqual(
    expect.objectContaining({ field: 'progress', value: 'no planet yet' }),
  )
})

test('a slider is tapped, moved by the keyboard and cleared, and then sends nothing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/en/survey')
  const slider = page.getByRole('slider', { name: 'How far have you come?' })
  const says = (words: string) => expect(slider).toHaveAttribute('aria-valuetext', words)
  await says(en.form.choose)
  await expect(slider).toHaveValue('0')
  const words = page.locator('.field', { has: slider }).locator('.range__words > [data-on]')

  // The middle of the third step and of the cross, as the drawing has them.
  const steps = page.locator('.field', { has: slider }).locator('.range__step')
  const middle = async (at: number) => {
    const [step, whole] = [await steps.nth(at).boundingBox(), await slider.boundingBox()]
    return { x: step!.x + step!.width / 2 - whole!.x, y: whole!.height / 2 }
  }
  await slider.click({ position: await middle(3) })
  await says('One solar system')
  await expect(words).toHaveText('One solar system')
  await expect(words).toBeVisible()
  await slider.press('ArrowRight')
  await says('Several solar systems')
  await slider.press('End')
  await says('All planets')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
  await slider.click({ position: await middle(0) })
  await says(en.form.choose)

  // Safari on a phone tells of a tap beside the handle, and does not move the slider itself.
  await slider.evaluate(
    (one, x) => {
      const clientX = one.getBoundingClientRect().left + x
      one.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX }))
    },
    (await middle(2)).x,
  )
  await says('A few planets')
  await slider.press('Home')
  await says(en.form.choose)

  await page.waitForTimeout(PATIENCE)
  await page.getByRole('button', { name: en.form.send }).click()
  await expect(page.getByRole('status')).toHaveText(en.form.empty)
})

test('a questionnaire sent empty is answered kindly and stays open', async ({ page }) => {
  await page.goto('/en/survey')
  await page.waitForTimeout(PATIENCE)
  await page.getByRole('button', { name: en.form.send }).click()
  await expect(page.getByRole('status')).toHaveText(en.form.empty)
  await expect(page.locator('form')).toBeVisible()
})
