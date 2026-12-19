import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ComingSoonNodeView } from '@/pages/extensions/ComingSoonNodeView';

export const ComingSoonNode = Node.create({
  name: 'comingSoon',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      label: {
        default: 'Próximamente',
        parseHTML: (element) => element.getAttribute('data-label'),
        renderHTML: (attributes) => ({ 'data-label': attributes.label }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="comingSoon"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', HTMLAttributes];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ComingSoonNodeView);
  },
});
