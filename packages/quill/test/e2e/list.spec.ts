import { expect } from '@playwright/test';
import { test } from './fixtures/index.js';
import { isMac, sleep } from './utils/index.js';

const listTypes = ['bullet', 'checked'];

test.describe('list', () => {
  test.beforeEach(async ({ editorPage }) => {
    await editorPage.open();
  });

  test('Tab moves past the editor with list text selected', async ({
    page,
    editorPage,
  }) => {
    const contents = [
      { insert: 'list item' },
      { insert: '\n', attributes: { list: 'ordered' } },
    ];
    await editorPage.setContents(contents);
    await page.locator('#editor').evaluate((editor) => {
      const button = document.createElement('button');
      button.textContent = 'After editor';
      editor.after(button);
    });
    await editorPage.setSelection(1, 0);
    await page.keyboard.press('Shift+ArrowRight');
    expect(await editorPage.getSelection()).toEqual({ index: 1, length: 1 });

    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'After editor' }),
    ).toBeFocused();
    expect(await editorPage.getContents()).toEqual(contents);
  });

  test('Shift+Tab reaches the toolbar with list text selected', async ({
    page,
    editorPage,
  }) => {
    const firstItem = 'first item';
    const contents = [
      { insert: firstItem },
      { insert: '\n', attributes: { list: 'bullet' } },
      { insert: 'nested item' },
      { insert: '\n', attributes: { list: 'bullet', indent: 1 } },
    ];
    await editorPage.setContents(contents);
    const index = firstItem.length + 2;
    await editorPage.setSelection(index, 0);
    await page.keyboard.press('Shift+ArrowRight');
    expect(await editorPage.getSelection()).toEqual({ index, length: 1 });

    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('button.ql-clean')).toBeFocused();
    expect(await editorPage.getContents()).toEqual(contents);
  });

  test('Tab and Shift+Tab still indent and outdent at the start of a list item', async ({
    page,
    editorPage,
  }) => {
    const firstItem = 'first item';
    const contents = [
      { insert: firstItem },
      { insert: '\n', attributes: { list: 'bullet' } },
      { insert: 'second item' },
      { insert: '\n', attributes: { list: 'bullet' } },
    ];
    await editorPage.setContents(contents);
    await editorPage.setSelection(firstItem.length + 1, 0);

    await page.keyboard.press('Tab');
    expect(await editorPage.getContents()).toEqual([
      ...contents.slice(0, -1),
      { insert: '\n', attributes: { list: 'bullet', indent: 1 } },
    ]);
    await page.keyboard.press('Shift+Tab');
    expect(await editorPage.getContents()).toEqual(contents);
    await expect(editorPage.root).toBeFocused();
  });

  for (const list of listTypes) {
    test.describe(`navigation with shortcuts ${list}`, () => {
      test('jump to line start', async ({ editorPage }) => {
        await editorPage.setContents([
          { insert: 'item 1' },
          { insert: '\n', attributes: { list } },
        ]);

        await editorPage.root.click(); // required by Firefox
        await editorPage.moveCursorAfterText('item 1');
        await editorPage.root.press(isMac ? `Meta+ArrowLeft` : 'Home');
        await sleep(500); // internal(uiNode): wait for selectionchange to fire

        expect(await editorPage.getSelection()).toEqual({
          index: 0,
          length: 0,
        });

        await sleep(500); // internal(uiNode): wait for selectionchange to fire
        await editorPage.root.pressSequentially('start ');
        expect(await editorPage.getContents()).toEqual([
          { insert: 'start item 1' },
          { insert: '\n', attributes: { list } },
        ]);
      });

      test.describe('navigation with left/right arrow keys', () => {
        test('move to previous/next line', async ({ page, editorPage }) => {
          const firstLine = 'first line';
          await editorPage.setContents([
            { insert: firstLine },
            { insert: '\n', attributes: { list } },
            { insert: 'second line' },
            { insert: '\n', attributes: { list } },
          ]);

          await editorPage.setSelection(firstLine.length + 2, 0);
          await page.keyboard.press('ArrowLeft');
          await page.keyboard.press('ArrowLeft');
          expect(await editorPage.getSelection()).toEqual({
            index: firstLine.length,
            length: 0,
          });
          await page.keyboard.press('ArrowRight');
          await sleep(500); // internal(uiNode): wait for selectionchange to fire
          await page.keyboard.press('ArrowRight');
          expect(await editorPage.getSelection()).toEqual({
            index: firstLine.length + 2,
            length: 0,
          });
        });

        test('RTL support', async ({ page, editorPage }) => {
          const firstLine = 'اللغة العربية';
          await editorPage.setContents([
            { insert: firstLine },
            { insert: '\n', attributes: { list, direction: 'rtl' } },
            { insert: 'توحيد اللهجات العربية' },
            { insert: '\n', attributes: { list, direction: 'rtl' } },
          ]);

          await editorPage.setSelection(firstLine.length + 2, 0);
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('ArrowRight');
          expect(await editorPage.getSelection()).toEqual({
            index: firstLine.length,
            length: 0,
          });
          await page.keyboard.press('ArrowLeft');
          await sleep(500); // internal(uiNode): wait for selectionchange to fire
          await page.keyboard.press('ArrowLeft');
          expect(await editorPage.getSelection()).toEqual({
            index: firstLine.length + 2,
            length: 0,
          });
        });

        test('extend selection to previous/next line', async ({
          page,
          editorPage,
        }) => {
          await editorPage.setContents([
            { insert: 'first line' },
            { insert: '\n', attributes: { list } },
            { insert: 'second line' },
            { insert: '\n', attributes: { list } },
          ]);

          await editorPage.moveCursorTo('s_econd');
          await page.keyboard.press('Shift+ArrowLeft');
          await page.keyboard.press('Shift+ArrowLeft');
          await page.keyboard.type('a');
          expect(await editorPage.getContents()).toEqual([
            { insert: 'first lineaecond line' },
            { insert: '\n', attributes: { list } },
          ]);
        });
      });

      // https://github.com/slab/quill/issues/3837
      test('typing at beginning with IME', async ({
        editorPage,
        composition,
      }) => {
        await editorPage.setContents([
          { insert: 'item 1' },
          { insert: '\n', attributes: { list } },
          { insert: '' },
          { insert: '\n', attributes: { list } },
        ]);

        await editorPage.setSelection(7, 0);
        await editorPage.typeWordWithIME(composition, '我');
        expect(await editorPage.getContents()).toEqual([
          { insert: 'item 1' },
          { insert: '\n', attributes: { list } },
          { insert: '我' },
          { insert: '\n', attributes: { list } },
        ]);
      });

      test('typing in an empty editor with IME and press Backspace', async ({
        page,
        editorPage,
        composition,
      }) => {
        await editorPage.setContents([{ insert: '\n' }]);

        await editorPage.setSelection(9, 0);
        await editorPage.typeWordWithIME(composition, '我');
        await page.keyboard.press('Backspace');
        expect(await editorPage.getContents()).toEqual([{ insert: '\n' }]);
      });
    });
  }

  test('checklist is checkable', async ({ editorPage, page }) => {
    await editorPage.setContents([
      { insert: 'item 1' },
      { insert: '\n', attributes: { list: 'unchecked' } },
    ]);

    await editorPage.setSelection(7, 0);
    const rect = await editorPage.root.locator('li').evaluate((element) => {
      return element.getBoundingClientRect();
    });
    await page.mouse.click(rect.left + 5, rect.top + 5);
    expect(await editorPage.getContents()).toEqual([
      { insert: 'item 1' },
      { insert: '\n', attributes: { list: 'checked' } },
    ]);
    await page.mouse.click(rect.left + 5, rect.top + 5);
    expect(await editorPage.getContents()).toEqual([
      { insert: 'item 1' },
      { insert: '\n', attributes: { list: 'unchecked' } },
    ]);
  });
});
