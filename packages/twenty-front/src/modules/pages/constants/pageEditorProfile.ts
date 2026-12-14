import { type AdvancedTextEditorProfile } from '@/advanced-text-editor/types/AdvancedTextEditorProfile';
import { parseLegacyMarkdownDocument } from '@/advanced-text-editor/utils/parseLegacyMarkdownDocument';
import { buildPageEditorExtensions } from '@/pages/utils/buildPageEditorExtensions';

export const PAGE_EDITOR_PROFILE = {
  chrome: 'document',
  variant: 'note',
  minHeight: 400,
  enableFullScreen: false,
  parseLegacyDocument: parseLegacyMarkdownDocument,
  buildExtensions: () => buildPageEditorExtensions(),
} satisfies AdvancedTextEditorProfile;
