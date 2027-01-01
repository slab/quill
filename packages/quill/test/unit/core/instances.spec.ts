import { expect, test, vi } from 'vitest';
import Quill from '../../../src/core.js';

test('dispatches to a single editor without searching the document', () => {
  const container = document.body.appendChild(document.createElement('div'));
  const quill = new Quill(container);
  const listener = vi.fn();
  quill.emitter.listenDOM('click', document.body, listener);

  const query = vi.spyOn(document, 'querySelectorAll');
  try {
    document.body.click();
    container.classList.remove('ql-container');
    document.body.click();
    container.classList.add('ql-container');
    container.remove();
    document.body.click();
    document.body.append(container);
    document.body.click();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(query).not.toHaveBeenCalledWith('.ql-container');
  } finally {
    query.mockRestore();
  }
});
