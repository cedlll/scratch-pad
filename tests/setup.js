/**
 * Vitest global setup
 *
 * Runs in the jsdom environment before each test file. Individual tests may
 * override `global.window` (e.g. to stub DOMPurify), so keep this minimal.
 */

import { expect } from 'vitest';

// Guarantee a DOM `document` is available for modules that build nodes
// (e.g. the markdown parser's escapeHtml helper) even if a test reassigns
// `global.window`.
if (typeof global.document === 'undefined' && typeof window !== 'undefined') {
  global.document = window.document;
}

export { expect };
