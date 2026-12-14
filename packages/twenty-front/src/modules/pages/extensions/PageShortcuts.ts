import { Extension } from '@tiptap/core';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

import {
  duplicateBlockAt,
  getSpanAtPosition,
} from '@/pages/utils/pageBlockActions';

/* Atajos propios de páginas. Los de formato (negrita, cursiva, subrayado,
   tachado, listas, títulos con Mod-Alt-1..3, código de bloque y deshacer/
   rehacer) ya los declara cada extensión de TipTap con `Mod-…`, que en
   ProseMirror es Cmd en Mac y Ctrl en Windows. Aquí van los que faltan:
   enlace, resaltado, duplicar bloque y tarea como bloque único. */
export const PageShortcuts = Extension.create({
  name: 'pageShortcuts',

  addKeyboardShortcuts() {
    return {
      /* Resaltado: fondo amarillo del mark textStyle (el servidor solo
         acepta ese esquema, no un mark `highlight` aparte). */
      'Mod-Shift-h': () => {
        const { editor } = this;
        const attrs = editor.getAttributes('textStyle');
        const isHighlighted = attrs.backgroundColor === 'yellow';
        if (isHighlighted) {
          return editor
            .chain()
            .focus()
            .setMark('textStyle', { backgroundColor: null })
            .removeEmptyTextStyle()
            .run();
        }
        return editor
          .chain()
          .focus()
          .setMark('textStyle', { backgroundColor: 'yellow' })
          .removeEmptyTextStyle()
          .run();
      },

      /* Enlace: sin selección o sin URL no hace nada; el alta se hace
         desde la barra flotante. Con texto seleccionado se abre el
         editor de enlace de la barra. */
      'Mod-k': () => {
        const { editor } = this;
        const { selection } = editor.state;
        if (selection.empty) return false;
        if (editor.isActive('link')) {
          return editor.chain().focus().extendMarkRange('link').unsetLink().run();
        }
        const button = document.querySelector<HTMLButtonElement>(
          '[data-page-bubble="link"] button',
        );
        if (!isDefined(button)) return false;
        button.click();
        return true;
      },

      /* Duplicar bloque: Shift+Cmd/Ctrl+D duplica el bloque de nivel
         superior que contiene el cursor. */
      'Mod-Shift-d': () => {
        const { editor } = this;
        if (!editor.isEditable) return false;
        const span = getSpanAtPosition(
          editor.state.doc,
          editor.state.selection.anchor,
        );
        if (!span) return false;
        return duplicateBlockAt(editor, span.from);
      },

      /* Tarea: Mod-Shift-9 ya lo da ListKit; aquí se garantiza también
         con el cursor en un bloque de texto vacío. */
      'Mod-Shift-9': () => {
        return this.editor.commands.toggleTaskList();
      },

      /* Párrafo: volver al texto plano desde cualquier bloque. */
      'Mod-Alt-0': () => {
        const { editor } = this;
        if (editor.isActive(TIPTAP_NODE_TYPES.PARAGRAPH)) return false;
        return editor.chain().focus().setParagraph().run();
      },
    };
  },
});
