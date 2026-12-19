import { TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

export const PAGE_OBJECT_NAME_SINGULAR = 'page';
export const BLOCK_OBJECT_NAME_SINGULAR = 'block';
export const PAGE_COMMENT_OBJECT_NAME_SINGULAR = 'pageComment';
export const PAGE_VERSION_OBJECT_NAME_SINGULAR = 'pageVersion';

export const PAGE_BLOCK_TYPES = {
  PARAGRAPH: TIPTAP_NODE_TYPES.PARAGRAPH,
  HEADING: TIPTAP_NODE_TYPES.HEADING,
  BLOCKQUOTE: TIPTAP_NODE_TYPES.BLOCKQUOTE,
  BULLET_LIST: TIPTAP_NODE_TYPES.BULLET_LIST,
  ORDERED_LIST: TIPTAP_NODE_TYPES.ORDERED_LIST,
  TASK_LIST: TIPTAP_NODE_TYPES.TASK_LIST,
  CODE_BLOCK: TIPTAP_NODE_TYPES.CODE_BLOCK,
  DIVIDER: TIPTAP_NODE_TYPES.DIVIDER,
  TEXT: TIPTAP_NODE_TYPES.TEXT,
} as const;

export const PAGE_ICON_EMOJIS = [
  '📄', '📝', '💡', '⭐', '🚀', '📌', '🎯', '📚',
  '💼', '🏠', '❤️', '🔥', '🌿', '🎨', '⚡', '💬',
  '📊', '🔖', '🧠', '✅', '🎉', '🌍', '🔍', '🗂️',
];
