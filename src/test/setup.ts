import { afterEach, vi } from 'vitest';

// jsdom does not implement scrolling APIs used by the store.
Object.defineProperty(window, 'scrollTo', { value: vi.fn(), writable: true });
Object.defineProperty(Element.prototype, 'scrollIntoView', { value: vi.fn(), writable: true });

afterEach(() => {
  window.localStorage.clear();
});
