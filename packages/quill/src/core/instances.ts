import type Quill from '../core.js';

const instances = new WeakMap<Node, Quill>();
let singleContainer: WeakRef<HTMLElement> | undefined;
let needsQuery = false;

export function register(container: HTMLElement, quill: Quill) {
  if (!needsQuery && !instances.has(container)) {
    // Once two containers exist, either could be reattached at any time.
    // Leave their order and lifetime to the document.
    if (typeof WeakRef === 'undefined' || singleContainer?.deref()) {
      needsQuery = true;
    } else {
      singleContainer = new WeakRef(container);
    }
  }
  instances.set(container, quill);
}

export function getContainers() {
  if (needsQuery) return Array.from(document.querySelectorAll('.ql-container'));
  const container = singleContainer?.deref();
  return container &&
    document.contains(container) &&
    container.matches('.ql-container')
    ? [container]
    : [];
}

export default instances;
