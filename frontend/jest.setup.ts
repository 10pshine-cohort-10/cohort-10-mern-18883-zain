import { TextDecoder, TextEncoder } from "node:util";
import "@testing-library/jest-dom";

Object.assign(globalThis, { TextDecoder, TextEncoder });

Object.defineProperty(document, "elementFromPoint", {
  value: () => document.querySelector('[contenteditable="true"]'),
});
Object.defineProperty(Range.prototype, "getClientRects", {
  value: () => [],
});
Object.defineProperty(Range.prototype, "getBoundingClientRect", {
  value: () => ({
    bottom: 0,
    height: 0,
    left: 0,
    right: 0,
    top: 0,
    width: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  }),
});
