import { type Editor } from '@tiptap/core';
import { NodeSelection, Selection } from '@tiptap/pm/state';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { PAGE_BLOCK_MENU_ITEMS } from '@/pages/constants/pageBlockMenuItems';

/* Inserta un bloque vacío justo debajo del bloque actual (o al final) y deja
   el cursor dentro, listo para escribir. */
export const insertBlockBelowCurrent = (
  editor: Editor,
  blockId: string,
  afterPos?: number,
): boolean => {
  const item = PAGE_BLOCK_MENU_ITEMS.find(({ id }) => id === blockId);
  if (!item) return false;

  const { doc, selection } = editor.state;
  let insertPos: number;
  if (typeof afterPos === 'number') {
    insertPos = afterPos;
  } else {
    const resolved = doc.resolve(selection.anchor);
    insertPos =
      resolved.depth > 0 ? resolved.after(1) : doc.content.size;
  }

  const node = item.createNode();
  const tr = editor.state.tr.insert(insertPos, doc.type.schema.nodeFromJSON(node as never));

  const findSelection = Selection.findFrom(tr.doc.resolve(insertPos + 1), 1);
  if (findSelection) {
    tr.setSelection(findSelection);
  } else {
    tr.setSelection(Selection.near(tr.doc.resolve(insertPos + 1)));
  }
  editor.view.dispatch(tr.scrollIntoView());
  // Vacía el guardado (onBlur) antes de que el menú abra la hija,
  // para que el bloque nuevo persista aunque naveguemos enseguida.
  editor.commands.blur();
  return true;
};

/* Inserta al final de la página (botón “+” fijo). */
export const insertBlockAtEnd = (editor: Editor, blockId: string): boolean =>
  insertBlockBelowCurrent(editor, blockId);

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

