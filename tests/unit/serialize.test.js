/**
 * Unit tests for the HTML → Markdown serializer
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import { serializeToMarkdown } from '../../src/utils/serialize.js';
import { parseMarkdownToHTML } from '../../src/utils/markdown.js';

/** Build an editor element from an HTML string. */
function editorFrom(html) {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
}

/** Build an editor by round-tripping markdown through the parser. */
function editorFromMarkdown(md) {
  return editorFrom(parseMarkdownToHTML(md));
}

describe('serializeToMarkdown', () => {
  it('serializes headings', () => {
    expect(serializeToMarkdown(editorFrom('<h1>Title</h1>'))).toBe('# Title\n');
    expect(serializeToMarkdown(editorFrom('<h2>Sub</h2>'))).toBe('## Sub\n');
    expect(serializeToMarkdown(editorFrom('<h3>Small</h3>'))).toBe('### Small\n');
  });

  it('serializes inline formatting', () => {
    const html = '<div><strong>bold</strong> and <em>italic</em> and <code>code</code></div>';
    expect(serializeToMarkdown(editorFrom(html))).toBe('**bold** and *italic* and `code`\n');
  });

  it('serializes links with their href', () => {
    const html = '<div><a href="https://example.com">site</a></div>';
    expect(serializeToMarkdown(editorFrom(html))).toBe('[site](https://example.com)\n');
  });

  it('serializes unordered and ordered lists', () => {
    expect(serializeToMarkdown(editorFrom('<ul><li>a</li><li>b</li></ul>'))).toBe('- a\n- b\n');
    expect(serializeToMarkdown(editorFrom('<ol><li>a</li><li>b</li></ol>'))).toBe('1. a\n2. b\n');
  });

  it('serializes todo items with checked state', () => {
    const html =
      '<div class="todo-item"><input type="checkbox"><span class="todo-text">open</span></div>' +
      '<div class="todo-item checked"><input type="checkbox" checked><span class="todo-text">done</span></div>';
    expect(serializeToMarkdown(editorFrom(html))).toBe('- [ ] open\n- [x] done\n');
  });

  it('serializes blockquotes and horizontal rules', () => {
    expect(serializeToMarkdown(editorFrom('<blockquote>quote</blockquote>'))).toBe('> quote\n');
    expect(serializeToMarkdown(editorFrom('<hr>'))).toBe('---\n');
  });

  it('serializes fenced code blocks with language', () => {
    const html = '<pre><code class="language-js">const x = 1;</code></pre>';
    expect(serializeToMarkdown(editorFrom(html))).toBe('```js\nconst x = 1;\n```\n');
  });

  it('round-trips a representative document', () => {
    const md = [
      '# Heading',
      '',
      'Some **bold** and *italic* text.',
      '',
      '- one',
      '- two',
      '',
      '- [ ] todo',
      '- [x] done',
      '',
      '> a quote',
      '',
      '[link](https://example.com)',
    ].join('\n');

    const out = serializeToMarkdown(editorFromMarkdown(md));
    expect(out.trim()).toBe(md.trim());
  });
});
