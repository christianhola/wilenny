import { Extension, type Editor } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { isDefined } from 'twenty-shared/utils';

import {
  getSpanAtPosition,
  getTopLevelSpans,
} from '@/pages/utils/pageBlockActions';

export type PageSelectionState = {
  /** Posiciones `from` de los bloques de nivel superior seleccionados. */
  blocks: number[];
};

/* Selección múltiple de bloques (sólo páginas):
   - Shift+clic: rango entre el último bloque tocado y el nuevo.
   - Cmd/Ctrl+clic: suma o quita un bloque.
   - Arrastrar sobre varios bloques: entra en modo selección múltiple al
     cruzar de bloque.
   La selección se guarda en el estado del plugin y se pinta con una
   barra lima de 2 px a la izquierda de cada bloque, igual que la de un
   solo bloque seleccionado. Al pulsar de nuevo sin modificadores se
   limpia y el comportamiento vuelve a ser el del editor. */

export const PAGE_SELECTION_PLUGIN_KEY = new PluginKey('pageSelection');

const addBlock = (blocks: number[], from: number): number[] =>
  blocks.includes(from) ? blocks : [...blocks, from].sort((a, b) => a - b);

const rangeBlocks = (doc: import('@tiptap/pm/model').Node, a: number, b: number): number[] => {
  const spans = getTopLevelSpans(doc);
  const fromA = getSpanAtPosition(doc, a)?.from ?? a;
  const fromB = getSpanAtPosition(doc, b)?.from ?? b;
  const lo = Math.min(fromA, fromB);
  const hi = Math.max(fromA, fromB);
  return spans
    .filter((span) => span.from >= lo && span.from <= hi)
    .map((span) => span.from);
};

/* posAtCoords can throw inside iframes; never let it break the handler.
   Fallback: resolve the position from the DOM element under the pointer. */
const safePosAtCoords = (
  view: import('@tiptap/pm/view').EditorView,
  clientX: number,
  clientY: number,
): number | undefined => {
  try {
    const pos = view.posAtCoords({ clientX, clientY })?.pos;
    if (typeof pos === 'number' && Number.isFinite(pos)) return pos;
  } catch {
    // ignore and fall through to the DOM fallback
  }
  try {
    const el = document.elementFromPoint(clientX, clientY);
    const domNode = el?.closest('.tiptap');
    if (domNode) {
      const target = el;
      const index = Array.from(domNode.children).findIndex((child) =>
        child.contains(target),
      );
      if (index >= 0) {
        let pos = 0;
        view.state.doc.forEach((node, offset) => {
          if (view.state.doc.child(index) === node) pos = offset;
        });
        const child = view.state.doc.child(index);
        return pos + Math.min(1, Math.max(0, child.content.size));
      }
    }
  } catch {
    // ignore
  }
  return undefined;
};

const createPageSelectionPlugin = (editor: Editor) =>
  new Plugin<PageSelectionState>({
    key: PAGE_SELECTION_PLUGIN_KEY,
    state: {
      init: () => ({ blocks: [] }),
      apply(tr, value) {
        const meta = tr.getMeta(PAGE_SELECTION_PLUGIN_KEY) as
          | PageSelectionState
          | undefined;
        if (isDefined(meta)) return { blocks: [...meta.blocks] };
        if (tr.docChanged) {
          // Las posiciones guardadas ya no valen tras editar el documento.
          return { blocks: [] };
        }
        return value;
      },
    },
    props: {
      decorations(state) {
        const pluginState = PAGE_SELECTION_PLUGIN_KEY.getState(
          state,
        ) as PageSelectionState | undefined;
        if (!isDefined(pluginState) || pluginState.blocks.length === 0) {
          return null;
        }
        const decorations: Decoration[] = [];
        for (const from of pluginState.blocks) {
          const node = state.doc.nodeAt(from);
          if (isDefined(node)) {
            decorations.push(
              Decoration.node(from, from + node.nodeSize, {
                class: 'page-block-selected',
              }),
            );
          }
        }
        return DecorationSet.create(state.doc, decorations);
      },
      handleDOMEvents: {
        mousedown(view, event) {
          if (event.button !== 0) return false;
          const isToggle =
            event.metaKey || event.ctrlKey;
          const isRange = event.shiftKey;
          if (!isToggle && !isRange) return false;

          const pos = safePosAtCoords(view, event.clientX, event.clientY);
          if (typeof pos !== 'number') return false;
          const span = getSpanAtPosition(view.state.doc, pos);
          if (!span) return false;

          const current = PAGE_SELECTION_PLUGIN_KEY.getState(view.state) as
            | PageSelectionState
            | undefined;
          const blocks = current?.blocks ?? [];

          let next: number[];
          if (isRange && blocks.length > 0) {
            next = rangeBlocks(view.state.doc, blocks[blocks.length - 1], span.from);
          } else if (isToggle) {
            next = blocks.includes(span.from)
              ? blocks.filter((from) => from !== span.from)
              : addBlock(blocks, span.from);
          } else {
            next = [span.from];
          }

          view.dispatch(
            view.state.tr.setMeta(PAGE_SELECTION_PLUGIN_KEY, {
              blocks: next,
            }),
          );
          event.preventDefault();
          return true;
        },
      },
    },
    view(view) {
      let dragging = false;
      let startedInBlock: number | null = null;
      const onMouseMove = (event: MouseEvent) => {
        if (!dragging) return;
        const pos = safePosAtCoords(view, event.clientX, event.clientY);
        if (typeof pos !== 'number') return;
        const span = getSpanAtPosition(view.state.doc, pos);
        if (!span || startedInBlock === null) return;
        const next = rangeBlocks(view.state.doc, startedInBlock, span.from);
        const current = PAGE_SELECTION_PLUGIN_KEY.getState(view.state) as
          | PageSelectionState
          | undefined;
        const currentBlocks = current?.blocks ?? [];
        const same =
          currentBlocks.length === next.length &&
          currentBlocks.every((from, index) => from === next[index]);
        if (!same) {
          view.dispatch(
            view.state.tr.setMeta(PAGE_SELECTION_PLUGIN_KEY, {
              blocks: next,
            }),
          );
        }
      };
      const onMouseDown = (event: MouseEvent) => {
        if (event.button !== 0) return;
        const pos = safePosAtCoords(view, event.clientX, event.clientY);
        if (typeof pos !== 'number') return;
        const span = getSpanAtPosition(view.state.doc, pos);
        startedInBlock = span?.from ?? null;
        dragging = true;
      };
      const onMouseUp = () => {
        dragging = false;
        startedInBlock = null;
      };
      view.dom.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      return {
        destroy() {
          view.dom.removeEventListener('mousedown', onMouseDown);
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
        },
      };
    },
  });

export const PageSelection = Extension.create({
  name: 'pageSelection',
  addProseMirrorPlugins() {
    return [createPageSelectionPlugin(this.editor)];
  },
});

/* Lee la selección múltiple actual del editor. */
export const getPageSelectionBlocks = (editor: Editor): number[] => {
  const state = PAGE_SELECTION_PLUGIN_KEY.getState(editor.state) as
    | PageSelectionState
    | undefined;
  return state?.blocks ?? [];
};

/* Fija o limpia la selección múltiple. */
export const setPageSelectionBlocks = (
  editor: Editor,
  blocks: number[],
) => {
  editor.view.dispatch(
    editor.state.tr.setMeta(PAGE_SELECTION_PLUGIN_KEY, { blocks }),
  );
};
