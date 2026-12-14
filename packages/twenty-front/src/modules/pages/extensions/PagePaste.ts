import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

import { cleanPastedHtml } from '@/pages/utils/pageClipboard';

/* Pegado con formato (sólo páginas). Si el portapapeles trae HTML (Notion,
   Word, Google Docs) se limpia y se inserta conservando títulos, listas,
   negritas, cursivas, enlaces, código y tablas simples. Si sólo trae
   texto plano, se inserta sin estilos. */
export const PagePaste = Extension.create({
  name: 'pagePaste',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          transformPastedHTML(html) {
            return cleanPastedHtml(html);
          },
          handlePaste(view, event) {
            const clipboardData = event.clipboardData;
            if (!clipboardData) return false;
            const html = clipboardData.getData('text/html');
            const text = clipboardData.getData('text/plain');
            if (html && html.trim().length > 0) {
              return false;
            }
            if (text) {
              const cleaned = text.replace(/\r\n/g, '\n');
              const { selection, tr, schema } = view.state;
              const plainTextNode = schema.text(cleaned, []);
              view.dispatch(tr.replaceWith(selection.from, selection.to, plainTextNode));
              view.focus();
              return true;
            }
            return false;
          },
        },
      }),
    ];
  },
});
