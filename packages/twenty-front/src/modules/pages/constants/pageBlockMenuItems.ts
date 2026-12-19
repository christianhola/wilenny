import { msg } from '@lingui/core/macro';
import {
  type IconComponent,
  IconBlockquote,
  IconCode,
  IconFile,
  IconH1,
  IconH2,
  IconH3,
  IconList,
  IconListCheck,
  IconListNumbers,
  IconMinus,
  IconPhoto,
  IconVideo,
  IconDatabase,
  IconTable,
  IconTextSize,
  IconColumns,
  IconCaretRight,
  IconListDetails,
} from 'twenty-ui/icon';

export type PageBlockMenuCategory = 'text' | 'lists' | 'media' | 'advanced';

export type PageBlockMenuItem = {
  id: string;
  category: PageBlockMenuCategory;
  icon: IconComponent;
  /** Inserta el bloque vacío en la posición dada y deja el cursor dentro. */
  createNode: () => Record<string, unknown>;
};

const paragraphNode = () => ({ type: 'paragraph' });
const headingNode = (level: 1 | 2 | 3) => ({
  type: 'heading',
  attrs: { level },
});
const bulletListNode = () => ({
  type: 'bulletList',
  content: [{ type: 'listItem', content: [paragraphNode()] }],
});
const orderedListNode = () => ({
  type: 'orderedList',
  content: [{ type: 'listItem', content: [paragraphNode()] }],
});
const taskListNode = () => ({
  type: 'taskList',
  content: [
    {
      type: 'taskItem',
      attrs: { checked: false },
      content: [paragraphNode()],
    },
  ],
});
const blockquoteNode = () => ({
  type: 'blockquote',
  content: [paragraphNode()],
});
const codeBlockNode = () => ({ type: 'codeBlock' });
const dividerNode = () => ({ type: 'divider' });
const tableNode = () => ({ type: 'paragraph' });
const imageNode = () => ({ type: 'paragraph' });
const videoNode = () => ({ type: 'video', attrs: { url: '', title: '' } });
const fileNode = () => ({ type: 'paragraph' });

export const PAGE_BLOCK_MENU_ITEMS: PageBlockMenuItem[] = [
  { id: 'paragraph', category: 'text', icon: IconTextSize, createNode: paragraphNode },
  { id: 'h1', category: 'text', icon: IconH1, createNode: () => headingNode(1) },
  { id: 'h2', category: 'text', icon: IconH2, createNode: () => headingNode(2) },
  { id: 'h3', category: 'text', icon: IconH3, createNode: () => headingNode(3) },
  { id: 'blockquote', category: 'text', icon: IconBlockquote, createNode: blockquoteNode },
  { id: 'bulletList', category: 'lists', icon: IconList, createNode: bulletListNode },
  { id: 'orderedList', category: 'lists', icon: IconListNumbers, createNode: orderedListNode },
  { id: 'taskList', category: 'lists', icon: IconListCheck, createNode: taskListNode },
  { id: 'codeBlock', category: 'advanced', icon: IconCode, createNode: codeBlockNode },
  { id: 'divider', category: 'advanced', icon: IconMinus, createNode: dividerNode },
  { id: 'table', category: 'media', icon: IconTable, createNode: tableNode },
  { id: 'image', category: 'media', icon: IconPhoto, createNode: imageNode },
  { id: 'video', category: 'media', icon: IconVideo, createNode: videoNode },
  { id: 'file', category: 'media', icon: IconFile, createNode: fileNode },
  { id: 'subPage', category: 'advanced', icon: IconFile, createNode: () => ({ type: 'subPage', attrs: { pageId: null } }) },
  { id: 'database', category: 'advanced', icon: IconDatabase, createNode: () => ({ type: 'database', attrs: { objectMetadataId: null, viewId: null } }) },
  {
    id: 'columns',
    category: 'advanced',
    icon: IconColumns,
    createNode: () => ({
      type: 'columns',
      content: [
        { type: 'column', content: [{ type: 'paragraph' }] },
        { type: 'column', content: [{ type: 'paragraph' }] },
      ],
    }),
  },
  {
    id: 'toggle',
    category: 'advanced',
    icon: IconCaretRight,
    createNode: () => ({
      type: 'toggle',
      attrs: { open: true },
      content: [{ type: 'paragraph' }],
    }),
  },
  {
    id: 'tableOfContents',
    category: 'advanced',
    icon: IconListDetails,
    createNode: () => ({ type: 'tableOfContents' }),
  },
];

export const PAGE_BLOCK_CATEGORY_LABELS: Record<PageBlockMenuCategory, ReturnType<typeof msg>> = {
  text: msg`Text`,
  lists: msg`Lists`,
  media: msg`Media`,
  advanced: msg`Advanced`,
};

export const PAGE_BLOCK_CATEGORY_ORDER: PageBlockMenuCategory[] = [
  'text',
  'lists',
  'media',
  'advanced',
];
