import { type Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { PAGE_BLOCK_MENU_ITEMS } from '@/pages/constants/pageBlockMenuItems';
import { createPageColumnsNode } from '@/pages/extensions/PageColumns';

const PAGE_BLOCK_INSERT_AT_END = 'end';

const resolveInsertPosition = (
  editor: Editor,
  afterPos?: number | string,
): number | null => {
  const { doc, selection } = editor.state;
  // Al final se pide doc.content.size (el límite): resolveInsertPosition
  // sube la posición dentro del último bloque hasta su después, que es
  // el límite, y ahí el hueco destino es el último bloque top-level.
  if (afterPos === 'end') return doc.content.size;
  if (typeof afterPos === 'number') {
    if (afterPos <= 0 || afterPos > doc.content.size)
      return doc.content.size;
    const resolved = doc.resolve(afterPos);
    // Sólo insertar en raíz: si la posición cae dentro de un bloque
    // (p. ej. toggle o columnas al final), se sube al hueco top-level.
    if (resolved.depth === 0) return afterPos;
    if (resolved.depth === 1) return resolved.after(1);
    // Árbol más profundo: se busca el ancestro top-level que lo contiene.
    for (let depth = resolved.depth; depth >= 1; depth--) {
      const ancestorPos = resolved.before(depth);
      const ancestor = doc.nodeAt(ancestorPos);
      if (ancestor) return ancestorPos + ancestor.nodeSize;
    }
    return doc.content.size;
  }
  const resolved = doc.resolve(selection.anchor);
  if (resolved.depth === 0) return doc.content.size;
  if (resolved.depth === 1) return resolved.after(1);
  for (let depth = resolved.depth; depth >= 1; depth--) {
    const ancestorPos = resolved.before(depth);
    const ancestor = doc.nodeAt(ancestorPos);
    if (ancestor) return ancestorPos + ancestor.nodeSize;
  }
  return doc.content.size;
};

const resolveTopLevelInsertPos = (
  doc: import('@tiptap/pm/model').Node,
  pos: number,
): number => {
  const clamp = Math.min(Math.max(pos, 0), doc.content.size);
  const resolved = doc.resolve(clamp);
  // En raíz (profundidad 0) la posición ya es válida.
  if (resolved.depth === 0) return clamp;
  // Dentro del primer nivel: justo después del bloque que lo contiene.
  if (resolved.depth === 1) return resolved.after(1);
  // Más profundo: despues del ancestro de primer nivel.
  const ancestorPos = resolved.before(1);
  const ancestor = doc.nodeAt(ancestorPos);
  return ancestor
    ? ancestorPos + ancestor.nodeSize
    : doc.content.size;
};

const isEmptyParagraph = (
  node: import('@tiptap/pm/model').Node | null,
): boolean =>
  node !== null &&
  node.type.name === TIPTAP_NODE_TYPES.PARAGRAPH &&
  node.content.size === 0;

/* Inserta un nodo en raíz con una sola transacción, el mismo camino que
   usa la paleta «/» para toggle/base de datos (replaceWith + NodeSelection
   + focus + scrollIntoView) y para columnas (chain focus/delete/insert).

   El truco que mantiene el nodo: crear el nodo con el schema del editor
   y despachar la transacción ANTES de que el menú cierre y el foco vuelva
   al editor. Dentro de la misma transacción va la selección del nodo.
   Ningún paso posterior (blur, focus) puede revertirla.

   Centro de la inserción:
   - al final (insertPos = doc.content.size): reemplaza el último bloque
     si es un párrafo vacío (no queda párrafo fantasma); si no, lo inserta
     justo después del último bloque, en doc.content.size;
   - tras un bloque (afterPos numerico): si el hueco siguiente es un
     párrafo vacío se sustituye por el nodo nuevo; en otro caso se
     inserta justo despues del bloque destino.

   La selección va sobre el nodo nuevo y el foco se restaura en la misma
   transacción: el guardado llega solo por onUpdate (800 ms) y al salir
   de la pagina (flush en blur/visibilitychange/popstate). Sin librerias
   nuevas, sólo el schema del editor. */
const insertTopLevelNodeAt = (
  editor: Editor,
  createNode: (schema: import('@tiptap/pm/model').Schema) => import('@tiptap/pm/model').Node | null,
  insertPos: number,
): boolean => {
  const { doc, schema } = editor.state;
  const target = resolveTopLevelInsertPos(doc, insertPos);

  const node = createNode(schema);
  if (!node) return false;

  const tr = editor.state.tr;
  let cursorPos: number;
  if (target >= doc.content.size) {
    // Al final: hueco = inicio del último bloque top-level.
    let lastFrom = 0;
    let lastNode: import('@tiptap/pm/model').Node | null = null;
    doc.forEach((child, offset) => {
      lastFrom = offset;
      lastNode = child;
    });
    if (isEmptyParagraph(lastNode)) {
      tr.replaceWith(lastFrom, lastFrom + (lastNode?.nodeSize ?? 0), node);
      cursorPos = lastFrom;
    } else {
      tr.insert(doc.content.size, node);
      cursorPos = doc.content.size;
    }
  } else if (isEmptyParagraph(doc.nodeAt(target))) {
    // Hueco vacío justo después del bloque: se sustituye por el nodo nuevo.
    const sibling = doc.nodeAt(target);
    tr.replaceWith(target, target + (sibling?.nodeSize ?? 0), node);
    cursorPos = target;
  } else {
    // Despues del bloque destino, antes del siguiente.
    tr.insert(target, node);
    cursorPos = target;
  }
  // Selección sobre el nodo nuevo; foco en la misma transacción (como
  // en la paleta «/»: editor.view.focus()). El guardado llega por
  // onUpdate (800 ms) y al salir (blur/visibilitychange/popstate).
  tr.setSelection(NodeSelection.create(tr.doc, cursorPos));
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return true;
};

export const insertBlockBelowCurrent = (
  editor: Editor,
  blockId: string,
  afterPos?: number,
): boolean => {
  const item = PAGE_BLOCK_MENU_ITEMS.find(({ id }) => id === blockId);
  if (!item) return false;

  const insertPos = resolveInsertPosition(editor, afterPos);
  if (insertPos === null) return false;

  if (blockId === 'columns') {
    return insertTopLevelNodeAt(
      editor,
      (schema) => createPageColumnsNode(schema),
      insertPos,
    );
  }

  const node = item.createNode();
  return insertTopLevelNodeAt(
    editor,
    (schema) => schema.nodeFromJSON(node as never),
    insertPos,
  );
};

/* Inserta al final de la página (botón “+” fijo). */
export const insertBlockAtEnd = (editor: Editor, blockId: string): boolean =>
  insertBlockBelowCurrent(editor, blockId, PAGE_BLOCK_INSERT_AT_END as never);

/* Inserta un bloque de subpágina: crea la página hija vía el registro
   (sólo existe en el editor de páginas) y coloca el nodo con su id. */
export const insertSubPageBlockBelowCurrent = async (
  editor: Editor,
  afterPos?: number,
): Promise<string | null> => {
  const { getCreateSubPageHandler } = await import(
    '@/pages/utils/pageSubPageRegistry'
  );
  const createSubPage = getCreateSubPageHandler();
  if (!createSubPage) return null;
  const targetId = await createSubPage({ open: false });
  if (!targetId) return null;

  const { doc, schema, selection } = editor.state;
  const subPageType = schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
  if (!subPageType) return null;

  let insertPos: number;
  if (typeof afterPos === 'number') {
    insertPos = afterPos;
  } else {
    const resolved = doc.resolve(selection.anchor);
    insertPos =
      resolved.depth > 0 ? resolved.after(1) : doc.content.size;
  }

  const node = subPageType.create({ pageId: targetId });
  const tr = editor.state.tr.insert(insertPos, node);
  tr.setSelection(NodeSelection.create(tr.doc, insertPos));
  editor.view.dispatch(tr.scrollIntoView());
  // Vacía el guardado (onBlur) antes de que el menú abra la hija,
  // para que el bloque nuevo persista aunque naveguemos enseguida.
  editor.commands.blur();
  return targetId;
};

