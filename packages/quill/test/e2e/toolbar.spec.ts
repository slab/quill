import { expect } from '@playwright/test';
import { test } from './fixtures/index.js';

test('Snow marks pressed buttons without moving their icons', async ({
  page,
  editorPage,
}) => {
  await editorPage.open();
  await editorPage.setContents([{ insert: 'Quill' }]);
  await editorPage.setSelection(0, 5);
  const bold = page.locator('.ql-toolbar button.ql-bold');
  const icon = bold.locator('svg');
  const initial = await icon.boundingBox();
  const marker = () =>
    bold.evaluate(
      (button) => getComputedStyle(button, '::after').borderBottomStyle,
    );

  await bold.hover();
  expect(await marker()).toBe('none');
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  expect(await marker()).toBe('solid');
  expect(await icon.boundingBox()).toEqual(initial);

  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  expect(await marker()).toBe('none');
});
