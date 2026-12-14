import { type SlashCommandConfig } from '@/advanced-text-editor/extensions/slash-command/types/SlashCommandConfig';
import { DEFAULT_SLASH_COMMANDS } from '@/advanced-text-editor/extensions/slash-command/DefaultSlashCommands';
import { msg } from '@lingui/core/macro';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { IconFile, IconDatabase, IconColumns, IconCaretRight, IconListDetails } from 'twenty-ui/icon';
import { savePageHistoryState } from '@/pages/utils/pageHistory';
import { getCreateSubPageHandler, getOpenSubPageHandler } from '@/pages/utils/pageSubPageRegistry';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';

export const PAGE_SUBPAGE_SLASH_COMMAND: SlashCommandConfig = {
  id: 'subPage',
  title: msg`Page`,
  description: msg`Create a sub-page inside this page`,
  icon: IconFile,
  keywords: [msg`page`, msg`sub-page`, msg`subpage`, msg`child`],
  getIsActive: () => false,
  getIsVisible: () => true,
  getOnSelect: (editor, range) => async () => {
    const createSubPage = getCreateSubPageHandler();
    if (!createSubPage) return;
    const insertPos = range.from;
    editor.chain().focus().deleteRange(range).run();
    let targetId: string | null = null;
    try {
      targetId = await createSubPage({ open: false });
    } catch {
      return;
    }
    if (!targetId) return;
    const { schema } = editor.state;
    const type = schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
    if (!type) return;
    const node = type.create({ pageId: targetId });
    const tr = editor.state.tr.insert(insertPos, node);
    tr.setSelection(NodeSelection.create(tr.doc, insertPos));
    editor.view.dispatch(tr.scrollIntoView());
    editor.commands.blur();
    const currentPageId = window.location.pathname.split('/').pop() ?? '';
    savePageHistoryState(currentPageId, insertPos);
    const openSubPage = getOpenSubPageHandler();
    if (openSubPage) {
      openSubPage(targetId);
    } else {
      window.history.pushState(null, '', getAppPath(AppPath.Pages, { pageId: targetId }));
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  },
};

export const PAGE_DATABASE_SLASH_COMMAND: SlashCommandConfig = {
  id: 'database',
    title: msg({ id: 'database.title', message: 'Database' }),
  description: msg({ id: 'database.description', message: 'Records table' }),
  icon: IconDatabase,
  keywords: [
    msg({ id: 'database.title', message: 'Database' }),
    msg`table`,
    msg`records`,
    msg`objects`,
  ],
  getIsActive: () => false,
  getIsVisible: () => true,
  getOnSelect: (editor, range) => () => {
    const type = editor.schema.nodes[TIPTAP_NODE_TYPES.DATABASE];
    if (!type) return;
    // Una sola transacción: borra «/Database…» e inserta el bloque en su
    // sitio. Hacerlo en dos pasos (chain deleteRange + tr.insert) perdía
    // el nodo cuando el cursor estaba en el último párrafo vacío.
    const node = type.create({ objectMetadataId: null, viewId: null });
    const tr = editor.state.tr.replaceWith(range.from, range.to, node);
    tr.setSelection(NodeSelection.create(tr.doc, range.from));
    editor.view.focus();
    editor.view.dispatch(tr.scrollIntoView());
  },
};

export const PAGE_COLUMNS_SLASH_COMMAND: SlashCommandConfig = {
  id: 'columns',
  title: msg({ id: 'page.columns', message: 'Columns' }),
  description: msg({ id: 'page.columns', message: 'Columns' }),
  icon: IconColumns,
  keywords: [
    msg({ id: 'page.columns', message: 'Columns' }),
    msg`columns`, msg`layout`, msg`side by side`,
  ],
  getIsActive: () => false,
  getIsVisible: () => true,
  getOnSelect: (editor, range) => () => {
    editor.chain().focus().deleteRange(range).insertPageColumns().run();
  },
};

export const PAGE_TOGGLE_SLASH_COMMAND: SlashCommandConfig = {
  id: 'toggle',
  title: msg({ id: 'page.toggle', message: 'Toggle' }),
  description: msg({ id: 'page.toggle', message: 'Toggle' }),
  icon: IconCaretRight,
  keywords: [
    msg({ id: 'page.toggle', message: 'Toggle' }),
    msg`toggle`, msg`foldable`, msg`section`,
  ],
  getIsActive: () => false,
  getIsVisible: () => true,
  getOnSelect: (editor, range) => () => {
    const { schema } = editor.state;
    const toggleType = schema.nodes[TIPTAP_NODE_TYPES.TOGGLE];
    const paragraphType = schema.nodes[TIPTAP_NODE_TYPES.PARAGRAPH];
    if (!toggleType || !paragraphType) return;
    const node = toggleType.create({ open: true }, paragraphType.create());
    const tr = editor.state.tr.replaceWith(range.from, range.to, node);
    tr.setSelection(TextSelection.create(tr.doc, range.from + 2));
    editor.view.focus();
    editor.view.dispatch(tr.scrollIntoView());
  },
};

export const PAGE_TABLE_OF_CONTENTS_SLASH_COMMAND: SlashCommandConfig = {
  id: 'tableOfContents',
  title: msg({ id: 'page.tableOfContents', message: 'Table of contents' }),
  description: msg({ id: 'page.tableOfContents', message: 'Table of contents' }),
  icon: IconListDetails,
  keywords: [
    msg({ id: 'page.tableOfContents', message: 'Table of contents' }),
    msg`table of contents`, msg`toc`, msg`index`,
  ],
  getIsActive: () => false,
  getIsVisible: () => true,
  getOnSelect: (editor, range) => () => {
    const type = editor.schema.nodes[TIPTAP_NODE_TYPES.TABLE_OF_CONTENTS];
    if (!type) return;
    const node = type.create();
    const tr = editor.state.tr.replaceWith(range.from, range.to, node);
    tr.setSelection(NodeSelection.create(tr.doc, range.from));
    editor.view.focus();
    editor.view.dispatch(tr.scrollIntoView());
  },
};

export const PAGE_SLASH_COMMANDS: SlashCommandConfig[] = [
  ...DEFAULT_SLASH_COMMANDS.filter((command) =>
    [
      'paragraph',
      'h1',
      'h2',
      'h3',
      'bulletList',
      'orderedList',
      'taskList',
      'blockquote',
      'codeBlock',
      'divider',
    ].includes(command.id),
  ),
  PAGE_SUBPAGE_SLASH_COMMAND,
  PAGE_DATABASE_SLASH_COMMAND,
  PAGE_COLUMNS_SLASH_COMMAND,
  PAGE_TOGGLE_SLASH_COMMAND,
  PAGE_TABLE_OF_CONTENTS_SLASH_COMMAND,
];
