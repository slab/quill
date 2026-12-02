import type { Matchers } from 'vitest';

interface CustomMatchers<R = unknown> {
  toEqualHTML(html: string, options?: { ignoreAttrs?: string[] }): R;
}

declare module 'vitest' {
  interface Matchers<
    R extends void | Promise<void> = void | Promise<void>,
    T = unknown,
  > extends CustomMatchers<R> {}
}
