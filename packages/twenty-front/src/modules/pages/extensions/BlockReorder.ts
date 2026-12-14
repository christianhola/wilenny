import { Extension, type Editor } from '@tiptap/core';
import type { Node, Slice } from '@tiptap/pm/model';
import { NodeSelection, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

type TopLevelBlock = { from: number; to: number; type: string };

const LIST_TYPES = new Set<string>([
  TIPTAP_NODE_TYPES.BULLET_LIST,
  TIPTAP_NODE_TYPES.ORDERED_LIST,
  TIPTAP_NODE_TYPES.TASK_LIST,
]);

export const BLOCK_REORDER_PLUGIN_KEY = new PluginKey('blockReorder');

const getTopLevelBlocks = (doc: Node): TopLevelBlock[] => {
  const blocks: TopLevelBlock[] = [];
  doc.forEach((node, offset) => {
    blocks.push({
      from: offset,
      to: offset + node.nodeSize,
      type: node.type.name,
    });
  });
  return blocks;
};

const getCurrentTopLevelIndex = (editor: Editor): number => {
  const { doc, selection } = editor.state;
  const resolved = doc.resolve(selection.anchor);
  if (resolved.depth === 0) return -1;
  const from = resolved.before(1);
  return getTopLevelBlocks(doc).findIndex((block) => block.from === from);
};

/* Mueve el bloque actual una posición arriba o abajo (Alt+flecha). */
const moveBlock = (editor: Editor, direction: 'up' | 'down'): boolean => {
  const { doc, selection } = editor.state;
  const blocks = getTopLevelBlocks(doc);
  const index = getCurrentTopLevelIndex(editor);
  if (index < 0) return false;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= blocks.length) return false;

  const current = blocks[index];
  const target = blocks[targetIndex];
  const slice: Slice = doc.slice(current.from, current.to);
  const sliceSize = slice.content.size;

  // Delete-then-insert in a single transaction: for 'down' the target's
  // start shifts left by the deleted size, so insert after it there.
  const insertPos =
    direction === 'down' ? target.to - sliceSize : target.from;
  const tr = editor.state.tr.delete(current.from, current.to);
  tr.insert(insertPos, slice.content);

  // Place the cursor with the same relative offset inside the moved block
  // in the final document, clamped to a valid text position.
  const inner = selection.anchor - current.from;
  const newFrom = insertPos;
  let newAnchor = newFrom + inner;
  const maxPos = tr.doc.content.size;
  if (newAnchor < 0) newAnchor = 0;
  if (newAnchor > maxPos) newAnchor = maxPos;

  // Resolve to the nearest valid text position inside the block.
  let resolved = tr.doc.resolve(Math.min(newAnchor, maxPos));
  if (!resolved.parent.isTextblock) {
    const found = Selection.findFrom(tr.doc.resolve(newFrom + 1), 1);
    if (found) {
      tr.setSelection(found);
    } else {
      tr.setSelection(NodeSelection.create(tr.doc, newFrom));
    }
  } else {
    tr.setSelection(TextSelection.create(tr.doc, newAnchor));
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return true;
};

/* Anida el bloque actual dentro del bloque de lista anterior (Alt+flecha derecha). */
const nestIntoPrevious = (editor: Editor): boolean => {
  const { doc, selection } = editor.state;
  const blocks = getTopLevelBlocks(doc);
  const index = getCurrentTopLevelIndex(editor);
  if (index <= 0) return false;
  const current = blocks[index];
  const previous = blocks[index - 1];
  if (!LIST_TYPES.has(current.type) || !LIST_TYPES.has(previous.type)) {
    return false;
  }
  const currentNode = doc.nodeAt(current.from);
  const previousNode = doc.nodeAt(previous.from);
  if (!isDefined(currentNode) || !isDefined(previousNode)) return false;
  const firstItem = previousNode.firstChild;
  if (!isDefined(firstItem)) return false;

  // The child must travel as a whole list node inside the previous
  // block's first item. Insert it at the end of that item (position
  // previous.from + 2 + its content size): appending the node to the
  // item's fragment is a no-op, and appending `currentNode.content`
  // (the loose taskItems) is invalid inside a listItem.
  const insertPos = previous.from + 2 + firstItem.content.size;
  const innerOffset = selection.anchor - current.from;
  const tr = editor.state.tr
    .delete(current.from, current.to)
    .insert(insertPos, currentNode);
  const newAnchor = insertPos + 2 + innerOffset;

  tr.setSelection(TextSelection.create(tr.doc, newAnchor));
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return true;
};

/* Saca el hijo anidado de su bloque padre (Alt+flecha izquierda). */
const unnestBlock = (editor: Editor): boolean => {
  const { doc, selection } = editor.state;
  const resolved = doc.resolve(selection.anchor);
  if (resolved.depth < 3) return false;
  // Find the deepest list ancestor whose item holds a nested list after
  // its own text block: that nested list is the child to lift out.
  let targetDepth = -1;
  for (let depth = 1; depth <= resolved.depth; depth++) {
    const node = resolved.node(depth);
    if (!LIST_TYPES.has(node.type.name)) continue;
    const item = resolved.node(depth + 1);
    if (!isDefined(item)) continue;
    const last = item.content.lastChild;
    if (isDefined(last) && LIST_TYPES.has(last.type.name)) {
      targetDepth = depth;
    }
  }
  if (targetDepth < 0) return false;
  const parentList = resolved.node(targetDepth);
  const item = resolved.node(targetDepth + 1);
  const nested = item.content.lastChild;
  if (!isDefined(nested) || !LIST_TYPES.has(nested.type.name)) return false;

  const nestedFrom = resolved.after(targetDepth + 1) - nested.nodeSize;
  // Replace the whole parent list with [parent-without-child, child] in a
  // single step: inserting the child and deleting its old copy in the
  // same transaction lets the insert shift the delete range. The parent
  // list is a top-level block, so its span is known exactly. Fragment has
  // no `remove`; build the item's remaining content by slicing off the
  // last child.
  const plainFirstItem = item.copy(
    item.content.cut(0, item.content.size - nested.nodeSize),
  );
  const newParent = parentList.copy(
    parentList.content.replaceChild(0, plainFirstItem),
  );
  const parentFrom = resolved.before(targetDepth);
  const parentTo = resolved.after(targetDepth);
  const innerOffset = selection.anchor - nestedFrom;
  const tr = editor.state.tr.replaceWith(
    parentFrom,
    parentTo,
    newParent,
  );
  tr.insert(parentFrom + newParent.nodeSize, nested);
  const newAnchor = parentFrom + newParent.nodeSize + innerOffset;
  tr.setSelection(TextSelection.create(tr.doc, newAnchor));
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return true;
};

/* Atajos con Alt: ProseMirror nombra la tecla «Alt-ArrowDown» como
   «Alt-Down», así que addKeyboardShortcuts nunca coincide. Este plugin
   escucha el evento directamente y actúa sobre el editor. */
const createBlockReorderPlugin = (editor: Editor) =>
  new Plugin({
    key: BLOCK_REORDER_PLUGIN_KEY,
    props: {
      handleKeyDown: (_view, event: KeyboardEvent) => {
        if (!event.altKey || !editor.isEditable) return false;
        switch (event.key) {
          case 'ArrowUp':
            return moveBlock(editor, 'up');
          case 'ArrowDown':
            return moveBlock(editor, 'down');
          case 'ArrowRight':
            return nestIntoPrevious(editor);
          case 'ArrowLeft':
            return unnestBlock(editor);
          default:
            return false;
        }
      },
    },
  });

export const BlockReorder = Extension.create({
  name: 'blockReorder',
  addProseMirrorPlugins() {
    return [createBlockReorderPlugin(this.editor)];
  },
  addKeyboardShortcuts() {
    return {
      'Alt-ArrowUp': () => {
        if (!this.editor.isEditable) return false;
        return moveBlock(this.editor, 'up');
      },
      'Alt-ArrowDown': () => {
        if (!this.editor.isEditable) return false;
        return moveBlock(this.editor, 'down');
      },
      'Alt-ArrowRight': () => {
        if (!this.editor.isEditable) return false;
        return nestIntoPrevious(this.editor);
      },
      'Alt-ArrowLeft': () => {
        if (!this.editor.isEditable) return false;
        return unnestBlock(this.editor);
      },
    };
  },
});

/* Comandos reutilizables desde otros componentes (menús, arrastre). */
export const moveBlockByDirection = moveBlock;
export const nestBlockIntoPrevious = nestIntoPrevious;
export const unnestCurrentBlock = unnestBlock;
