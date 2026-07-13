/**
 * DOM-based editing primitives — standards-based replacements for the
 * deprecated document.execCommand.
 *
 * Each function operates on the current window Selection within a given
 * contentEditable `editor` element. They intentionally do NOT touch the
 * browser's native undo stack; undo/redo is handled by ./undo.js.
 */

/** Walk up from a node to the editor's direct child block, or null. */
function topBlock(editor, node) {
  let block = node && node.nodeType === Node.TEXT_NODE ? node.parentNode : node;
  while (block && block !== editor && block.parentNode !== editor) {
    block = block.parentNode;
  }
  return block && block !== editor ? block : null;
}

/** Ensure a block has a caret target: give a genuinely-empty block a <br>. */
function ensureCaretTarget(el) {
  if (!el.textContent.trim() && !el.querySelector('br, hr, img, input')) {
    el.innerHTML = '<br>';
  }
}

/** Collapse the selection to the end of an element's contents. */
function placeCaretAtEnd(el) {
  const sel = window.getSelection();
  if (!sel) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Insert plain text at the caret, replacing any selected content. Newlines
 * become <br> elements (matching the old insertText behaviour for pastes).
 */
export function insertTextAtCaret(text) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return;
  }
  const range = sel.getRangeAt(0);
  range.deleteContents();

  const frag = document.createDocumentFragment();
  String(text).split('\n').forEach((part, i) => {
    if (i > 0) {
      frag.appendChild(document.createElement('br'));
    }
    frag.appendChild(document.createTextNode(part));
  });

  const lastNode = frag.lastChild;
  range.insertNode(frag);
  if (lastNode) {
    range.setStartAfter(lastNode);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

/** Insert a DOM node at the caret, replacing any selected content. */
export function insertNodeAtCaret(node) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return;
  }
  const range = sel.getRangeAt(0);
  range.deleteContents();
  range.insertNode(node);
  range.setStartAfter(node);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Delete a specific character range within a text node and place the caret there. */
export function deleteRange(node, startOffset, endOffset) {
  const range = document.createRange();
  range.setStart(node, startOffset);
  range.setEnd(node, endOffset);
  range.deleteContents();
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range); // deleteContents leaves the range collapsed at the cut point
}

/** Convert the caret's block into a heading/blockquote (formatBlock replacement). */
export function formatBlock(editor, tag) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return;
  }
  const block = topBlock(editor, sel.getRangeAt(0).startContainer);
  if (!block) {
    return;
  }
  const el = document.createElement(tag);
  while (block.firstChild) {
    el.appendChild(block.firstChild);
  }
  ensureCaretTarget(el);
  block.replaceWith(el);
  placeCaretAtEnd(el);
}

/** Convert the caret's block into a single-item list (insert*List replacement). */
export function setList(editor, listTag) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return;
  }
  const block = topBlock(editor, sel.getRangeAt(0).startContainer);
  if (!block) {
    return;
  }
  const list = document.createElement(listTag);
  const li = document.createElement('li');
  while (block.firstChild) {
    li.appendChild(block.firstChild);
  }
  ensureCaretTarget(li);
  list.appendChild(li);
  block.replaceWith(list);
  placeCaretAtEnd(li);
}

/**
 * Turn the caret's list item back into a plain <div>, splitting the list around
 * it if needed (the toggle-off half of insert*List). Returns true if it acted.
 */
export function outdentListItem(editor) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return false;
  }
  const node = sel.getRangeAt(0).startContainer;
  const startEl = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  const li = startEl && startEl.closest ? startEl.closest('li') : null;
  if (!li || !editor.contains(li)) {
    return false;
  }
  const list = li.parentElement;
  if (!list || (list.tagName !== 'UL' && list.tagName !== 'OL')) {
    return false;
  }

  const div = document.createElement('div');
  while (li.firstChild) {
    div.appendChild(li.firstChild);
  }
  ensureCaretTarget(div);

  const before = [];
  const after = [];
  let seen = false;
  Array.from(list.children).forEach((child) => {
    if (child === li) {
      seen = true;
      return;
    }
    (seen ? after : before).push(child);
  });

  const frag = document.createDocumentFragment();
  if (before.length) {
    const pre = document.createElement(list.tagName);
    before.forEach((c) => pre.appendChild(c));
    frag.appendChild(pre);
  }
  frag.appendChild(div);
  if (after.length) {
    const post = document.createElement(list.tagName);
    after.forEach((c) => post.appendChild(c));
    frag.appendChild(post);
  }
  list.replaceWith(frag);

  const range = document.createRange();
  range.setStart(div, 0);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
  return true;
}

/** Insert a horizontal rule followed by an empty paragraph (insertHTML replacement). */
export function insertDivider(editor) {
  const sel = window.getSelection();
  if (!sel.rangeCount) {
    return;
  }
  const block = topBlock(editor, sel.getRangeAt(0).startContainer);
  const hr = document.createElement('hr');
  const after = document.createElement('div');
  after.appendChild(document.createElement('br'));

  if (block && !block.textContent.trim()) {
    block.replaceWith(hr, after);
  } else if (block) {
    block.after(hr, after);
  } else {
    editor.appendChild(hr);
    editor.appendChild(after);
  }

  const range = document.createRange();
  range.setStart(after, 0);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}
