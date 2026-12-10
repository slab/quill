import Delta from 'quill-delta';
import { describe, expect, test, vi } from 'vitest';
import Quill from '../../../src/core.js';
import Formula from '../../../src/formats/formula.js';
import Video from '../../../src/formats/video.js';
import { createRegistry } from '../__helpers__/factory.js';

function createQuill(contents: Delta) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const quill = new Quill(container, {
    registry: createRegistry([Formula, Video]),
  });
  quill.setContents(contents);
  return quill;
}

function parse(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

describe('semantic HTML export', () => {
  test('round-trips a video URL with punctuation as one link', () => {
    const source = '#clip?title="Demo"&chapter=2';
    const quill = createQuill(
      new Delta().insert({ video: source }).insert('\n'),
    );
    const fragment = parse(quill.getSemanticHTML());
    const link = fragment.querySelector('a');

    expect(fragment.querySelectorAll('a')).toHaveLength(1);
    expect(link?.getAttributeNames()).toEqual(['href']);
    expect(link?.getAttribute('href')).toBe(source);
    expect(link?.textContent).toBe(source);
    expect(link?.childElementCount).toBe(0);
  });

  test('applies the video link protocol policy on export', () => {
    const quill = createQuill(
      new Delta().insert({ video: '#clip' }).insert('\n'),
    );
    quill.root.querySelector('iframe')?.setAttribute('src', 'about:srcdoc');

    const link = parse(quill.getSemanticHTML()).querySelector('a');
    expect(link?.getAttribute('href')).toBe('about:blank');
  });

  test('preserves formula punctuation as text in a selection', () => {
    vi.stubGlobal('katex', { render: vi.fn() });
    try {
      const formula = '0 < x & x > 1';
      const quill = createQuill(
        new Delta().insert('prefix ').insert({ formula }).insert(' suffix\n'),
      );
      const fragment = parse(quill.getSemanticHTML(7, 1));

      expect(fragment.childElementCount).toBe(1);
      expect(fragment.firstElementChild?.localName).toBe('span');
      expect(fragment.firstElementChild?.childElementCount).toBe(0);
      expect(fragment.textContent).toBe(formula);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
