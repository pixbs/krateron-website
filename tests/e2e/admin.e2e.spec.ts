import { expect, test } from '@playwright/test'

test('the first admin signs in and opens a page', async ({ page }) => {
  await page.goto('/admin/login')
  await page.fill('#field-email', process.env.ADMIN_EMAIL!)
  await page.fill('#field-password', process.env.ADMIN_PASSWORD!)
  await page.click('button[type="submit"]')
  await page.waitForURL('/admin')
  await page.goto('/admin/collections/pages?search=Krateron')
  await page.getByRole('link', { name: 'Krateron', exact: true }).first().click()
  await expect(page.locator('#field-title')).toHaveValue('Krateron')
})
