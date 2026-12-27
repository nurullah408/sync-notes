import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
    cleanup();
});

// jsdom lacks the layout APIs Radix menus and popovers call when they open.
class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub;
const elementStubs = {
    scrollIntoView: () => {},
    hasPointerCapture: () => false,
    releasePointerCapture: () => {},
};
// Lexical measures the caret to place its menus.
if (!("getBoundingClientRect" in Range.prototype)) {
    Object.defineProperty(Range.prototype, "getBoundingClientRect", {
        value: () => new DOMRect(),
        configurable: true,
        writable: true,
    });
}
for (const [name, value] of Object.entries(elementStubs)) {
    if (!(name in Element.prototype)) {
        Object.defineProperty(Element.prototype, name, {
            value,
            configurable: true,
            writable: true,
        });
    }
}
