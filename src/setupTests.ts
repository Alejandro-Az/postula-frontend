import '@testing-library/jest-dom';

// motion/react uses IntersectionObserver — polyfill for jsdom
globalThis.IntersectionObserver = class IntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  root = null
  rootMargin = ''
  thresholds = []
  takeRecords() { return [] }
} as unknown as typeof IntersectionObserver
