import { Node } from '@tiptap/core';
import { msg } from '@lingui/core/macro';
import { i18n } from '@lingui/core';
import { mergeAttributes } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { Fragment } from '@tiptap/pm/model';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

/* Columnas dentro de la columna de texto de 720 px: de 2 a 4, iguales al
   insertar. Cada columna lleva una barra fina (sólo editable) con dos
   botones para añadir otra columna a la derecha o quitar esa. Todo lo
   escrito dentro de una columna se queda en esa columna. En móvil las
   columnas se apilan una debajo de otra sin perder contenido.

   La vista es DOM (no React) igual que el toggle de Twenty: así la barra
   nunca roba el foco del editor y los botones salen del flujo de texto. */

export const PAGE_COLUMNS_MAX = 4;
export const PAGE_COLUMNS_MIN = 2;

export const createPageColumnsNode = (schema: import('@tiptap/pm/model').Schema) => {
  const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
  const columnType = schema.nodes[TIPTAP_NODE_TYPES.COLUMN];
  const columnsType = schema.nodes[TIPTAP_NODE_TYPES.COLUMNS];
  if (!paragraphType || !columnType || !columnsType) return null;
  return columnsType.create(null, [
    columnType.create(null, paragraphType.create()),
    columnType.create(null, paragraphType.create()),
  ]);
};

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pageColumns: {
      insertPageColumns: () => ReturnType;
      insertColumnAfter: (columnPosition: number) => ReturnType;
      removeColumnAt: (columnPosition: number) => ReturnType;
    };
  }
}

export const ColumnsNode = Node.create({
  name: TIPTAP_NODE_TYPES.COLUMNS,
  group: 'block',
  content: `${TIPTAP_NODE_TYPES.COLUMN}{2,4}`,
  defining: true,
  isolating: true,

  parseHTML() {
    return [{ tag: 'div[data-block-columns]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-block-columns': 'true',
        class: 'block-columns',
      }),
      0,
    ];
  },

  addCommands() {
    return {
            insertPageColumns:
        () =>
        ({ editor, chain }) => {
          const node = createPageColumnsNode(editor.state.schema);
          if (!node) return false;
          return chain().insertContent(node as never).run();
        },
      insertColumnAfter:
        (columnPosition) =>
        ({ editor, tr, dispatch }) => {
          const { doc, schema } = editor.state;
          const columnNode = doc.nodeAt(columnPosition);
          if (!columnNode) return false;
          const resolved = doc.resolve(columnPosition);
          const columns = resolved.parent;
          if (columns.type.name !== TIPTAP_NODE_TYPES.COLUMNS) return false;
          if (columns.childCount >= PAGE_COLUMNS_MAX) return false;
          const columnType = schema.nodes[TIPTAP_NODE_TYPES.COLUMN];
          const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
          if (!columnType || !paragraphType) return false;
          const node = columnType.create(null, paragraphType.create());
          if (dispatch) {
            const insertPos = columnPosition + columnNode.nodeSize;
            tr.insert(insertPos, node);
            tr.setSelection(TextSelection.create(tr.doc, insertPos + 2));
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
      removeColumnAt:
        (columnPosition) =>
        ({ editor, tr, dispatch }) => {
          const { doc, schema } = editor.state;
          const resolved = doc.resolve(columnPosition);
          const columns = resolved.parent;
          if (columns.type.name !== TIPTAP_NODE_TYPES.COLUMNS) return false;
          if (columns.childCount <= PAGE_COLUMNS_MIN) return false;
          const column = doc.nodeAt(columnPosition);
          if (!column) return false;
          if (dispatch) {
            const columnsPos = resolved.before(resolved.depth);
            const index = resolved.index(resolved.depth);
            const keptNodes = columns.content.content.filter(
              (_, childIndex) => childIndex !== index,
            );
            const newColumns = columns.copy(Fragment.fromArray(keptNodes));
            const from = columnPosition;
            tr.replaceWith(
              columnsPos,
              columnsPos + columns.nodeSize,
              newColumns,
            );
            const targetPos = from > columnsPos + 1 ? from : columnsPos + 2;
            try {
              tr.setSelection(
                TextSelection.create(
                  tr.doc,
                  Math.min(targetPos + 1, tr.doc.content.size),
                ),
              );
            } catch {
              tr.setSelection(NodeSelection.create(tr.doc, columnsPos));
            }
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
    };
  },
});

const createColumnToolbar = ({ editor, getColumnDom, getColumnPosition }: {
  editor: import('@tiptap/core').Editor;
  getColumnDom: () => HTMLElement;
  getColumnPosition: () => number | undefined;
}) => {
  const toolbar = document.createElement('div');
  toolbar.className = 'page-column-toolbar';
  toolbar.contentEditable = 'false';

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'page-column-toolbar-button';
  addButton.addEventListener('mousedown', (event) => event.preventDefault());
  addButton.addEventListener('click', () => {
    const position = getColumnPosition();
    if (!isDefined(position)) return;
    editor.commands.insertColumnAfter(position);
  });

  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'page-column-toolbar-button page-column-toolbar-remove';
  removeButton.addEventListener('mousedown', (event) => event.preventDefault());
  removeButton.addEventListener('click', () => {
    let position = getColumnPosition();
    if (!isDefined(position)) return;
    // La vista puede devolver la posición del nodo padre tras añadir/quitar:
    // si no cae en una columna, se busca la columna real más cercana.
    const isColumnAt = (pos: number) => {
      try {
        const node = editor.state.doc.nodeAt(pos);
        return node?.type.name === TIPTAP_NODE_TYPES.COLUMN;
      } catch {
        return false;
      }
    };
    if (!isColumnAt(position)) {
      const domPos = editor.view.posAtDOM(getColumnDom(), 0);
      for (let candidate = domPos - 4; candidate <= domPos + 4; candidate++) {
        if (candidate >= 0 && isColumnAt(candidate)) {
          position = candidate;
          break;
        }
      }
    }
    editor.commands.removeColumnAt(position);
  });

  toolbar.append(addButton, removeButton);
  return { toolbar, addButton, removeButton };
};

export const ColumnNode = Node.create({
  name: TIPTAP_NODE_TYPES.COLUMN,
  content: 'block+',
  defining: true,
  isolating: true,

  addAttributes() {
    return {
      style: {
        default: {},
        parseHTML: (element: HTMLElement) => {
          try {
            const raw = element.getAttribute('data-style');
            return raw ? JSON.parse(raw) : {};
          } catch {
            return {};
          }
        },
        renderHTML: (attributes: { style?: unknown }) => ({
          'data-style': JSON.stringify(attributes.style ?? {}),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-block-column]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-block-column': 'true',
        class: 'block-column',
      }),
      0,
    ];
  },

  addNodeView() {
    return ({ editor, getPos }) => {
      const dom = document.createElement('div');
      dom.className = 'block-column page-column';
      dom.dataset.blockColumn = 'true';

      const contentDOM = document.createElement('div');
      contentDOM.className = 'page-column-content';

      const { toolbar, addButton, removeButton } = createColumnToolbar({
        editor,
        getColumnDom: () => dom,
        getColumnPosition: () => {
          const position = getPos();
          return isDefined(position) ? position : undefined;
        },
      });

      dom.append(toolbar, contentDOM);

      const renderLabels = () => {
        addButton.setAttribute('aria-label', i18n._(msg({ id: 'page.columnsInsert', message: 'Insert column to the right' })));
        addButton.textContent = '+';
        const position = getPos();
        let canAdd = false;
        let canRemove = false;
        if (isDefined(position)) {
          try {
            const parent = editor.state.doc.resolve(position).parent;
            canAdd = parent.type.name === TIPTAP_NODE_TYPES.COLUMNS && parent.childCount < PAGE_COLUMNS_MAX;
            canRemove = parent.type.name === TIPTAP_NODE_TYPES.COLUMNS && parent.childCount > PAGE_COLUMNS_MIN;
          } catch {
            canAdd = false;
            canRemove = false;
          }
        }
        addButton.disabled = !canAdd;
        removeButton.disabled = !canRemove;
        removeButton.setAttribute('aria-label', i18n._(msg({ id: 'page.columnsRemove', message: 'Remove column' })));
        removeButton.textContent = '×';
        toolbar.dataset.editable = String(editor.isEditable);
      };

      renderLabels();
      const syncOnUpdate = () => renderLabels();
      editor.on('update', syncOnUpdate);
      editor.on('transaction', syncOnUpdate);

      return {
        dom,
        contentDOM,
        update: (updatedNode, _view, getUpdatedPos) => {
          void getUpdatedPos;
          renderLabels();
          return updatedNode.type.name === TIPTAP_NODE_TYPES.COLUMN;
        },
        ignoreMutation: (mutation) =>
          mutation.type !== 'selection' && !contentDOM.contains(mutation.target),
        destroy: () => {
          editor.off('update', syncOnUpdate);
          editor.off('transaction', syncOnUpdate);
        },
      };
    };
  },
});

export const insertColumnAfterAt = (
  editor: import('@tiptap/core').Editor,
  columnPosition: number,
): boolean => editor.commands.insertColumnAfter(columnPosition);

export const removeColumnAtPosition = (
  editor: import('@tiptap/core').Editor,
  columnPosition: number,
): boolean => editor.commands.removeColumnAt(columnPosition);
