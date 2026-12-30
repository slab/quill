import { expect } from '@playwright/test';
import { test } from './fixtures/index.js';
import { isMac, sleep } from './utils/index.js';

const listTypes = ['bullet', 'checked'];

test.describe('list', () => {
  test.beforeEach(async ({ editorPage }) => {
    await editorPage.open();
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

  test('mixed-direction list items reserve space on their own start side', async ({
    editorPage,
  }) => {
    await editorPage.root.evaluate((editor) => {
      editor.style.fontSize = '16px';
    });
    await editorPage.setContents([
      { insert: 'Item one' },
      { insert: '\n', attributes: { list: 'ordered' } },
      { insert: 'البند الثاني' },
      {
        insert: '\n',
        attributes: { list: 'ordered', direction: 'rtl', align: 'right' },
      },
      { insert: 'Item three' },
      { insert: '\n', attributes: { list: 'ordered', indent: 1 } },
      { insert: 'البند الرابع' },
      {
        insert: '\n',
        attributes: {
          list: 'ordered',
          direction: 'rtl',
          align: 'right',
          indent: 1,
        },
      },
    ]);

    const insets = await editorPage.root
      .locator('ol > li')
      .evaluateAll((items) => {
        return items.map((item) => {
          const list = item.parentElement!.getBoundingClientRect();
          const bounds = item.getBoundingClientRect();
          const { paddingLeft, paddingRight } = getComputedStyle(item);
          return [
            bounds.left + parseFloat(paddingLeft) - list.left,
            list.right - bounds.right + parseFloat(paddingRight),
          ];
        });
      });

    expect(await editorPage.root.locator('ol').count()).toBe(1);
    expect(insets).toEqual([
      [48, 0],
      [0, 48],
      [96, 0],
      [0, 96],
    ]);
  });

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
