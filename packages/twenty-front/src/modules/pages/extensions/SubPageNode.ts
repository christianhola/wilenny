import { Node } from '@tiptap/core';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { SubPageNodeView } from '@/pages/extensions/SubPageNodeView';

export const SubPageNode = Node.create({
  name: TIPTAP_NODE_TYPES.SUB_PAGE,
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      pageId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-page-id'),
        renderHTML: (attributes) => ({
          'data-page-id': attributes.pageId,
          'data-type': TIPTAP_NODE_TYPES.SUB_PAGE,
        }),
      },
    };
  },
  parseHTML() {
    return [{ tag: `div[data-type="${TIPTAP_NODE_TYPES.SUB_PAGE}"]` }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', HTMLAttributes];
  },
  renderText({ node }) {
    return String(node.attrs?.pageId ?? '');
  },
  addNodeView() {
    return ReactNodeViewRenderer(SubPageNodeView);
  },
});
