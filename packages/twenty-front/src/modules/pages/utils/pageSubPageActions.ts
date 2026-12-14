import { type Editor } from '@tiptap/core';
import { NodeSelection, Selection } from '@tiptap/pm/state';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import {
  findTextPositionInside,
  getSpanAtPosition,
  getTopLevelSpans,
} from '@/pages/utils/pageBlockActions';

export type CreateSubPageFn = (options?: {
  open?: boolean;
}) => Promise<string | null>;

export const insertSubPageBlock = (
  editor: Editor,
  targetPageId: string,
  options?: { afterPos?: number; openAfterInsert?: boolean },
): number | null => {
  const { doc, schema, selection } = editor.state;
  const subPageType = schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
  if (!subPageType) return null;

  const node = subPageType.create({ pageId: targetPageId });

  let insertPos: number;
  if (typeof options?.afterPos === 'number') {
    insertPos = options.afterPos;
  } else {
    const resolved = doc.resolve(selection.anchor);
    insertPos =
      resolved.depth > 0 ? resolved.after(1) : doc.content.size;
  }

  const tr = editor.state.tr.insert(insertPos, node);
  tr.setSelection(NodeSelection.create(tr.doc, insertPos));
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return insertPos;
};

export const convertBlockToSubPage = async (
  editor: Editor,
  from: number,
  createSubPage: CreateSubPageFn,
  options?: { open?: boolean },
): Promise<boolean> => {
  const doc = editor.state.doc;
  const spans = getTopLevelSpans(doc);
  const span = spans.find((candidate) => candidate.from === from);
  if (!span) return false;
  const targetId = await createSubPage({ open: false });
  if (!targetId) return false;
  const type = doc.type.schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
  if (!type) return false;
  const replacement = type.create({ pageId: targetId });
  const tr = editor.state.tr.replaceWith(from, span.to, replacement);
  tr.setSelection(NodeSelection.create(tr.doc, from));
  editor.view.dispatch(tr.scrollIntoView());
  editor.chain().focus(null, { scrollIntoView: false }).run();
  return true;
};

export const findTextAfterSubPage = (editor: Editor, pos: number): number | null => {
  const span = getSpanAtPosition(editor.state.doc, pos);
  if (!span) return null;
  return findTextPositionInside(editor.state.doc, span.from, span.to);
};

export const selectNodeAt = (editor: Editor, pos: number) => {
  const selection = Selection.findFrom(editor.state.doc.resolve(pos + 1), 1);
  if (!selection) return;
  editor.view.dispatch(editor.state.tr.setSelection(selection).scrollIntoView());
};
