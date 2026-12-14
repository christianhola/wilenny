import { Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

import { TableOfContentsNodeView } from '@/pages/extensions/TableOfContentsNodeView';

export const TableOfContentsNode = Node.create({
  name: TIPTAP_NODE_TYPES.TABLE_OF_CONTENTS,
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  parseHTML() {
    return [{ tag: `div[data-type="${TIPTAP_NODE_TYPES.TABLE_OF_CONTENTS}"]` }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      { ...HTMLAttributes, 'data-type': TIPTAP_NODE_TYPES.TABLE_OF_CONTENTS },
    ];
  },
  renderText() {
    return '';
  },
  addNodeView() {
    return ReactNodeViewRenderer(TableOfContentsNodeView);
  },
});
