import { type BlockRecord, type RichTextValue } from '@/pages/types/PageBlockRecord';
import { type JSONContent } from '@tiptap/core';
import { isDefined, TIPTAP_DOCUMENT_SCHEMA_VERSION } from 'twenty-shared/utils';

export type PageBlockDraft = {
  id?: string;
  type: string;
  content: RichTextValue;
  /* Bloque hijo dentro del anterior de la lista (Se baja con Tab/Alt+flecha derecha o arrastrando a la derecha) */
  isNestedInPrevious?: boolean;
};

const NESTED_LIST_TYPES = ['bulletList', 'orderedList', 'taskList'];

const isNestedListNode = (node: JSONContent): boolean =>
  NESTED_LIST_TYPES.includes(node.type ?? '');

/* Flatten a top-level node into one row per block, pre-order:
   - a non-list node or a list with a single item becomes ONE row whose
     content is the node as-is (nested children travel inside the row),
   - a list with several items becomes one row per item (each row is a
     one-item list), flagged `isNestedInPrevious` past the first.
   The rebuild concatenates the rows in order and must recover the exact
   same document, so nothing may be stripped or re-attached. */
const flattenStoredNode = (
  node: JSONContent,
  drafts: PageBlockDraft[],
): void => {
  const items = node.content ?? [];
  if (!isNestedListNode(node) || items.length <= 1) {
    drafts.push({ type: node.type ?? 'paragraph', content: serializeNode(node) });
    return;
  }
  items.forEach((item, index) => {
    drafts.push({
      type: node.type ?? 'bulletList',
      content: serializeNode({
        type: node.type,
        ...(node.attrs ? { attrs: node.attrs } : {}),
        content: [item],
      }),
      isNestedInPrevious: index > 0,
    });
  });
};

const serializeNode = (node: JSONContent): RichTextValue => ({
  blocknote: null,
  markdown: null,
  tiptap: JSON.stringify({
    type: 'doc',
    attrs: { schemaVersion: TIPTAP_DOCUMENT_SCHEMA_VERSION },
    content: [node],
  }),
});

export const getEmptyParagraphRichText = (): RichTextValue =>
  serializeNode({ type: 'paragraph' });

export const buildDocumentFromBlocks = (
  blocks: BlockRecord[],
): JSONContent => {
  const content: JSONContent[] = [];

  for (const block of blocks) {
    const serialized = block.content?.tiptap;
    if (!serialized) continue;
    try {
      const parsed = JSON.parse(serialized) as JSONContent;
      const nodes = parsed.content ?? [];
      for (const node of nodes) {
        const previousNode = content[content.length - 1];
        // Consecutive rows of the same list type are items of one list:
        // merge them back into a single node.
        if (
          previousNode &&
          previousNode.type === node.type &&
          isNestedListNode(node)
        ) {
          previousNode.content = [
            ...(previousNode.content ?? []),
            ...(node.content ?? []),
          ];
        } else {
          content.push(node);
        }
      }
    } catch {
      // Ignore malformed legacy content rather than breaking the editor.
    }
  }

  if (content.length === 0) {
    content.push({ type: 'paragraph' });
  }

  return { type: 'doc', content };
};

export const extractBlockDraftsFromDocument = (
  doc: JSONContent,
): PageBlockDraft[] => {
  const nodes = doc.content ?? [];
  const drafts: PageBlockDraft[] = [];

  for (const node of nodes) {
    flattenStoredNode(node, drafts);
  }

  if (drafts.length === 0) {
    drafts.push({ type: 'paragraph', content: getEmptyParagraphRichText() });
  }

  return drafts;
};

/* Extrae los borradores tal cual están en el documento del editor, sin
   aplanar los hijos anidados: la anidación viaja dentro del contenido. */
export const extractTopLevelDraftsFromDocument = (
  doc: JSONContent,
): PageBlockDraft[] => {
  const nodes = doc.content ?? [];
  const drafts: PageBlockDraft[] = nodes.map((node) => ({
    type: node.type ?? 'paragraph',
    content: serializeNode(node),
  }));
  if (drafts.length === 0) {
    drafts.push({ type: 'paragraph', content: getEmptyParagraphRichText() });
  }
  return drafts;
};

/* Dos contenidos serializados son el mismo bloque si coinciden ignorando
   los `attrs` de la raíz del documento: el editor serializa `attrs:{}` y lo
   guardado trae `attrs:{schemaVersion:1}`, así que la comparación literal
   nunca casaría y la persistencia reescribiría las filas en orden equivocado.
   También se ignoran los attrs vacíos de cualquier nodo. */
const stripDocAttrs = (node: unknown): unknown => {
  if (Array.isArray(node)) {
    return node.map(stripDocAttrs);
  }
  if (node !== null && typeof node === 'object') {
    const record = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (key === 'attrs' && record.type === 'doc') {
        continue;
      }
      if (
        key === 'attrs' &&
        value !== null &&
        typeof value === 'object' &&
        Object.keys(value as object).length === 0
      ) {
        continue;
      }
      out[key] = stripDocAttrs(value);
    }
    return out;
  }
  return node;
};

export const areTiptapBlockContentsEqual = (
  a: string | null | undefined,
  b: string | null | undefined,
): boolean => {
  const normalize = (value: string | null | undefined): unknown => {
    if (!value) return null;
    try {
      return stripDocAttrs(JSON.parse(value));
    } catch {
      return value;
    }
  };
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
};

export const areBlockDraftsEqual = (
  existing: BlockRecord[],
  drafts: PageBlockDraft[],
): boolean => {
  if (existing.length !== drafts.length) return false;
  return drafts.every((draft, index) => {
    const current = existing[index];
    return (
      current.type === draft.type &&
      areTiptapBlockContentsEqual(current.content?.tiptap, draft.content.tiptap) &&
      (current.position ?? null) === (index + 1) * 1000
    );
  });
};
