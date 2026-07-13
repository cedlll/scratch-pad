/**
 * Unit tests for the undo/redo manager
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import { createUndoManager } from '../../src/utils/undo.js';

/** Set editor content and synchronously commit it as an undo entry. */
function edit(editor, um, html) {
  editor.innerHTML = html;
  um.commit();
}

describe('createUndoManager', () => {
  it('undoes and redoes discrete edits', () => {
    const editor = document.createElement('div');
    editor.innerHTML = 'v1';
    const um = createUndoManager(editor);
    um.start();

    edit(editor, um, 'v2');
    edit(editor, um, 'v3');

    um.undo();
    expect(editor.innerHTML).toBe('v2');
    um.undo();
    expect(editor.innerHTML).toBe('v1');
    um.redo();
    expect(editor.innerHTML).toBe('v2');
    um.redo();
    expect(editor.innerHTML).toBe('v3');
  });

  it('does nothing when there is no history', () => {
    const editor = document.createElement('div');
    editor.innerHTML = 'only';
    const um = createUndoManager(editor);
    um.start();

    um.undo();
    expect(editor.innerHTML).toBe('only');
    um.redo();
    expect(editor.innerHTML).toBe('only');
  });

  it('clears the redo stack after a new edit', () => {
    const editor = document.createElement('div');
    editor.innerHTML = 'a';
    const um = createUndoManager(editor);
    um.start();

    edit(editor, um, 'b');
    um.undo(); // back to 'a'
    expect(editor.innerHTML).toBe('a');

    edit(editor, um, 'c'); // new branch invalidates redo of 'b'
    um.redo();
    expect(editor.innerHTML).toBe('c'); // redo was cleared, stays at 'c'

    um.undo();
    expect(editor.innerHTML).toBe('a');
  });

  it('caps history at the configured limit', () => {
    const editor = document.createElement('div');
    editor.innerHTML = 's0';
    const um = createUndoManager(editor, { limit: 3 });
    um.start();

    for (let i = 1; i <= 6; i++) {
      edit(editor, um, 's' + i);
    }

    // Only the last 3 prior states are retained; undo bottoms out at s3.
    um.undo(); expect(editor.innerHTML).toBe('s5');
    um.undo(); expect(editor.innerHTML).toBe('s4');
    um.undo(); expect(editor.innerHTML).toBe('s3');
    um.undo(); expect(editor.innerHTML).toBe('s3'); // no further history
  });

  it('invokes onRestore after undo', () => {
    const editor = document.createElement('div');
    editor.innerHTML = 'a';
    let restores = 0;
    const um = createUndoManager(editor, { onRestore: () => { restores++; } });
    um.start();

    edit(editor, um, 'b');
    um.undo();
    expect(restores).toBe(1);
  });
});
