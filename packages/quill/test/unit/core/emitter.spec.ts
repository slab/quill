import { describe, expect, test } from 'vitest';
import Emitter from '../../../src/core/emitter.js';
import Quill from '../../../src/core.js';

describe('emitter', () => {
  test('emit and on', () => {
    const emitter = new Emitter();

    let received: unknown;
    emitter.on('abc', (data) => {
      received = data;
    });
    emitter.emit('abc', { hello: 'world' });

    expect(received).toEqual({ hello: 'world' });
  });

  test('listenDOM', () => {
    const quill = new Quill(document.createElement('div'));
    document.body.appendChild(quill.container);

    let calls = 0;
    quill.emitter.listenDOM('click', document.body, () => {
      calls += 1;
    });

    document.body.click();
    expect(calls).toEqual(1);

    quill.container.remove();
    document.body.click();
    expect(calls).toEqual(1);

    document.body.appendChild(quill.container);
    document.body.click();
    expect(calls).toEqual(2);
  });

  test('uses a snapshot in document order when listeners move editors', () => {
    const last = new Quill(document.createElement('div'));
    const first = new Quill(document.createElement('div'));
    const added = new Quill(document.createElement('div'));
    document.body.append(first.container, last.container);

    const calls: string[] = [];
    first.emitter.listenDOM('click', document.body, () => {
      calls.push('first');
      last.container.replaceWith(added.container);
    });
    last.emitter.listenDOM('click', document.body, () => calls.push('last'));
    added.emitter.listenDOM('click', document.body, () => calls.push('added'));

    document.body.click();
    expect(calls).toEqual(['first', 'last']);
    document.body.click();
    expect(calls).toEqual(['first', 'last', 'first', 'added']);
  });
});
