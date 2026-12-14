import { t } from '@lingui/core/macro';
import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type NodeViewRendererProps } from '@tiptap/core';
import { type Node as ProseMirrorNode } from '@tiptap/pm/model';
import { type NodeView, type ViewMutationRecord } from '@tiptap/pm/view';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

const getOpenStateStorageKey = (node: ProseMirrorNode) =>
  isNonEmptyString(node.attrs.id) ? `toggle-${node.attrs.id}` : undefined;

const createButton = (className: string) => {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = className;
  button.contentEditable = 'false';
  button.addEventListener('mousedown', (event) => event.preventDefault());

  return button;
};

const TOGGLE_LABEL = msg({ id: 'page.toggle', message: 'Toggle' });
const TOGGLE_OPEN_LABEL = msg({ id: 'page.toggleOpen', message: 'Toggle, open' });
const TOGGLE_CLOSED_LABEL = msg({
  id: 'page.toggleClosed',
  message: 'Toggle, closed',
});

export const createToggleNodeView = ({
  node: initialNode,
  editor,
  getPos,
}: NodeViewRendererProps): NodeView => {
  let node = initialNode;
  const initialStorageKey = getOpenStateStorageKey(node);
  // El estado guardado en el nodo (`attrs.open`, viaja en el JSON del bloque
  // y en el autoguardado) es la fuente de verdad. Sólo si el nodo no lo
  // trae (bloques antiguos) se conserva el respaldo histórico de
  // localStorage por id.
  let isOpen =
    typeof node.attrs.open === 'boolean'
      ? node.attrs.open
      : isDefined(initialStorageKey) &&
        window.localStorage.getItem(initialStorageKey) === 'true';

  const dom = document.createElement('div');
  dom.className = 'toggle-block';

  const toggleButton = createButton('toggle-block-button');
  toggleButton.setAttribute('aria-label', i18n._(TOGGLE_LABEL));
  // Teclado: Enter/Espacio sobre la flecha abren y cierran (además del
  // comportamiento nativo de <button> al recibir foco).
  toggleButton.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setIsOpen(!isOpen);
    }
  });

  const contentDOM = document.createElement('div');
  contentDOM.className = 'toggle-block-content';

  const addBlockButton = createButton('toggle-block-add-button');
  addBlockButton.textContent = t`Empty toggle. Click to add a block.`;

  dom.append(toggleButton, contentDOM);

  const render = () => {
    const indent = Number(node.attrs.indent);

    dom.dataset.open = String(isOpen);
    toggleButton.setAttribute('aria-expanded', String(isOpen));
    // Nombre accesible que anuncia abierto/cerrado al lector de pantalla.
    const summaryText = node.firstChild?.textContent.trim() ?? '';
    const stateLabel = isOpen
      ? i18n._(TOGGLE_OPEN_LABEL)
      : i18n._(TOGGLE_CLOSED_LABEL);
    toggleButton.setAttribute(
      'aria-label',
      summaryText ? `${summaryText} — ${stateLabel}` : stateLabel,
    );
    dom.style.marginLeft =
      indent > 0 ? `calc(${indent} * var(--editor-list-indent))` : '';

    if (isOpen && node.childCount === 1 && editor.isEditable) {
      dom.append(addBlockButton);
    } else {
      addBlockButton.remove();
    }
  };

  const setIsOpen = (nextIsOpen: boolean) => {
    const storageKey = getOpenStateStorageKey(node);

    isOpen = nextIsOpen;

    if (isDefined(storageKey)) {
      window.localStorage.setItem(storageKey, String(nextIsOpen));
    }

    render();

    // Persiste el estado en el nodo: viaja en el JSON del bloque, lo cubre
    // el autoguardado de 800 ms y sobrevive a recargar la página.
    const position = getPos();
    if (isDefined(position)) {
      editor
        .chain()
        .command(({ tr }) => {
          tr.setNodeAttribute(position, 'open', nextIsOpen);
          return true;
        })
        .run();
    }
  };

  toggleButton.addEventListener('click', () => setIsOpen(!isOpen));
  addBlockButton.addEventListener('click', () => {
    const position = getPos();

    if (!isDefined(position)) {
      return;
    }

    const insertPosition = position + node.nodeSize - 1;

    editor
      .chain()
      .insertContentAt(insertPosition, { type: TIPTAP_NODE_TYPES.PARAGRAPH })
      .setTextSelection(insertPosition + 1)
      .focus()
      .run();
  });

  render();

  return {
    dom,
    contentDOM,
    update: (updatedNode) => {
      if (updatedNode.type !== node.type) {
        return false;
      }

      const previousChildCount = node.childCount;

      node = updatedNode;

      if (updatedNode.childCount > previousChildCount && !isOpen) {
        setIsOpen(true);
      } else if (updatedNode.childCount === 1 && previousChildCount > 1) {
        setIsOpen(false);
      } else {
        render();
      }

      return true;
    },
    ignoreMutation: (mutation: ViewMutationRecord) =>
      mutation.type !== 'selection' && !contentDOM.contains(mutation.target),
  };
};
