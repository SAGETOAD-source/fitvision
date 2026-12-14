import "@testing-library/jest-dom/vitest";
import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

declare module "vitest" {
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>
    extends TestingLibraryMatchers<T, R> {}
}

// The camera permission tests temporarily substitute the whole navigator.
Object.defineProperty(globalThis, "navigator", {
  value: globalThis.navigator,
  configurable: true,
  writable: true,
});
