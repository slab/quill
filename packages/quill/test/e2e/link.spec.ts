import { expect } from '@playwright/test';
import { test } from './fixtures/index.js';

test('Snow link preview and actions are reachable by keyboard', async ({
  page,
  editorPage,
}) => {
  await editorPage.open();
  await editorPage.setContents([
    { insert: 'Hello', attributes: { link: 'https://example.com' } },
    { insert: '\n' },
  ]);
  await editorPage.root.click();
  await editorPage.moveCursorTo('He_llo');
  const tooltip = page.locator('.ql-tooltip');
  await expect(tooltip).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(tooltip.getByRole('link')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(tooltip.getByRole('button', { name: 'Edit' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tooltip.getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');

  await editorPage.root.press('ArrowRight');
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(tooltip.getByRole('button', { name: 'Remove' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(editorPage.root).toBeFocused();
  await expect(editorPage.root.locator('a')).toHaveCount(0);
  await expect(editorPage.root).toHaveText('Hello');
});
