/**
 * HTML → Markdown serializer
 *
 * Converts the editor's contentEditable HTML back into markdown, preserving
 * headings, lists, todos, blockquotes, code blocks, horizontal rules, and
 * inline formatting (bold, italic, inline code, links). This is the inverse of
 * parseMarkdownToHTML — exporting `innerText` alone would drop all formatting.
 */

/**
 * Serialize the inline (child node) content of an element to markdown.
 * @param {Node} node - Element whose children should be serialized
 * @returns {string}
 */
function serializeInline(node) {
  let out = '';
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3 /* TEXT_NODE */) {
      out += child.textContent;
      return;
    }
    if (child.nodeType !== 1 /* ELEMENT_NODE */) {
      return;
    }
    switch (child.tagName) {
      case 'BR':
        out += '\n';
        break;
      case 'STRONG':
      case 'B':
        out += `**${serializeInline(child)}**`;
        break;
      case 'EM':
      case 'I':
        out += `*${serializeInline(child)}*`;
        break;
      case 'CODE':
        out += `\`${child.textContent}\``;
        break;
      case 'A': {
        const href = child.getAttribute('href') || '';
        out += `[${serializeInline(child)}](${href})`;
        break;
      }
      default:
        out += serializeInline(child);
    }
  });
  return out;
}

/**
 * Serialize a single block-level element, pushing one or more markdown lines.
 * @param {Element} el
 * @param {string[]} lines
 */
function serializeBlock(el, lines) {
  const tag = el.tagName;

  if (tag === 'H1') { lines.push(`# ${serializeInline(el).trim()}`); return; }
  if (tag === 'H2') { lines.push(`## ${serializeInline(el).trim()}`); return; }
  if (tag === 'H3') { lines.push(`### ${serializeInline(el).trim()}`); return; }
  if (tag === 'HR') { lines.push('---'); return; }

  if (tag === 'UL') {
    el.querySelectorAll(':scope > li').forEach((li) => {
      lines.push(`- ${serializeInline(li).trim()}`);
    });
    return;
  }

  if (tag === 'OL') {
    let n = 1;
    el.querySelectorAll(':scope > li').forEach((li) => {
      lines.push(`${n}. ${serializeInline(li).trim()}`);
      n++;
    });
    return;
  }

  if (tag === 'BLOCKQUOTE') {
    serializeInline(el).split('\n').forEach((l) => lines.push(`> ${l}`.trimEnd()));
    return;
  }

  if (tag === 'PRE') {
    const codeEl = el.querySelector('code');
    const codeText = (codeEl ? codeEl.textContent : el.textContent) || '';
    let lang = '';
    if (codeEl) {
      const match = (codeEl.getAttribute('class') || '').match(/language-(\S+)/);
      if (match) { lang = match[1]; }
    }
    lines.push('```' + lang);
    codeText.replace(/\n$/, '').split('\n').forEach((l) => lines.push(l));
    lines.push('```');
    return;
  }

  // Todo item: <div class="todo-item"><input type="checkbox"><span class="todo-text">…</span></div>
  if (el.classList && el.classList.contains('todo-item')) {
    const checkbox = el.querySelector('input[type="checkbox"]');
    const checked = !!checkbox && (checkbox.checked || checkbox.hasAttribute('checked'));
    const textSpan = el.querySelector('.todo-text');
    const text = (textSpan ? serializeInline(textSpan) : serializeInline(el)).trim();
    lines.push(`- [${checked ? 'x' : ' '}] ${text}`);
    return;
  }

  // Plain block (DIV, P). May contain <br>, producing multiple lines; an empty
  // block (just <br>) becomes a single blank line.
  const text = serializeInline(el);
  if (!text.trim()) {
    lines.push('');
    return;
  }
  text.split('\n').forEach((l) => lines.push(l));
}

/**
 * Convert editor HTML to a markdown string.
 * @param {Element} editor - The contentEditable editor element
 * @returns {string} - Markdown text (trailing newline included)
 */
export function serializeToMarkdown(editor) {
  const lines = [];
  editor.childNodes.forEach((node) => {
    if (node.nodeType === 3 /* TEXT_NODE */) {
      if (node.textContent.trim()) { lines.push(node.textContent); }
      return;
    }
    if (node.nodeType !== 1 /* ELEMENT_NODE */) {
      return;
    }
    serializeBlock(node, lines);
  });

  // Collapse 3+ blank lines to at most one, trim edges, end with a newline.
  const md = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return md ? md + '\n' : '';
}
