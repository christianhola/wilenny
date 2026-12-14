import { Mark } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { isDefined } from 'twenty-shared/utils';

/* Marca de comentario pendiente. Hoy es sólo un marcador del bloque: los
   hilos de comentarios llegan en una pieza posterior. Se guarda en el
   documento con su id y se borra con "Limpiar formato". */
export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-comment-id'),
        renderHTML: (attributes) =>
          isDefined(attributes.id) && attributes.id !== null
            ? { 'data-comment-id': attributes.id as string }
            : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-comment-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },
});

/* Decoración: subraya en lima los tramos marcados, para que el marcador
   se vea sin alterar el contenido. */
const PAGE_COMMENT_PLUGIN_KEY = new PluginKey('pageCommentDecorations');

export const commentDecorationPlugin = () =>
  new Plugin({
    key: PAGE_COMMENT_PLUGIN_KEY,
    props: {
      decorations(state) {
        const { doc } = state;
        const decorations: Decoration[] = [];
        doc.descendants((node, position) => {
          if (node.isText) {
            const hasComment = node.marks.some(
              (mark) => mark.type.name === 'comment',
            );
            if (hasComment) {
              decorations.push(
                Decoration.inline(
                  position,
                  position + node.nodeSize,
                  { class: 'page-comment-mark' },
                ),
              );
            }
          }
          return true;
        });
        return DecorationSet.create(doc, decorations);
      },
    },
  });

/* Extensi\u00f3n del marcador: monta la marca y su decoraci\u00f3n visual. */
export const CommentMarkWithDecoration = Extension.create({
  name: 'commentMarkWithDecoration',
  addExtensions() {
    return [CommentMark];
  },
  addProseMirrorPlugins() {
    return [commentDecorationPlugin()];
  },
});
