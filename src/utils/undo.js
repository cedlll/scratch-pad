/**
 * Lightweight snapshot-based undo/redo manager for a contentEditable element.
 *
 * Since the editor now mutates the DOM directly (no document.execCommand), the
 * browser's native undo stack no longer tracks edits. This manager snapshots
 * editor.innerHTML on every mutation (via MutationObserver, debounced) so both
 * typed and programmatic changes are captured uniformly, and restores snapshots
 * on undo/redo.
 */

/**
 * @param {Element} editor - the contentEditable element
 * @param {object} [options]
 * @param {number} [options.limit=100] - max history entries kept
 * @param {number} [options.debounceMs=300] - coalesce rapid edits into one entry
 * @param {Function} [options.onRestore] - called after a snapshot is restored
 * @returns {{start: Function, stop: Function, undo: Function, redo: Function, commit: Function}}
 */
export function createUndoManager(editor, options = {}) {
  const limit = options.limit || 100;
  const debounceMs = options.debounceMs || 300;
  const onRestore = options.onRestore || null;

  const undoStack = [];
  const redoStack = [];
  let current = editor.innerHTML;
  let timer = null;
  let observer = null;

  function snapshot() {
    timer = null;
    const html = editor.innerHTML;
    if (html === current) {
      return;
    }
    undoStack.push(current);
    if (undoStack.length > limit) {
      undoStack.shift();
    }
    redoStack.length = 0;
    current = html;
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(snapshot, debounceMs);
  }

  // Flush any pending debounced change so the stacks reflect the live DOM.
  function commit() {
    clearTimeout(timer);
    snapshot();
  }

  function placeCaretAtEnd() {
    try {
      const sel = window.getSelection();
      if (!sel) {
        return;
      }
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {
      /* selection APIs unavailable (e.g. not focused) — ignore */
    }
  }

  function applyRestore(html) {
    // Set `current` first so the mutation from writing innerHTML is a no-op snapshot.
    current = html;
    editor.innerHTML = html;
    if (observer) {
      observer.takeRecords();
    }
    placeCaretAtEnd();
    if (onRestore) {
      onRestore();
    }
  }

  function undo() {
    commit();
    if (!undoStack.length) {
      return;
    }
    redoStack.push(current);
    applyRestore(undoStack.pop());
  }

  function redo() {
    commit();
    if (!redoStack.length) {
      return;
    }
    undoStack.push(current);
    applyRestore(redoStack.pop());
  }

  function start() {
    current = editor.innerHTML;
    undoStack.length = 0;
    redoStack.length = 0;
    observer = new MutationObserver(schedule);
    observer.observe(editor, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['checked', 'class'],
    });
  }

  function stop() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    clearTimeout(timer);
  }

  return { start, stop, undo, redo, commit };
}
