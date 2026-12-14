import { Node } from '@tiptap/core';
import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { DatabaseNodeView } from '@/pages/extensions/DatabaseNodeView';

export const DatabaseNode = Node.create({
  name: TIPTAP_NODE_TYPES.DATABASE,
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      objectMetadataId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-object-metadata-id'),
        renderHTML: (attributes) => ({
          'data-object-metadata-id': attributes.objectMetadataId,
          'data-type': TIPTAP_NODE_TYPES.DATABASE,
        }),
      },
      viewId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-view-id'),
        renderHTML: (attributes) => ({
          'data-view-id': attributes.viewId,
        }),
      },
      viewType: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-view-type'),
        renderHTML: (attributes) => ({
          'data-view-type': attributes.viewType,
        }),
      },
      groupFieldMetadataId: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute('data-group-field-metadata-id'),
        renderHTML: (attributes) => ({
          'data-group-field-metadata-id': attributes.groupFieldMetadataId,
        }),
      },
      calendarFieldMetadataId: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute('data-calendar-field-metadata-id'),
        renderHTML: (attributes) => ({
          'data-calendar-field-metadata-id': attributes.calendarFieldMetadataId,
        }),
      },
      savedViews: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-saved-views'),
        renderHTML: (attributes) => ({
          'data-saved-views': attributes.savedViews,
        }),
      },
      activeViewId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-active-view-id'),
        renderHTML: (attributes) => ({
          'data-active-view-id': attributes.activeViewId,
        }),
      },
    };
  },
  parseHTML() {
    return [{ tag: `div[data-type="${TIPTAP_NODE_TYPES.DATABASE}"]` }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', HTMLAttributes];
  },
  renderText({ node }) {
    return String(node.attrs?.objectMetadataId ?? '');
  },
  addNodeView() {
    return ReactNodeViewRenderer(DatabaseNodeView);
  },
});
