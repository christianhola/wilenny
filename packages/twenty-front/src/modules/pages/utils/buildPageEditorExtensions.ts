import { Blockquote } from '@/advanced-text-editor/extensions/blockquote/Blockquote';
import { RichTextDividerNode } from '@/advanced-text-editor/extensions/blocks/RichTextDividerNode';
import { RichTextColor } from '@/advanced-text-editor/extensions/rich-text-color/RichTextColor';
import { BlockReorder } from '@/pages/extensions/BlockReorder';
import { CommentMarkWithDecoration } from '@/pages/extensions/CommentMark';
import { PagePaste } from '@/pages/extensions/PagePaste';
import { SubPageNode } from '@/pages/extensions/SubPageNode';
import { DatabaseNode } from '@/pages/extensions/DatabaseNode';
import { ColumnsNode, ColumnNode } from '@/pages/extensions/PageColumns';
import { TableOfContentsNode } from '@/pages/extensions/TableOfContentsNode';
import { ToggleNode } from '@/advanced-text-editor/extensions/toggle/ToggleNode';
import { PageSelection } from '@/pages/extensions/PageSelection';
import { PageShortcuts } from '@/pages/extensions/PageShortcuts';
import { EmptyBlockHint } from '@/advanced-text-editor/extensions/empty-block-hint/EmptyBlockHint';
import { SlashCommand } from '@/advanced-text-editor/extensions/slash-command/SlashCommand';
import { PAGE_SLASH_COMMANDS } from '@/pages/constants/pageSlashCommands';
import { type AnyExtension } from '@tiptap/core';
import { MentionTag } from '@/mention/extensions/MentionTag';
import { MentionSuggestion } from '@/mention/extensions/MentionSuggestion';
import { type AdvancedTextEditorExtensionContext } from '@/advanced-text-editor/types/AdvancedTextEditorExtensionContext';
import { PageImage } from '@/pages/extensions/PageImage';
import { VideoNode } from '@/pages/extensions/VideoNode';
import { ComingSoonNode } from '@/pages/extensions/ComingSoonNode';
import { UploadExtension } from '@/advanced-text-editor/extensions/upload/UploadExtension';
import { Bold } from '@tiptap/extension-bold';
import { Code } from '@tiptap/extension-code';
import { CodeBlock } from '@tiptap/extension-code-block';
import { Heading } from '@tiptap/extension-heading';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { ListKit } from '@tiptap/extension-list';
import { Strike } from '@tiptap/extension-strike';
import { TableKit } from '@tiptap/extension-table';
import { TextStyle } from '@tiptap/extension-text-style';
import { Underline } from '@tiptap/extension-underline';
import { isStorableRichTextUrl } from 'twenty-shared/utils';

export const buildPageEditorExtensions = (
  context: AdvancedTextEditorExtensionContext = {},
): AnyExtension[] => [
  Bold,
  Italic,
  Strike,
  Underline,
  Code,
  TextStyle,
  RichTextColor,
  Heading.configure({ levels: [1, 2, 3] }),
  ListKit.configure({ taskItem: { nested: true } }),
  Blockquote,
  CodeBlock,
  RichTextDividerNode,
  TableKit.configure({ table: { resizable: true } }),
  Link.configure({
    openOnClick: false,
    isAllowedUri: isStorableRichTextUrl,
  }),
  CommentMarkWithDecoration,
  SubPageNode,
  DatabaseNode,
  ToggleNode,
  ColumnsNode,
  ColumnNode,
  TableOfContentsNode,
  SlashCommand.configure({
    commands: PAGE_SLASH_COMMANDS as never,
    sortByRecency: true,
  }),
  BlockReorder,
  PageShortcuts,
  PageSelection,
  PagePaste,
  PageImage,
  VideoNode,
  ComingSoonNode,
  MentionTag,
  MentionSuggestion,
  UploadExtension.configure({
    onImageUpload: context.onImageUpload,
    onImageUploadError: context.onImageUploadError,
    onFileUpload: context.onFileUpload,
    onFileUploadError: context.onFileUploadError,
  }),
  EmptyBlockHint,
];
