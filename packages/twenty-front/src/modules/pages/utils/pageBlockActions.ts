import { type Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection } from '@tiptap/pm/state';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

import { unnestCurrentBlock } from '@/pages/extensions/BlockReorder';

export type PageBlockSpan = {
  from: number;
  to: number;
  type: string;
  node: ProseMirrorNode;
};

export const PAGE_LIST_TYPES = new Set<string>([
  TIPTAP_NODE_TYPES.BULLET_LIST,
  TIPTAP_NODE_TYPES.ORDERED_LIST,
  TIPTAP_NODE_TYPES.TASK_LIST,
]);

/* Todos los bloques de nivel superior (doc) con su rango en el documento. */
export const getTopLevelSpans = (doc: ProseMirrorNode): PageBlockSpan[] => {
  const spans: PageBlockSpan[] = [];
  doc.forEach((node, offset) => {
    spans.push({ from: offset, to: offset + node.nodeSize, type: node.type.name, node });
  });
  return spans;
};

/* El bloque de nivel superior que contiene una posición. */
export const getSpanAtPosition = (
  doc: ProseMirrorNode,
  pos: number,
): PageBlockSpan | null => {
  const resolved = doc.resolve(Math.max(0, Math.min(pos, doc.content.size)));
  if (resolved.depth === 0) return null;
  const from = resolved.before(1);
  const node = doc.nodeAt(from);
  if (!isDefined(node)) return null;
  return { from, to: from + node.nodeSize, type: node.type.name, node };
};

/* Posición de texto válida dentro de un rango [from,to): busca desde el
   inicio hacia adelante y, si no hay, desde el final hacia atrás. */
export const findTextPositionInside = (
  doc: ProseMirrorNode,
  from: number,
  to: number,
): number | null => {
  const start = Selection.findFrom(doc.resolve(from + 1), 1);
  if (isDefined(start) && start.from < to) return start.from;
  const end = Selection.findFrom(doc.resolve(to - 1), -1);
  if (isDefined(end) && end.from >= from) return end.from;
  return from + 1 <= to - 1 ? from + 1 : null;
};

const placeCursorInsideSpan = (
  editor: Editor,
  from: number,
  to: number,
  preferredOffset?: number,
) => {
  const { doc } = editor.state;
  let position: number | null = null;
  if (isDefined(preferredOffset)) {
    const candidate = from + preferredOffset;
    if (candidate > from && candidate < to) {
      const resolvedCandidate = doc.resolve(candidate);
      if (resolvedCandidate.parent.isTextblock) {
        position = candidate;
      }
    }
  }
  if (!isDefined(position)) {
    position = findTextPositionInside(doc, from, to);
  }
  const tr = editor.state.tr;
  if (isDefined(position)) {
    tr.setSelection(TextSelection.create(doc, position));
  } else {
    const node = doc.nodeAt(from);
    if (isDefined(node)) {
      tr.setSelection(NodeSelection.create(doc, from));
    }
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
};

/* Duplica el bloque en `from` justo debajo de él, en una sola transacción. */
export const duplicateBlockAt = (
  editor: Editor,
  from: number,
): boolean => {
  const { doc } = editor.state;
  const node = doc.nodeAt(from);
  if (!isDefined(node)) return false;
  const insertAt = from + node.nodeSize;
  const clone = node.type.schema.nodeFromJSON(node.toJSON());
  const tr = editor.state.tr.insert(insertAt, clone);
  editor.view.dispatch(tr);
  placeCursorInsideSpan(editor, insertAt, insertAt + clone.nodeSize);
  return true;
};

/* Mueve el bloque en `from` una posición arriba o abajo. Funciona también
   si el cursor está en otro bloque: se calcula sobre los rangos. */
export const moveBlockAt = (
  editor: Editor,
  from: number,
  direction: 'up' | 'down',
): boolean => {
  const { doc, tr: _tr } = editor.state;
  const spans = getTopLevelSpans(doc);
  const index = spans.findIndex((span) => span.from === from);
  if (index < 0) return false;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= spans.length) return false;

  const current = spans[index];
  const target = spans[targetIndex];
  const sliceSize = current.node.nodeSize;
  const insertPos =
    direction === 'down' ? target.to - sliceSize : target.from;
  const tr = editor.state.tr.delete(current.from, current.to);
  tr.insert(insertPos, current.node);
  editor.view.dispatch(tr);
  placeCursorInsideSpan(editor, insertPos, insertPos + sliceSize);
  return true;
};

/* Cuenta los bloques anidados (listas dentro de listas) de un nodo. */
export const countNestedBlocks = (node: ProseMirrorNode): number => {
  let count = 0;
  node.descendants((child) => {
    if (PAGE_LIST_TYPES.has(child.type.name)) {
      count += child.childCount;
    }
    return true;
  });
  return count;
};

/* Borra el bloque en `from`. Devuelve 'needs-confirm' si tiene hijos
   anidados y el llamador debe pedir confirmación antes de borrar. */
export const deleteBlockAt = (
  editor: Editor,
  from: number,
  options?: { confirmed?: boolean },
): 'deleted' | 'needs-confirm' | 'missing' => {
  const { doc } = editor.state;
  const node = doc.nodeAt(from);
  if (!isDefined(node)) return 'missing';
  if (!options?.confirmed && countNestedBlocks(node) > 0) {
    return 'needs-confirm';
  }
  editor.chain().deleteRange({ from, to: from + node.nodeSize }).run();
  return 'deleted';
};

/* Anida el bloque en `from` dentro del bloque de lista anterior. */
export const nestBlockAt = (editor: Editor, from: number): boolean => {
  const { doc, selection } = editor.state;
  const spans = getTopLevelSpans(doc);
  const index = spans.findIndex((span) => span.from === from);
  if (index <= 0) return false;
  const current = spans[index];
  const previous = spans[index - 1];
  if (!PAGE_LIST_TYPES.has(current.type) || !PAGE_LIST_TYPES.has(previous.type)) {
    return false;
  }
  const firstItem = previous.node.firstChild;
  if (!isDefined(firstItem)) return false;
  const insertPos = previous.from + 2 + firstItem.content.size;
  const innerOffset = selection.anchor - current.from;
  const tr = editor.state.tr
    .delete(current.from, current.to)
    .insert(insertPos, current.node);
  const newAnchor = insertPos + 2 + innerOffset;
  const resolved = tr.doc.resolve(
    Math.max(insertPos + 1, Math.min(newAnchor, tr.doc.content.size)),
  );
  if (resolved.parent.isTextblock) {
    tr.setSelection(TextSelection.create(tr.doc, newAnchor));
  } else {
    const inside = findTextPositionInside(
      tr.doc,
      insertPos,
      insertPos + current.node.nodeSize,
    );
    if (isDefined(inside)) {
      tr.setSelection(TextSelection.create(tr.doc, inside));
    }
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return true;
};

/* Desanida el bloque cuyo cursor está en `pos` (o el primer hijo anidado
   del bloque en `from` si no hay cursor dentro). */
export const unnestBlockAt = (editor: Editor, pos: number): boolean => {
  const { doc, selection } = editor.state;
  const anchorWasInside =
    selection.anchor >= pos &&
    selection.anchor <= pos + (doc.nodeAt(pos)?.nodeSize ?? 0);
  if (!anchorWasInside) {
    const span = getSpanAtPosition(doc, pos);
    if (isDefined(span)) {
      const inside = findTextPositionInside(doc, span.from, span.to);
      if (isDefined(inside)) {
        editor.view.dispatch(
          editor.state.tr.setSelection(TextSelection.create(doc, inside)),
        );
      }
    }
  }
  return unnestCurrentBlock(editor);
};

/* Convierte el bloque en `from` al tipo destino conservando su contenido.
   Devuelve la posición del bloque convertido. */
export const convertBlockAt = (
  editor: Editor,
  from: number,
  targetType: string,
  targetAttrs?: Record<string, unknown>,
): number | null => {
  const { doc } = editor.state;
  const node = doc.nodeAt(from);
  if (!isDefined(node)) return null;
  const schema = doc.type.schema;
  const type = schema.nodes[targetType];
  if (!isDefined(type)) return null;

  const isTextblock = node.isTextblock;
  const innerDocPosition = findTextPositionInside(
    doc,
    from,
    from + node.nodeSize,
  );
  const innerOffset = isDefined(innerDocPosition)
    ? innerDocPosition - from
    : 1;

  let replacement: ProseMirrorNode;
  try {
    if (targetType === TIPTAP_NODE_TYPES.DIVIDER) {
      replacement = schema.nodes[TIPTAP_NODE_TYPES.DIVIDER].create();
    } else if (
      targetType === TIPTAP_NODE_TYPES.BULLET_LIST ||
      targetType === TIPTAP_NODE_TYPES.ORDERED_LIST
    ) {
      const itemType = schema.nodes[TIPTAP_NODE_TYPES.LIST_ITEM];
      const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
      const text = isTextblock ? node.textContent : '';
      const paragraph = paragraphType.create(
        {},
        text ? [schema.text(text)] : [],
      );
      const item = itemType.create({}, [paragraph]);
      replacement = type.create(targetAttrs ?? {}, [item]);
    } else if (targetType === TIPTAP_NODE_TYPES.TASK_LIST) {
      const itemType = schema.nodes[TIPTAP_NODE_TYPES.TASK_ITEM];
      const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
      const text = isTextblock ? node.textContent : '';
      const paragraph = paragraphType.create(
        {},
        text ? [schema.text(text)] : [],
      );
      const item = itemType.create({ checked: false }, [paragraph]);
      replacement = type.create(targetAttrs ?? {}, [item]);
    } else if (
      targetType === TIPTAP_NODE_TYPES.CODE_BLOCK ||
      isTextblock
    ) {
      replacement = type.create(targetAttrs ?? {}, node.content);
    } else if (targetType === TIPTAP_NODE_TYPES.BLOCKQUOTE) {
      const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
      const text = node.textContent;
      const paragraph = paragraphType.create(
        {},
        text ? [schema.text(text)] : [],
      );
      replacement = type.create({}, [paragraph]);
    } else {
      const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
      const text = node.textContent;
      const paragraph = paragraphType.create(
        {},
        text ? [schema.text(text)] : [],
      );
      replacement = type.create(targetAttrs ?? {}, [paragraph]);
    }
  } catch {
    return null;
  }

  const tr = editor.state.tr.replaceWith(
    from,
    from + node.nodeSize,
    replacement,
  );
  editor.view.dispatch(tr);
  placeCursorInsideSpan(
    editor,
    from,
    from + replacement.nodeSize,
    innerOffset,
  );
  return from;
};

/* Aplica `convertBlockAt` a varios bloques de abajo hacia arriba para que
   las posiciones anteriores no se desplacen. */
export const convertBlocksAt = (
  editor: Editor,
  froms: number[],
  targetType: string,
  targetAttrs?: Record<string, unknown>,
): void => {
  [...froms]
    .sort((a, b) => b - a)
    .forEach((from) => {
      convertBlockAt(editor, from, targetType, targetAttrs);
    });
};

/* Marca del bloque para "copiar enlace del bloque": se escribe como
   comentario pendiente en el primer bloque de texto del rango. */
export const markBlockWithComment = (
  editor: Editor,
  from: number,
  to: number,
): boolean => {
  const { doc } = editor.state;
  const span = getSpanAtPosition(doc, from);
  if (!isDefined(span)) return false;
  const inner = findTextPositionInside(doc, span.from, Math.min(to, span.to));
  if (!isDefined(inner)) return false;
  const resolved = doc.resolve(inner);
  if (!resolved.parent.isTextblock || resolved.parent.content.size === 0) {
    return false;
  }
  const textFrom = resolved.start();
  const textTo = resolved.end();
  const commentMark = doc.type.schema.marks.comment;
  if (!isDefined(commentMark)) return false;
  const tr = editor.state.tr.addMark(
    textFrom,
    textTo,
    commentMark.create({ id: `pending-${Date.now()}` }),
  );
  editor.view.dispatch(tr);
  return true;
};
