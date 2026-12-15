import { expect } from '@playwright/test';
import { test } from './fixtures/index.js';

for (const width of [240, 320]) {
  test(`Snow link controls reflow at ${width}px`, async ({
    page,
    editorPage,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await editorPage.open();
    await editorPage.setContents([{ insert: 'Quill' }]);
    await editorPage.setSelection(0, 5);
    await page.locator('.ql-toolbar .ql-link').click();

    const tooltip = page.locator('.ql-tooltip');
    const action = tooltip.locator('.ql-action');
    const input = tooltip.locator('input');
    const remove = tooltip.locator('.ql-remove');
    const url = `https://example.com/${'x'.repeat(80)}`;
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect(action).toBeInViewport({ ratio: 1 });
    await input.fill(url);
    await action.click();

    const link = editorPage.root.locator('a');
    await expect(link).toHaveAttribute('href', url);
    await link.click();
    const preview = tooltip.locator('.ql-preview');
    await expect(preview).toHaveText(url);
    expect(
      await preview.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(action).toBeInViewport({ ratio: 1 });
    await expect(remove).toBeInViewport({ ratio: 1 });
    await action.click();
    await expect(input).toHaveValue(url);
    await input.fill(`${url}/edited`);
    await action.click();
    await expect(link).toHaveAttribute('href', `${url}/edited`);

    await link.click();
    await remove.click();
    await expect(link).toHaveCount(0);
  });
}
