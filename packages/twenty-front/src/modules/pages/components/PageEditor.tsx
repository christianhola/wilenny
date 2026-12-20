import { AdvancedTextEditor } from '@/advanced-text-editor/components/AdvancedTextEditor';
import { AdvancedTextEditorBlockHandle } from '@/advanced-text-editor/components/AdvancedTextEditorBlockHandle';
import { useAdvancedTextEditor } from '@/advanced-text-editor/hooks/useAdvancedTextEditor';
import { getStorableEditorDocument } from '@/advanced-text-editor/utils/getStorableEditorDocument';
import { PAGE_EDITOR_PROFILE } from '@/pages/constants/pageEditorProfile';
import {
  normalizeBlockContent,
  useBlocksForPage,
  usePageBlocks,
  usePages,
} from '@/pages/hooks/usePages';
import { PageBubbleMenu, PageHistoryBar } from '@/pages/components/PageBubbleMenu';
import { PageBlockContextMenu } from '@/pages/components/PageBlockContextMenu';
import { PageSelectionBar } from '@/pages/components/PageSelectionBar';
import { PageEditorContext } from '@/pages/utils/pageEditorContext';
import { MAX_PAGE_DEPTH } from '@/pages/constants/pageSubPage';
import { getPageHistoryState, savePageHistoryState } from '@/pages/utils/pageHistory';
import { setCreateSubPageHandler, setOpenSubPageHandler } from '@/pages/utils/pageSubPageRegistry';
import { PageCover } from '@/pages/components/PageCover';
import { PageBlockInsertMenu } from '@/pages/components/PageBlockInsertMenu';
import { PageCommentsPanel } from '@/pages/components/PageCommentsPanel';
import { PageObjectsErrorState } from '@/pages/components/PageObjectsErrorState';
import { PAGE_COMMENT_OBJECT_NAME_SINGULAR, PAGE_VERSION_OBJECT_NAME_SINGULAR } from '@/pages/constants/pageBlockTypes';
import { getPageObjectAvailability } from '@/pages/utils/pageObjectAvailability';
import {
  PageCommentsProvider,
  PageVersionsProvider,
  usePageCommentsContext,
  usePageVersionsContext,
} from '@/pages/utils/pageCollaborationContext';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { PageHeaderMenu } from '@/pages/components/PageHeaderMenu';
import { PageIconPicker } from '@/pages/components/PageIconPicker';
import { type PageRecord } from '@/pages/types/PageBlockRecord';
import {
  buildDocumentFromBlocks,
  type PageBlockDraft,
  extractBlockDraftsFromDocument,
  getEmptyParagraphRichText,
} from '@/pages/utils/pageDocument';
import {
  clearLocalPageDraft,
  readLocalPageDraft,
  saveLocalPageDraft,
  type PageLocalDraft,
} from '@/pages/utils/pageLocalDraft';
import {
  PAGE_SAVE_MAX_AUTOMATIC_RETRIES,
  PAGE_SAVE_RETRY_DELAYS_MS,
  type PageSaveState,
} from '@/pages/utils/pageSaveState';
import { PageSaveStatus, StyledDirtyDot } from '@/pages/components/PageSaveStatus';
import { PageConflictDialog } from '@/pages/components/PageConflictDialog';
import { PageRecoveryBanner } from '@/pages/components/PageRecoveryBanner';
import { downloadPageExport } from '@/pages/utils/pageExport';
import { buildPageTree, getAncestorChain, getDescendantIds, getPageDepth } from '@/pages/utils/pageTree';
import { styled } from '@linaria/react';
import { gql } from '@apollo/client';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type Editor } from '@tiptap/core';
import { useLingui } from '@lingui/react/macro';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useCallback, useEffect, useMemo, useRef, useState, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { IconArrowLeft, IconArrowRight, IconComment, IconEye, IconEyeOff, IconHistory, IconInfoCircle, IconLock, IconSearch, IconSparkles } from 'twenty-ui/icon';
import { LightIconButton } from 'twenty-ui/components/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useDirectFileUpload } from '@/file/hooks/useDirectFileUpload';
import { useMentionSearch } from '@/mention/hooks/useMentionSearch';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { AiChatSurfaceView } from '@/ai-chat/instance/components/AiChatSurfaceView';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useSelectAiChatThreadFromNewChat } from '@/ai-chat/hooks/useSelectAiChatThreadFromNewChat';
import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { currentUserState } from '@/auth/states/currentUserState';
import { FileFolder } from '~/generated-metadata/graphql';
import { useDebouncedCallback } from 'use-debounce';

const StyledPageShell = styled.div`
  background-color: ${themeCssVariables.background.primary};
  width: 100%;
`;

const StyledPage = styled.div`
  box-sizing: content-box;
  margin: 0 auto;
  max-width: 720px;
  padding: 0 ${themeCssVariables.spacing[12]} calc(${themeCssVariables.spacing[24]} * 2);
  position: relative;
  width: 100%;

  @media (max-width: 767px) {
    padding: 0 ${themeCssVariables.spacing[6]} ${themeCssVariables.spacing[16]};
  }
`;

const StyledTopSpace = styled.div`
  height: ${themeCssVariables.spacing[12]};

  @media (max-width: 767px) {
    height: ${themeCssVariables.spacing[8]};
  }
`;

const StyledBreadcrumbs = styled.nav`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-wrap: nowrap;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  height: ${themeCssVariables.spacing[5]};
  line-height: ${themeCssVariables.spacing[5]};
  margin-bottom: ${themeCssVariables.spacing[4]};
  overflow-x: auto;
  scrollbar-width: none;
  white-space: nowrap;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const StyledCrumb = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  gap: ${themeCssVariables.spacing[1]};
  height: ${themeCssVariables.spacing[5]};
  padding: 0;
  text-decoration: none;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid var(--t-color-lime9);
    outline-offset: 2px;
  }
`;

const StyledCrumbCurrent = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: inline-flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  height: ${themeCssVariables.spacing[5]};
  padding: 0;
`;

const StyledCrumbSeparator = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;
  margin: 0 ${themeCssVariables.spacing[1]};
`;

const StyledCrumbEllipsis = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  font: inherit;
  height: ${themeCssVariables.spacing[5]};
  padding: 0 ${themeCssVariables.spacing[1]};
  transition: background-color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledCrumbMenuWrap = styled.span`
  position: relative;
`;

const StyledCrumbMenu = styled.div`
  animation: page-crumb-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  left: 0;
  min-width: 180px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  transform-origin: top left;
  z-index: 30;

  @keyframes page-crumb-in {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const StyledCrumbMenuItem = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
  transition: background-color 140ms ease;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledHeaderActions = styled.div`
  align-items: flex-start;
  display: flex;
  justify-content: flex-end;
  opacity: 0;
  position: absolute;
  right: ${themeCssVariables.spacing[6]};
  top: 0;
  transition: opacity 140ms ease;
  z-index: 5;

  ${StyledPage}:hover & {
    opacity: 1;
  }

  @media (max-width: 767px) {
    opacity: 1;
    right: ${themeCssVariables.spacing[4]};
  }
`;

const StyledIconRow = styled.div`
  position: relative;
  z-index: 2;
`;

const StyledTitleRow = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[8]};
`;

const StyledTitleInput = styled.input`
  background: transparent;
  border: none;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: 'Manrope', ${themeCssVariables.font.family};
  font-size: calc(${themeCssVariables.font.size.xxl} * 1.5);
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.01em;
  line-height: 1.2;
  min-width: 0;
  outline: none;
  padding: 0 0 ${themeCssVariables.spacing[3]} 0;
  width: 100%;

  &:focus-visible {
    outline: 2px solid var(--t-color-lime9);
    outline-offset: 2px;
  }

  &::placeholder {
    color: ${themeCssVariables.font.color.extraLight};
  }

  &:disabled {
    color: ${themeCssVariables.font.color.tertiary};
  }

  @media (max-width: 767px) {
    font-size: calc(${themeCssVariables.font.size.xxl} * 1.25);
  }
`;

const WILENNY_LIME_BAR = 'var(--t-color-lime9)';

const StyledEditorContainer = styled.div`
  position: relative;
  width: 100%;

  /* Sólo en páginas: tipografía y ritmo del editor (no toca notas ni CRM) */
  .tiptap {
    font-size: 16px;
    line-height: 1.5;
    max-width: 100%;
    overflow-x: auto;

    h1,
    h2,
    h3 {
      font-family: 'Manrope', ${themeCssVariables.font.family};
      font-weight: 700;
      letter-spacing: -0.01em;
    }

    h1 {
      font-size: var(--editor-heading-1-font-size, ${themeCssVariables.font.size.xl});
      line-height: 1.25;
      margin-top: ${themeCssVariables.spacing[8]};
    }

    h2 {
      font-size: var(--editor-heading-2-font-size, ${themeCssVariables.font.size.xl});
      line-height: 1.3;
      margin-top: ${themeCssVariables.spacing[6]};
    }

    h3 {
      font-size: var(--editor-heading-3-font-size, ${themeCssVariables.font.size.lg});
      line-height: 1.35;
      margin-top: ${themeCssVariables.spacing[5]};
    }

    :is(p, li[data-checked] > div > p) {
      margin-bottom: ${themeCssVariables.spacing[1]};
      padding: 0 ${themeCssVariables.spacing[1]};
    }

    ul,
    ol {
      margin-bottom: ${themeCssVariables.spacing[1]};
    }

    li {
      margin-bottom: ${themeCssVariables.spacing['0.5']};
      padding: 0 ${themeCssVariables.spacing[1]};
      border-radius: ${themeCssVariables.border.radius.sm};
      transition: background-color 140ms ease;
    }

    :is(p, h1, h2, h3, blockquote, pre, li) {
      border-radius: ${themeCssVariables.border.radius.sm};
      transition: background-color 140ms ease;
    }

    :is(p, h1, h2, h3, blockquote, pre, li):hover {
      background-color: ${themeCssVariables.background.transparent.light};
    }

    blockquote {
      border-left: 3px solid ${themeCssVariables.border.color.medium};
      font-size: 16px;
      margin: ${themeCssVariables.spacing[2]} 0
        ${themeCssVariables.spacing[2]} 0;
      padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[4]};
    }

    pre {
      font-size: 13px;
      line-height: 1.6;
      margin: ${themeCssVariables.spacing[2]} 0;
      max-height: 400px;
      overflow: auto;
      padding: ${themeCssVariables.spacing[4]};
    }

    pre code {
      font-size: 13px;
      line-height: 1.6;
    }

    .node-image,
    .node-file {
      box-sizing: border-box;
      max-width: 100%;

      img {
        display: block;
        height: auto;
        max-height: 420px;
        max-width: 100%;
        object-fit: cover;
        width: 100%;
      }
    }

    .tableWrapper {
      max-width: 100%;
    }

    table {
      box-sizing: border-box;
      font-size: 13px;
      max-width: 100%;

      td,
      th {
        font-size: 13px;
      }
    }

    .block-divider {
      margin: ${themeCssVariables.spacing[6]} 0;
    }

    /* Columnas (pieza 9a): barra fina al pasar el ratón, tokens Twenty.
       La barra va fuera del flujo (absolute) para que al aparecer no
       empuje el texto hacia abajo. */
    .block-columns {
      box-sizing: border-box;
      align-items: flex-start;
      gap: ${themeCssVariables.spacing[3]};
      max-width: 100%;
    }

    .page-column {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-width: 0;
      padding-top: ${themeCssVariables.spacing[5]};
      position: relative;
    }

    .page-column-toolbar {
      align-items: center;
      display: flex;
      gap: ${themeCssVariables.spacing[1]};
      height: ${themeCssVariables.spacing[5]};
      justify-content: flex-end;
      opacity: 0;
      position: absolute;
      right: 0;
      top: 0;
      transition: opacity 140ms ease;
      z-index: 3;
    }

    .page-column:hover .page-column-toolbar,
    .page-column:focus-within .page-column-toolbar {
      opacity: 1;
    }

    .page-column-toolbar[data-editable='false'] {
      display: none;
    }

    .page-column-toolbar-button {
      align-items: center;
      background: transparent;
      border: 1px solid ${themeCssVariables.border.color.light};
      border-radius: ${themeCssVariables.border.radius.sm};
      color: ${themeCssVariables.font.color.secondary};
      cursor: pointer;
      display: flex;
      font-family: ${themeCssVariables.font.family};
      font-size: ${themeCssVariables.font.size.sm};
      height: ${themeCssVariables.spacing[5]};
      justify-content: center;
      padding: 0;
      width: ${themeCssVariables.spacing[5]};

      &:hover:not(:disabled) {
        background-color: ${themeCssVariables.background.transparent.light};
        color: ${themeCssVariables.font.color.primary};
      }

      &:focus-visible {
        outline: 2px solid ${themeCssVariables.accent.accent9};
        outline-offset: 2px;
      }

      &:disabled {
        cursor: default;
        opacity: 0.35;
      }
    }

    .page-column-content {
      min-width: 0;
      width: 100%;
    }

    .page-column-content :is(img, table, .node-image, .node-file) {
      max-width: 100%;
    }

    @media (max-width: 520px) {
      .block-columns { flex-direction: column; }
      .page-column { width: 100%; }
      .page-column-toolbar { opacity: 1; }
    }

    /* Flecha del toggle: foco visible con lima Wilenny */
    .toggle-block-button:focus-visible {
      outline: 2px solid ${WILENNY_LIME_BAR};
      outline-offset: 2px;
    }

    /* Bloque seleccionado: barra lima a la izquierda, sin fondo azul */
    .ProseMirror-selectednode {
      outline: none !important;
      box-shadow: inset 2px 0 0 ${WILENNY_LIME_BAR};
    }

    :is(
      p,
      h1,
      h2,
      h3,
      ul,
      ol,
      li,
      blockquote,
      pre,
      .block-section,
      .block-columns,
      .block-button-wrapper
    ).ProseMirror-selectednode {
      background-color: transparent;
    }

    .block-divider.ProseMirror-selectednode {
      box-shadow: inset 2px 0 0 ${WILENNY_LIME_BAR};
    }
  }

  .drop-cursor {
    background-color: ${WILENNY_LIME_BAR};
    height: 2px !important;
    margin-bottom: -1px;
    margin-top: -1px;
  }

  /* Bloque arrastrado: elevado con sombra mientras se mueve */
  .tiptap [data-dragging='true'] {
    box-shadow: ${themeCssVariables.boxShadow.strong};
    position: relative;
    z-index: 2;
  }

  /* El resto de bloques se aparta en 140 ms sin saltos */
  .tiptap > :is(p, h1, h2, h3, ul, ol, pre, blockquote, table, hr) {
    transition:
      background-color 140ms ease,
      transform 140ms ease;
  }

  /* Bloque hijo (anidado): sangría de 24 px */
  .tiptap .block-nested {
    margin-left: ${themeCssVariables.spacing[6]};
  }

  /* Selección múltiple: barra lima de 2 px como la de un solo bloque */
  .tiptap .page-block-selected {
    box-shadow: inset 2px 0 0 ${WILENNY_LIME_BAR};
  }

  /* Marca de comentario pendiente: subrayado lima fino */
  .tiptap .page-comment-mark {
    text-decoration: underline;
    text-decoration-color: ${WILENNY_LIME_BAR};
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  /* Asa de seis puntos (DragHandle) con punto lima y cursor de mano */
  [data-drag-handle] {
    cursor: grab;
    transition: opacity 140ms ease;
  }

  [data-drag-handle]:active {
    cursor: grabbing;
  }

  [data-drag-handle] button {
    cursor: grab;
  }

  [data-drag-handle] button:active {
    cursor: grabbing;
  }
`;

const StyledEndInsertRow = styled.div`
  display: flex;
  justify-content: flex-start;
  padding-top: ${themeCssVariables.spacing[2]};
`;

const StyledLockedNotice = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledEmptyCoverActions = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  margin-bottom: ${themeCssVariables.spacing[2]};
  opacity: 0;
  transition: opacity 140ms ease;

  ${StyledPage}:hover & {
    opacity: 1;
  }

  @media (max-width: 767px) {
    opacity: 1;
  }
`;

const StyledAddCoverButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.secondary};
  }
`;

/* Página vacía: marca tenue y texto de ayuda, sólo si no hay bloques reales */
const StyledEmptyState = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding-top: ${themeCssVariables.spacing[4]};
  pointer-events: none;
`;

const StyledEmptyLogo = styled.img`
  height: 48px;
  opacity: 0.18;
  width: 48px;
`;

const StyledNotice = styled.div`
  animation: page-notice-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  bottom: calc(${themeCssVariables.spacing[16]} + env(safe-area-inset-bottom, 0px));
  box-shadow: ${themeCssVariables.boxShadow.strong};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  left: 50%;
  max-width: calc(100vw - ${themeCssVariables.spacing[8]});
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  position: fixed;
  transform: translateX(-50%);
  z-index: 90;

  @keyframes page-notice-in {
    from {
      opacity: 0;
      transform: translateX(-50%) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translateX(-50%) scale(1);
    }
  }
`;

const buildDocumentDraftsToDoc = (drafts: PageBlockDraft[]): ReturnType<typeof buildDocumentFromBlocks> => {
  const content = drafts.map((draft) => {
    try {
      const parsed = JSON.parse(draft.content.tiptap ?? '{}') as {
        content?: unknown[];
      };
      return parsed.content?.[0] as never;
    } catch {
      return { type: 'paragraph' } as never;
    }
  });
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] } as ReturnType<
    typeof buildDocumentFromBlocks
  >;
};

const docToPlainText = (doc: unknown): string => {
  const lines: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const record = node as { text?: string; content?: unknown[] };
    if (typeof record.text === 'string') {
      lines.push(record.text);
      return;
    }
    if (Array.isArray(record.content)) {
      record.content.forEach(walk);
    }
  };
  walk(doc);
  return lines.join(' ');
};

type PageEditorProps = {
  page: PageRecord;
};

const PageEditorContent = ({
  page,
  missingOptional,
}: PageEditorProps & { missingOptional: string[] }) => {
  const { t } = useLingui();
  const { openDialog, closeDialog } = useDialog();
  const theme = useTheme();
  const { uploadFile } = useDirectFileUpload();
  const { searchMentionRecords } = useMentionSearch();
  const currentUser = useAtomStateValue(currentUserState.atom);
  const { versions, saveVersion, isLoadingVersions } = usePageVersionsContext();
  const {
    comments,
    isLoadingComments,
    createComment,
    resolveComment,
    reopenComment,
  } = usePageCommentsContext();
  const canUseComments = !missingOptional.includes(PAGE_COMMENT_OBJECT_NAME_SINGULAR);
  const canUseVersions = !missingOptional.includes(PAGE_VERSION_OBJECT_NAME_SINGULAR);
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const aiChatInstanceId = useId();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState.atom);
  const { selectAiChatThreadFromNewChat } = useSelectAiChatThreadFromNewChat();
  const lastVersionDocumentRef = useRef<string | null>(null);
  const navigate = useNavigate();
  const { pages, updatePage, deletePage, createPage } = usePages();
  const {
    blocks,
    isLoadingBlocks,
    blocksError,
    persistDrafts,
    clearConflictBlock,
    fetchStoredBlocks,
    refetchBlocks,
  } = usePageBlocks(page.id);
  const { createBlock } = useBlocksForPage(page.id);
  const [title, setTitle] = useState(page.title ?? '');
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [isReadMode, setIsReadMode] = useState(false);
  const [pageSearchQuery, setPageSearchQuery] = useState('');
  const [pageSearchMatches, setPageSearchMatches] = useState<number[]>([]);
  const [pageSearchIndex, setPageSearchIndex] = useState(0);
  const [isCustomizeCoverOpen, setIsCustomizeCoverOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isCrumbMenuOpen, setIsCrumbMenuOpen] = useState(false);
  const apolloClient = useApolloCoreClient();
  const initializedRef = useRef(false);
  const titleRef = useRef(page.title ?? '');
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const isLocked = page.isLocked === true;
  const hasCover = isDefined(page.coverImageUrl) && page.coverImageUrl !== null;



  const initialContent = useMemo(() => {
    if (blocks.length === 0) {
      return {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      };
    }
    return buildDocumentFromBlocks(blocks);
  }, [page.id]);

  const [localDraftOffer, setLocalDraftOffer] = useState<PageLocalDraft | null>(null);
  const [isConflictDialogOpen, setIsConflictDialogOpen] = useState(false);
  const [serverVersionText, setServerVersionText] = useState('');
  const [saveState, setSaveState] = useState<PageSaveState>({
    status: 'idle',
    lastSavedAt: null,
    retryCount: 0,
  });

  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;
  const knownUpdatedAtRef = useRef<string | null>(null);
  const knownSeededRef = useRef(false);
  const latestDraftsRef = useRef<PageBlockDraft[] | null>(null);
  const saveInFlightRef = useRef(false);
  const retryTimerRef = useRef<number | null>(null);
  const conflictBlockedRef = useRef(false);
  const dirtyRef = useRef(false);
  const lastEditorRef = useRef<Editor | null>(null);
  const flushPendingSaveRef = useRef<(() => Promise<void>) | null>(null);

  const localSaveDebounced = useDebouncedCallback(
    (drafts: PageBlockDraft[]) => {
      saveLocalPageDraft(page.id, drafts);
    },
    800,
  );

  const flushPendingSave = useCallback(async (): Promise<void> => {
    const editor = lastEditorRef.current;
    if (!editor || isLocked) return;
    const drafts =
      latestDraftsRef.current ??
      extractBlockDraftsFromDocument(getStorableEditorDocument(editor));
    latestDraftsRef.current = drafts;
    localSaveDebounced(drafts);
    if (conflictBlockedRef.current) return;
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    setSaveState((prev) => ({ ...prev, status: 'saving' }));
    try {
      await persistDrafts(drafts, {
        knownUpdatedAt: knownUpdatedAtRef.current,
      });
      saveInFlightRef.current = false;
      localSaveDebounced.cancel();
      clearLocalPageDraft(page.id);
      setLocalDraftOffer(null);
      try {
        const storedBlocks = await fetchStoredBlocks();
        knownUpdatedAtRef.current = storedBlocks.reduce<string | null>(
          (max, block) => {
            const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
            return updatedAt && (max === null || updatedAt > max) ? updatedAt : max;
          },
          null,
        );
        knownSeededRef.current = true;
      } catch {
        knownUpdatedAtRef.current = null;
      }
      void refetchBlocks().then(() => {});
      const pending = latestDraftsRef.current;
      if (pending && JSON.stringify(pending) !== JSON.stringify(drafts)) {
        setSaveState((prev) => ({ ...prev, status: 'dirty' }));
        setTimeout(() => {
          void flushPendingSaveRef.current?.();
        }, 800);
      } else {
        latestDraftsRef.current = null;
        dirtyRef.current = false;
        try {
          const versionDoc = JSON.stringify(
            getStorableEditorDocument(lastEditorRef.current ?? editor),
          );
          if (versionDoc !== lastVersionDocumentRef.current) {
            lastVersionDocumentRef.current = versionDoc;
            void saveVersion(versionDoc);
          }
        } catch {
          // Ignore version history errors.
        }
        setSaveState({ status: 'saved', lastSavedAt: Date.now(), retryCount: 0 });
      }
    } catch (error) {
      saveInFlightRef.current = false;
      const code = (error as { code?: string } | null)?.code;
      if (code === 'PAGE_SAVE_CONFLICT') {
        conflictBlockedRef.current = true;
        setSaveState((prev) => ({ ...prev, status: 'conflict' }));
        try {
          const serverBlocks = await fetchStoredBlocks();
          const serverDoc = buildDocumentFromBlocks(serverBlocks);
          setServerVersionText(docToPlainText(serverDoc));
        } catch {
          setServerVersionText('');
        }
        setIsConflictDialogOpen(true);
        openDialog('page-save-conflict');
        return;
      }
      const attempts = saveStateRef.current.retryCount;
      if (attempts < PAGE_SAVE_MAX_AUTOMATIC_RETRIES) {
        const delay = PAGE_SAVE_RETRY_DELAYS_MS[attempts];
        setSaveState((prev) => ({
          ...prev,
          status: 'error',
          retryCount: prev.retryCount + 1,
        }));
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          void flushPendingSaveRef.current?.();
        }, delay);
      } else {
        setSaveState((prev) => ({ ...prev, status: 'error' }));
      }
    }
  }, [fetchStoredBlocks, isLocked, localSaveDebounced, page.id, persistDrafts, refetchBlocks]);

  flushPendingSaveRef.current = flushPendingSave;

  const saveBlocks = useDebouncedCallback(
    (editor: Editor) => {
      const drafts = extractBlockDraftsFromDocument(
        getStorableEditorDocument(editor),
      );
      latestDraftsRef.current = drafts;
      dirtyRef.current = true;
      if (!conflictBlockedRef.current) {
        setSaveState((prev) =>
          prev.status === 'saving' || prev.status === 'conflict'
            ? prev
            : { ...prev, status: 'dirty' },
        );
      }
      localSaveDebounced(drafts);
      void flushPendingSaveRef.current?.();
    },
    800,
  );

  const handleUpdate = useCallback(
    (editor: Editor) => {
      if (isLocked) return;
      lastEditorRef.current = editor;
      // Punto lima inmediato: hay cambios sin guardar hasta que el
      // autoguardado (800 ms) pone la petición en vuelo.
      if (!conflictBlockedRef.current) {
        setSaveState((prev) =>
          prev.status === 'saving' || prev.status === 'conflict'
            ? prev
            : { ...prev, status: 'dirty' },
        );
      }
      saveBlocks(editor);
    },
    [saveBlocks, isLocked],
  );

  const handleBlur = useCallback(() => {
    if (isLocked) return;
    void flushPendingSaveRef.current?.();
  }, [isLocked]);

  const areLatestDraftsSaved = (a: PageBlockDraft[], b: PageBlockDraft[]): boolean =>
    JSON.stringify(a) === JSON.stringify(b);

  const navigateAndFlush = useCallback(
    async (to: string) => {
      await flushPendingSaveRef.current?.();
      navigate(to);
    },
    [navigate],
  );

  useEffect(() => {
    setTitle(page.title ?? '');
    titleRef.current = page.title ?? '';
    initializedRef.current = false;
    knownUpdatedAtRef.current =
      blocks.reduce<string | null>((max, block) => {
        const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
        return updatedAt && (max === null || updatedAt > max) ? updatedAt : max;
      }, null) ?? page.updatedAt ?? null;
    latestDraftsRef.current = null;
    dirtyRef.current = false;
    conflictBlockedRef.current = false;
    knownSeededRef.current = false;
    setSaveState({ status: 'idle', lastSavedAt: null, retryCount: 0 });
    setLocalDraftOffer(null);
    setIsConflictDialogOpen(false);
    const localDraft = readLocalPageDraft(page.id);
    if (localDraft && blocks.length > 0) {
      // Compara contra la marca de bloques en hora de cliente: la copia
      // local se escribió con el reloj del cliente; la comparación se
      // hace con la última marca conocida de servidor solo como señal,
      // pero la decisión es: contenido distinto al guardado => ofrecer.
      const serverDrafts = blocks.map((block) => ({
        type: block.type ?? 'paragraph',
        content: block.content ?? getEmptyParagraphRichText(),
      }));
      const differs =
        JSON.stringify(localDraft.drafts) !== JSON.stringify(serverDrafts);
      if (differs) {
        setLocalDraftOffer(localDraft);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id]);

  // Siembra la marca conocida cuando los bloques terminan de cargar (el
  // efecto de init corre antes de tenerlos) y reevalúa la copia local
  // contra la marca real del servidor. Solo una vez por página.
  useEffect(() => {
    if (knownSeededRef.current || isLoadingBlocks) return;
    knownSeededRef.current = true;
    const maxBlockUpdatedAt = blocks.reduce<number>((max, block) => {
      const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
      if (!updatedAt) return max;
      const parsed = Date.parse(updatedAt);
      return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 0);
    const maxUpdatedAt = blocks.reduce<string | null>((max, block) => {
      const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
      return updatedAt && (max === null || updatedAt > max) ? updatedAt : max;
    }, null);
    if (maxUpdatedAt !== null) {
      knownUpdatedAtRef.current = maxUpdatedAt;
    }
    void maxBlockUpdatedAt;
    const localDraft = readLocalPageDraft(page.id);
    if (localDraft && blocks.length > 0) {
      // Mismo criterio que en init: contenido distinto al del servidor.
      const serverDrafts = blocks.map((block) => ({
        type: block.type ?? 'paragraph',
        content: block.content ?? getEmptyParagraphRichText(),
      }));
      const differs =
        JSON.stringify(localDraft.drafts) !== JSON.stringify(serverDrafts);
      if (differs) {
        setLocalDraftOffer((prev) => prev ?? localDraft);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, isLoadingBlocks, page.id]);

  // Vaciar el guardado al perder el foco de la ventana o al ocultarla.
  useEffect(() => {
    const onWindowBlur = () => {
      void flushPendingSaveRef.current?.();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingSaveRef.current?.();
      }
    };
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const editor = useAdvancedTextEditor(
    {
      profile: PAGE_EDITOR_PROFILE,
      placeholder: t`Write something, or press "/" for commands`,
      readonly: isLocked || isReadMode,
      defaultValue: undefined,
      content: initialContent,
      onUpdate: handleUpdate,
      onBlur: handleBlur,
      onImageUpload: async (file) => {
        const uploaded = await uploadFile(file, {
          fileFolder: FileFolder.FilesField,
        });
        return { fileId: uploaded.id, url: uploaded.url };
      },
      onImageUploadError: (error) => {
        // eslint-disable-next-line no-console
        console.error('Page image upload failed', error);
      },
    },
    [page.id, isLocked, isReadMode],
  );

  useEffect(() => {
    if (isDefined(editor)) {
      editor.extensionStorage['mention-suggestion'].searchMentionRecords =
        searchMentionRecords;
    }
  }, [editor, searchMentionRecords]);

  useEffect(() => {
    if (!isDefined(editor)) return;
    const query = pageSearchQuery.trim().toLowerCase();
    if (!query) {
      setPageSearchMatches([]);
      setPageSearchIndex(0);
      return;
    }
    const text = editor.state.doc.textContent.toLowerCase();
    const matches: number[] = [];
    let pos = 0;
    while (true) {
      const index = text.indexOf(query, pos);
      if (index === -1) break;
      matches.push(index);
      pos = index + query.length;
    }
    setPageSearchMatches(matches);
    setPageSearchIndex(0);
    if (matches.length > 0) {
      const first = matches[0];
      editor.commands.setTextSelection({
        from: first + 1,
        to: first + query.length + 1,
      });
      editor.view.focus();
    }
  }, [editor, pageSearchQuery]);

  useEffect(() => {
    if (!isDefined(editor) || pageSearchMatches.length === 0) return;
    const pos = pageSearchMatches[pageSearchIndex];
    const len = pageSearchQuery.trim().length;
    editor.commands.setTextSelection({ from: pos + 1, to: pos + len + 1 });
    editor.view.focus();
  }, [editor, pageSearchIndex]);

  useEffect(() => {
    if (!isDefined(editor) || blocks.length === 0 || initializedRef.current) {
      return;
    }

    const currentDrafts = extractBlockDraftsFromDocument(editor.getJSON());
    const storedDrafts = blocks.map((block) => ({
      type: block.type ?? 'paragraph',
      content: block.content ?? getEmptyParagraphRichText(),
    }));
    const matches =
      currentDrafts.length === storedDrafts.length &&
      currentDrafts.every(
        (draft, index) =>
          draft.type === storedDrafts[index].type &&
          draft.content.tiptap === storedDrafts[index].content.tiptap,
      );

    lastEditorRef.current = editor;
    if (!matches) {
      editor.commands.setContent(
        buildDocumentFromBlocks(blocks),
        {
          emitUpdate: false,
        },
      );
    }
    initializedRef.current = true;
  }, [editor, blocks]);

  const focusFirstBlock = () => {
    const container = editorContainerRef.current;
    if (!container) return;
    const first = container.querySelector<HTMLElement>('.tiptap');
    if (!first) return;
    first.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(first);
    range.collapse(true);
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    titleRef.current = value;
  };

  const saveTitleIfChanged = () => {
    if (isLocked) return;
    if (titleRef.current !== (page.title ?? '')) {
      void updatePage(page.id, { title: titleRef.current });
    }
  };

  const handleIconChange = (icon: string | null) => {
    if (isLocked) return;
    void updatePage(page.id, { icon });
  };

  const handleCoverChange = (input: {
    coverImageUrl?: string | null;
    coverPosition?: number | null;
  }) => {
    if (isLocked) return;
    void updatePage(page.id, input);
  };

  const candidateParents = useMemo(() => {
    const descendantIds = getDescendantIds(pages, page.id);
    const blocked = new Set<string>([page.id, ...descendantIds]);
    const flatten = (
      nodes: ReturnType<typeof buildPageTree>,
      depth: number,
      out: { id: string; label: string; depth: number }[],
    ) => {
      for (const node of nodes) {
        if (!blocked.has(node.page.id)) {
          out.push({
            id: node.page.id,
            label: node.page.title?.trim() ? node.page.title : t`Untitled`,
            depth,
          });
        }
        flatten(node.children, depth + 1, out);
      }
    };
    const out: { id: string; label: string; depth: number }[] = [];
    flatten(buildPageTree(pages), 0, out);
    return out;
  }, [pages, page.id, t]);

  const ancestorChain = useMemo(
    () => getAncestorChain(pages, page.id),
    [pages, page.id],
  );

  const pageDepth = useMemo(() => getPageDepth(pages, page.id), [pages, page.id]);

  // Registra el handler de subpágina para el menú «/» y el asa de seis puntos:
  // sólo existe mientras este editor está montado (páginas), nunca en notas/CRM.
  useEffect(() => {
    setCreateSubPageHandler(async (options?: { open?: boolean }) => {
      const created = await createPage(page.id);
      if (!isDefined(created?.id)) return null;
      if (options?.open) {
        savePageHistoryState(page.id, null);
        void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: created.id }));
      }
      return created.id;
    });
    setOpenSubPageHandler((targetId: string) => {
      savePageHistoryState(page.id, null);
      void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: targetId }));
    });
    return () => {
      setCreateSubPageHandler(null);
      setOpenSubPageHandler(null);
    };
  }, [page.id, createPage, navigate]);

  useEffect(() => {
    const onPopState = () => {
      void flushPendingSaveRef.current?.();
    };
    const onBeforeUnload = () => {
      const editor = lastEditorRef.current;
      if (editor && !page.isLocked) {
        const drafts =
          latestDraftsRef.current ??
          extractBlockDraftsFromDocument(getStorableEditorDocument(editor));
        saveLocalPageDraft(page.id, drafts);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [page.id, page.isLocked]);

  // Al volver a una página (botón atrás): restaura scroll y foco en el mismo bloque.
  // Se reintenta tras montar el contenido hasta que la posición existe.
  useEffect(() => {
    const stored = getPageHistoryState(page.id);
    if (!stored) return;
    let cancelled = false;
    const tryRestore = () => {
      if (cancelled) return;
      const currentEditor = lastEditorRef.current;
      if (!currentEditor) {
        window.requestAnimationFrame(tryRestore);
        return;
      }
      if (stored.scrollY > 0) {
        window.scrollTo(0, stored.scrollY);
      }
      if (stored.anchor !== null && stored.anchor >= 0) {
        const maxPos = currentEditor.state.doc.content.size;
        if (stored.anchor <= maxPos) {
          try {
            currentEditor.commands.setTextSelection(stored.anchor);
            currentEditor.view.focus();
            currentEditor.view.dispatch(
              currentEditor.state.tr.scrollIntoView(),
            );
            return;
          } catch {
            // La posición guardada ya no existe en el documento actual.
          }
        }
      }
      if (stored.scrollY > 0) return;
      window.requestAnimationFrame(tryRestore);
    };
    const raf = window.requestAnimationFrame(tryRestore);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
    // Solo al montar / al cambiar de página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id]);


  const fetchPageBlocks = useCallback(
    async (targetPageId: string) => {
      try {
        const result = await apolloClient.query({
          query: gql`
            query FetchPageBlocksForDuplicate($pageId: UUID!) {
              blocks(filter: { pageId: { eq: $pageId } }, first: 500) {
                edges {
                  node {
                    type
                    content {
                      blocknote
                      markdown
                      tiptap
                    }
                  }
                }
              }
            }
          `,
          variables: { pageId: targetPageId } as never,
          fetchPolicy: 'network-only',
        });
        const edges =
          (result.data as { blocks?: { edges?: unknown[] } } | undefined)
            ?.blocks?.edges ?? [];
        return edges.map((edge) => {
          const node = (
            edge as {
              node: {
                type: string;
                content: unknown;
              };
            }
          ).node;
          return {
            type: node.type,
            content: normalizeBlockContent(node.content),
          };
        });
      } catch {
        return [];
      }
    },
    [apolloClient],
  );

  const copyBlocksToPage = async (
    sourceBlocks: {
      type: string;
      content: { blocknote: string | null; markdown: string; tiptap: string } | null;
    }[],
    targetPageId: string,
  ) => {
    for (const block of sourceBlocks) {
      try {
        await createBlock({
          pageId: targetPageId,
          type: block.type ?? 'paragraph',
          content: block.content ?? getEmptyParagraphRichText(),
          position: 'last',
        } as never);
      } catch {
        // Skip a single block that fails; keep copying the rest.
      }
    }
  };

  const duplicatePage = async () => {
    const copy = await createPage(page.parentPageId ?? null, {
      title: page.title ? `${page.title} (copy)` : t`Untitled (copy)`,
      icon: page.icon ?? null,
      coverImageUrl: page.coverImageUrl ?? null,
      coverPosition: page.coverPosition ?? null,
      isLocked: false,
    });
    if (!isDefined(copy?.id)) return;
    await copyBlocksToPage(
      blocks.map((block) => ({
        type: block.type ?? 'paragraph',
        content: block.content ?? getEmptyParagraphRichText(),
      })),
      copy.id,
    );
    await duplicateSubPages(page.id, copy.id);
  };

  const duplicateSubPages = async (
    sourceParentId: string,
    targetParentId: string,
  ) => {
    const children = pages.filter(
      (candidate) => candidate.parentPageId === sourceParentId,
    );
    for (const child of children) {
      const childCopy = await createPage(targetParentId, {
        title: child.title ?? '',
        icon: child.icon ?? null,
        coverImageUrl: child.coverImageUrl ?? null,
        coverPosition: child.coverPosition ?? null,
        isLocked: false,
      });
      if (!isDefined(childCopy?.id)) continue;
      await copyBlocksToPage(await fetchPageBlocks(child.id), childCopy.id);
      await duplicateSubPages(child.id, childCopy.id);
    }
  };

  const handleDuplicate = async () => {
    await duplicatePage();
  };

  const handleMove = async (parentPageId: string | null) => {
    await updatePage(page.id, { parentPageId });
  };

  const handleToggleLock = async () => {
    await updatePage(page.id, { isLocked: !isLocked });
  };

  const handleDelete = async () => {
    const descendantIds = getDescendantIds(pages, page.id);
    const idsToDelete = [page.id, ...descendantIds];
    for (const id of idsToDelete) {
      await deletePage(id);
    }
    const parentId = page.parentPageId;
    if (isDefined(parentId) && pages.some((candidate) => candidate.id === parentId)) {
      void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: parentId }));
    } else {
      const remaining = pages.find(
        (candidate) => !idsToDelete.includes(candidate.id),
      );
      if (isDefined(remaining)) {
        void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: remaining.id }));
      } else {
        void navigateAndFlush(getAppPath(AppPath.Pages, {}));
      }
    }
  };

  const handleRetrySave = useCallback(() => {
    setSaveState((prev) => ({ ...prev, retryCount: 0, status: 'dirty' }));
    void flushPendingSaveRef.current?.();
  }, []);

  const handleConflictKeepMine = useCallback(async () => {
    clearConflictBlock();
    conflictBlockedRef.current = false;
    setIsConflictDialogOpen(false);
    closeDialog('page-save-conflict');
    knownUpdatedAtRef.current = null;
    await persistDrafts(
      latestDraftsRef.current ??
        (lastEditorRef.current
          ? extractBlockDraftsFromDocument(
              getStorableEditorDocument(lastEditorRef.current),
            )
          : []),
      { force: true },
    );
    await refetchBlocks();
    try {
      const storedBlocks = await fetchStoredBlocks();
      knownUpdatedAtRef.current = storedBlocks.reduce<string | null>((max, block) => {
        const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
        return updatedAt && (max === null || updatedAt > max) ? updatedAt : max;
      }, null);
      knownSeededRef.current = true;
    } catch {
      knownUpdatedAtRef.current = null;
    }
    localSaveDebounced.cancel();
    clearLocalPageDraft(page.id);
    setLocalDraftOffer(null);
    latestDraftsRef.current = null;
    dirtyRef.current = false;
    setSaveState({ status: 'saved', lastSavedAt: Date.now(), retryCount: 0 });
  }, [clearConflictBlock, page.id, persistDrafts, refetchBlocks, fetchStoredBlocks, localSaveDebounced]);

  const handleConflictLoadServer = useCallback(async () => {
    clearConflictBlock();
    conflictBlockedRef.current = false;
    setIsConflictDialogOpen(false);
    closeDialog('page-save-conflict');
    const editor = lastEditorRef.current;
    const serverBlocks = await fetchStoredBlocks();
    if (editor) {
      editor.commands.setContent(buildDocumentFromBlocks(serverBlocks), {
        emitUpdate: false,
      });
    }
    latestDraftsRef.current = null;
    dirtyRef.current = false;
    knownSeededRef.current = true;
    knownUpdatedAtRef.current = serverBlocks.reduce<string | null>((max, block) => {
      const updatedAt = (block as { updatedAt?: string | null }).updatedAt;
      return updatedAt && (max === null || updatedAt > max) ? updatedAt : max;
    }, null);
    localSaveDebounced.cancel();
    clearLocalPageDraft(page.id);
    setLocalDraftOffer(null);
    setSaveState({ status: 'idle', lastSavedAt: null, retryCount: 0 });
  }, [clearConflictBlock, fetchStoredBlocks, page.id, localSaveDebounced]);

  const handleConflictClose = useCallback(() => {
    // Closed without choosing: keep my version in memory, page stays unsaved.
    setIsConflictDialogOpen(false);
    closeDialog('page-save-conflict');
    setSaveState((prev) =>
      prev.status === 'conflict' ? { ...prev, status: 'dirty' } : prev,
    );
  }, []);

  const handleRecoverLocalDraft = useCallback(() => {
    const offer = localDraftOffer;
    if (!offer) return;
    const editor = lastEditorRef.current;
    if (editor) {
      const doc = buildDocumentDraftsToDoc(offer.drafts);
      editor.commands.setContent(doc, { emitUpdate: false });
      latestDraftsRef.current = offer.drafts;
      dirtyRef.current = true;
      setSaveState((prev) =>
        prev.status === 'saving' || prev.status === 'conflict'
          ? prev
          : { ...prev, status: 'dirty' },
      );
      localSaveDebounced(offer.drafts);
    }
    setLocalDraftOffer(null);
  }, [localDraftOffer, localSaveDebounced]);

  const handleDiscardLocalDraft = useCallback(() => {
    clearLocalPageDraft(page.id);
    setLocalDraftOffer(null);
  }, [page.id]);

  const handleCopyContentEmergency = useCallback(async () => {
    const editor = lastEditorRef.current;
    const text = editor ? editor.getText() : '';
    try {
      await navigator.clipboard.writeText(text);
      notify(t`Content copied`);
    } catch {
      setNotice(text);
    }
  }, [t]);

  const handleExport = (format: 'md' | 'html') => {
    downloadPageExport(page.title ?? '', blocks, format);
  };

  const handleCustomize = () => {
    setIsIconPickerOpen(true);
    if (!isLocked) {
      setIsCustomizeCoverOpen(true);
    }
  };

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const notify = useCallback((message: string) => {
    setNotice(message);
  }, []);

  const createSubPage = useCallback(
    async (options?: { open?: boolean }) => {
      const created = await createPage(page.id);
      if (!isDefined(created?.id)) return null;
      if (options?.open) {
        savePageHistoryState(page.id, null);
        void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: created.id }));
      }
      return created.id;
    },
    [createPage, navigate, page.id],
  );

  const pageContextValue = useMemo(
    () => ({ pageId: page.id, notify, createSubPage }),
    [page.id, notify, createSubPage],
  );

  const editorText = isDefined(editor)
    ? (editor.getText() ?? '').trim()
    : '';
  const isEmptyPage = blocks.length === 0 && editorText === '';

  return (
    <PageEditorContext.Provider value={pageContextValue}>
      <StyledPageShell>
        <PageCover
        coverImageUrl={page.coverImageUrl ?? null}
        coverPosition={page.coverPosition ?? null}
        readonly={isLocked}
        isPickerOpen={isCustomizeCoverOpen}
        onPickerOpenChange={setIsCustomizeCoverOpen}
        onChange={handleCoverChange}
      />
      <StyledPage>
        {!hasCover && <StyledTopSpace />}
        <StyledBreadcrumbs aria-label={t`Page path`}>
          {ancestorChain.length > 4 ? (
            <>
              <StyledCrumb
                type="button"
                onClick={() =>
                  void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: ancestorChain[0].id }))
                }
              >
                {ancestorChain[0].icon ? <span aria-hidden>{ancestorChain[0].icon}</span> : null}
                <span>{ancestorChain[0].title?.trim() ? ancestorChain[0].title : t`Untitled`}</span>
              </StyledCrumb>
              <StyledCrumbSeparator aria-hidden>›</StyledCrumbSeparator>
              <StyledCrumbMenuWrap>
                <StyledCrumbEllipsis
                  type="button"
                  aria-label={t`Show more pages in the path`}
                  aria-expanded={isCrumbMenuOpen}
                  onClick={() => setIsCrumbMenuOpen((open) => !open)}
                >
                  …
                </StyledCrumbEllipsis>
                {isCrumbMenuOpen && (
                  <StyledCrumbMenu>
                    {ancestorChain.slice(1, -1).map((ancestor) => (
                      <StyledCrumbMenuItem
                        key={ancestor.id}
                        type="button"
                        onClick={() => {
                          setIsCrumbMenuOpen(false);
                          void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: ancestor.id }));
                        }}
                      >
                        {ancestor.icon ? <span aria-hidden>{ancestor.icon}</span> : null}
                        {ancestor.title?.trim() ? ancestor.title : t`Untitled`}
                      </StyledCrumbMenuItem>
                    ))}
                  </StyledCrumbMenu>
                )}
              </StyledCrumbMenuWrap>
              <StyledCrumbSeparator aria-hidden>›</StyledCrumbSeparator>
              <StyledCrumb
                type="button"
                onClick={() =>
                  void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: ancestorChain[ancestorChain.length - 1].id }))
                }
              >
                {ancestorChain[ancestorChain.length - 1].icon ? <span aria-hidden>{ancestorChain[ancestorChain.length - 1].icon}</span> : null}
                <span>{ancestorChain[ancestorChain.length - 1].title?.trim() ? ancestorChain[ancestorChain.length - 1].title : t`Untitled`}</span>
              </StyledCrumb>
              <StyledCrumbSeparator aria-hidden>›</StyledCrumbSeparator>
            </>
          ) : (
            ancestorChain.map((ancestor) => (
              <span key={ancestor.id} style={{ display: 'inline-flex', flexShrink: 0 }}>
                <StyledCrumb
                  type="button"
                  onClick={() =>
                    void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: ancestor.id }))
                  }
                >
                  {ancestor.icon ? <span aria-hidden>{ancestor.icon}</span> : null}
                  <span>{ancestor.title?.trim() ? ancestor.title : t`Untitled`}</span>
                </StyledCrumb>
                <StyledCrumbSeparator aria-hidden>›</StyledCrumbSeparator>
              </span>
            ))
          )}
          <StyledCrumbCurrent aria-current="page">
            {page.icon ? <span aria-hidden>{page.icon}</span> : null}
            {page.title?.trim() ? page.title : t`Untitled`}
          </StyledCrumbCurrent>
          <PageSaveStatus saveState={saveState} onRetry={handleRetrySave} />
        </StyledBreadcrumbs>
        <StyledHeaderActions>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <IconSearch size={theme.icon.size.sm} />
            <input
              type="search"
              value={pageSearchQuery}
              onChange={(event) => setPageSearchQuery(event.target.value)}
              placeholder={t`Find in page`}
              aria-label={t`Find in page`}
              style={{
                border: '1px solid var(--t-border-color-light, #ddd)',
                borderRadius: 4,
                padding: '2px 6px',
                width: 140,
              }}
            />
            <span aria-live="polite" style={{ fontSize: 12, minWidth: 40 }}>
              {pageSearchMatches.length > 0
                ? `${pageSearchIndex + 1}/${pageSearchMatches.length}`
                : pageSearchQuery.trim()
                  ? t`0/0`
                  : ''}
            </span>
            <LightIconButton
              size="sm"
              emphasis="subtle"
              aria-label={t`Previous match`}
              disabled={pageSearchMatches.length === 0}
              onClick={() =>
                setPageSearchIndex((current) =>
                  pageSearchMatches.length === 0
                    ? 0
                    : (current - 1 + pageSearchMatches.length) %
                      pageSearchMatches.length,
                )
              }
            >
              <IconArrowLeft size={theme.icon.size.sm} />
            </LightIconButton>
            <LightIconButton
              size="sm"
              emphasis="subtle"
              aria-label={t`Next match`}
              disabled={pageSearchMatches.length === 0}
              onClick={() =>
                setPageSearchIndex((current) =>
                  pageSearchMatches.length === 0
                    ? 0
                    : (current + 1) % pageSearchMatches.length,
                )
              }
            >
              <IconArrowRight size={theme.icon.size.sm} />
            </LightIconButton>
          </div>
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`Comments`}
            tooltip={canUseComments ? t`Comments` : t`Comments need the pageComment object`}
            disabled={!canUseComments}
            onClick={() => setIsCommentsOpen((value) => !value)}
          >
            <IconComment size={theme.icon.size.sm} />
          </LightIconButton>
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`Version history`}
            tooltip={canUseVersions ? t`Version history` : t`Version history needs the pageVersion object`}
            disabled={!canUseVersions}
            onClick={() => setIsVersionHistoryOpen((value) => !value)}
          >
            <IconHistory size={theme.icon.size.sm} />
          </LightIconButton>
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`AI chat`}
            onClick={() => setIsAiChatOpen((value) => !value)}
          >
            <IconSparkles size={theme.icon.size.sm} />
          </LightIconButton>
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={isReadMode ? t`Edit page` : t`Read mode`}
            aria-pressed={isReadMode}
            onClick={() => setIsReadMode((value) => !value)}
          >
            {isReadMode ? <IconEyeOff size={theme.icon.size.md} /> : <IconEye size={theme.icon.size.md} />}
          </LightIconButton>
          <PageHeaderMenu
            pageId={page.id}
            pageTitle={page.title ?? ''}
            isLocked={isLocked}
            canAddSubPage={pageDepth < MAX_PAGE_DEPTH}
            onAddSubPage={async () => {
              if (isDefined(editor)) {
                const { doc, schema } = editor.state;
                const subPageType = schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
                if (subPageType) {
                  const createdId = await createSubPage({ open: false });
                  if (isDefined(createdId)) {
                    const node = subPageType.create({ pageId: createdId });
                    const insertPos = doc.content.size;
                    const tr = editor.state.tr.insert(insertPos, node);
                    editor.view.dispatch(tr.scrollIntoView());
                    saveBlocks.flush();
                    savePageHistoryState(page.id, insertPos);
                    void navigateAndFlush(getAppPath(AppPath.Pages, { pageId: createdId }));
                    return;
                  }
                }
              }
              await createSubPage({ open: true });
            }}
            candidateParents={candidateParents}
            onDuplicate={handleDuplicate}
            onMove={handleMove}
            onExport={handleExport}
            onToggleLock={handleToggleLock}
            onDelete={handleDelete}
            onCustomize={handleCustomize}
          />
        </StyledHeaderActions>
        <StyledIconRow>
          <PageIconPicker
            icon={page.icon ?? null}
            onChange={handleIconChange}
            isOpen={isIconPickerOpen}
            onOpenChange={setIsIconPickerOpen}
          />
        </StyledIconRow>
        {isLocked && (
          <StyledLockedNotice role="status">
            <IconLock size={theme.icon.size.md} />
            {t`This page is locked and read-only.`}
          </StyledLockedNotice>
        )}
        {!hasCover && !isLocked && (
          <StyledEmptyCoverActions>
            <StyledAddCoverButton
              type="button"
              onClick={() => setIsCustomizeCoverOpen(true)}
            >
              {t`Add cover`}
            </StyledAddCoverButton>
          </StyledEmptyCoverActions>
        )}
        <StyledTitleRow>
          {saveState.status === 'dirty' && <StyledDirtyDot aria-hidden />}
          <StyledTitleInput
            data-page-editor=""
            value={title}
            placeholder={t`Untitled`}
            aria-label={t`Page title`}
            disabled={isLocked || isReadMode}
            onChange={(event) => handleTitleChange(event.target.value)}
            onBlur={saveTitleIfChanged}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                saveTitleIfChanged();
                focusFirstBlock();
              }
            }}
          />
        </StyledTitleRow>
        {missingOptional.length > 0 && (
          <StyledLockedNotice role="status" data-testid="page-optional-objects-notice">
            <IconInfoCircle size={theme.icon.size.md} />
            <span>
              {t`Some page features are unavailable because the backend is missing: ${missingOptional.join(', ')}.`}
            </span>
          </StyledLockedNotice>
        )}
        {isDefined(blocksError) && (
          <StyledLockedNotice role="alert" data-testid="page-blocks-error">
            <span>
              {t`Could not load page blocks: ${blocksError.message}`}
            </span>
          </StyledLockedNotice>
        )}
        {localDraftOffer && (
          <PageRecoveryBanner
            savedAt={localDraftOffer.savedAt}
            onRecover={handleRecoverLocalDraft}
            onDiscard={handleDiscardLocalDraft}
          />
        )}
        {saveState.status === 'error' &&
          saveState.retryCount >= PAGE_SAVE_MAX_AUTOMATIC_RETRIES && (
            <StyledLockedNotice role="alert">
              <span>{t`Your text is kept on this device.`}</span>
              <button
                type="button"
                data-testid="page-copy-content-emergency"
                onClick={() => void handleCopyContentEmergency()}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  font: 'inherit',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  textUnderlineOffset: 2,
                }}
              >
                {t`Copy content`}
              </button>
            </StyledLockedNotice>
          )}
        <StyledEditorContainer ref={editorContainerRef} data-page-editor="">
          {!isDefined(editor) ? (
            <div>{t`Loading…`}</div>
          ) : (
            <>
              {!isLocked && <PageHistoryBar editor={editor} />}
              <AdvancedTextEditor
                editor={editor}
                readonly={isLocked}
                minHeight={PAGE_EDITOR_PROFILE.minHeight}
                variant={PAGE_EDITOR_PROFILE.variant}
                hideBubbleMenus
              />
              {!isLocked && <PageBubbleMenu editor={editor} />}
              {!isLocked && <PageBlockContextMenu editor={editor} />}
              {!isLocked && (
                <AdvancedTextEditorBlockHandle editor={editor} showInsertButton />
              )}
              {!isLocked && (
                <StyledEndInsertRow>
                  <PageBlockInsertMenu editor={editor} buttonLabel={t`Insert block at end`} />
                </StyledEndInsertRow>
              )}
              {isLoadingBlocks && blocks.length === 0 && (
                <div aria-live="polite">{t`Loading page…`}</div>
              )}
              {!isLocked && <PageSelectionBar editor={editor} />}
              {isDefined(notice) && (
                <StyledNotice role="status" aria-live="polite">
                  {notice}
                </StyledNotice>
              )}
              {isEmptyPage && !isLoadingBlocks && (
                <StyledEmptyState aria-hidden>
                  <StyledEmptyLogo
                    src="/images/branding/wilenny-creature-512.png"
                    alt=""
                  />
                  <span>{t`Start writing, or press /`}</span>
                </StyledEmptyState>
              )}
            </>
          )}
        </StyledEditorContainer>
      {isCommentsOpen && canUseComments && (
        <PageCommentsPanel
          pageId={page.id}
          comments={comments}
          isLoading={isLoadingComments}
          onCreate={async (body) => {
            await createComment({ body });
          }}
          onResolve={async (commentId) => {
            await resolveComment(commentId, currentUser?.id ?? null);
          }}
          onReopen={async (commentId) => {
            await reopenComment(commentId);
          }}
        />
      )}
      {isAiChatOpen && (
        <div
          style={{
            background: 'var(--t-background-primary)',
            border: '1px solid var(--t-border-color-light, #ddd)',
            borderRadius: 8,
            boxShadow: 'var(--t-box-shadow-strong)',
            margin: '16px auto',
            maxWidth: 420,
            padding: 12,
            minHeight: 400,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>{t`AI chat`}</strong>
            <button type="button" onClick={() => setIsAiChatOpen(false)}>
              {t`Close`}
            </button>
          </div>
          <div style={{ flex: 1, minHeight: 300 }}>
            <AiChatSurfaceView
              surface={AI_CHAT_SURFACE.PAGE}
              instanceId={aiChatInstanceId}
              threadId={newAiChatThreadId}
              onThreadChange={selectAiChatThreadFromNewChat}
            />
          </div>
        </div>
      )}
      {isVersionHistoryOpen && canUseVersions && (
        <div
          style={{
            background: 'var(--t-background-primary)',
            border: '1px solid var(--t-border-color-light, #ddd)',
            borderRadius: 8,
            boxShadow: 'var(--t-box-shadow-strong)',
            margin: '16px auto',
            maxWidth: 720,
            padding: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>{t`Version history`}</strong>
            <button type="button" onClick={() => setIsVersionHistoryOpen(false)}>
              {t`Close`}
            </button>
          </div>
          {isLoadingVersions && <div aria-live="polite">{t`Loading versions…`}</div>}
          {!isLoadingVersions && versions.length === 0 && (
            <div>{t`No saved versions yet.`}</div>
          )}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {versions.map((version) => {
              const author =
                (version.createdBy as { name?: string } | null)?.name ??
                t`Unknown`;
              return (
              <li key={version.id} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, opacity: 0.7 }}>
                  {version.createdAt
                    ? new Date(version.createdAt).toLocaleString()
                    : ''}{' '}
                  · {author}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const editorInstance = lastEditorRef.current;
                      if (!editorInstance) return;
                      try {
                        editorInstance.commands.setContent(
                          JSON.parse(version.document ?? '{}'),
                          { emitUpdate: false },
                        );
                        setIsReadMode(true);
                      } catch {
                        // Ignore parse errors.
                      }
                    }}
                  >
                    {t`View`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !window.confirm(
                          t`Restore this version? Current changes may be lost.`,
                        )
                      ) {
                        return;
                      }
                      const editorInstance = lastEditorRef.current;
                      if (!editorInstance) return;
                      try {
                        // Save current state as a new version before restoring.
                        const currentDoc = JSON.stringify(
                          getStorableEditorDocument(editorInstance),
                        );
                        void saveVersion(currentDoc);
                        editorInstance.commands.setContent(
                          JSON.parse(version.document ?? '{}'),
                          { emitUpdate: false },
                        );
                        void flushPendingSaveRef.current?.();
                      } catch {
                        // Ignore parse errors.
                      }
                    }}
                  >
                    {t`Restore`}
                  </button>
                </div>
              </li>
              );
            })}
          </ul>
        </div>
      )}
      </StyledPage>
      </StyledPageShell>
      {isConflictDialogOpen && (
        <PageConflictDialog
          myVersionText={lastEditorRef.current?.getText() ?? ''}
          serverVersionText={serverVersionText}
          onKeepMine={handleConflictKeepMine}
          onLoadServer={handleConflictLoadServer}
          onClose={handleConflictClose}
        />
      )}
    </PageEditorContext.Provider>
  );
};

export const PageEditor = ({ page }: PageEditorProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();
  const isMetadataReady = useAtomStateValue(isMinimalMetadataReadyState);
  const { missingCoreObjects, missingOptionalObjects } = getPageObjectAvailability(
    objectMetadataItems,
  );

  if (!isMetadataReady) {
    return <div>{t`Loading page…`}</div>;
  }

  if (missingCoreObjects.length > 0) {
    return <PageObjectsErrorState missingObjects={missingCoreObjects} />;
  }

  return (
    <PageVersionsProvider
      pageId={page.id}
      available={!missingOptionalObjects.includes(PAGE_VERSION_OBJECT_NAME_SINGULAR)}
    >
      <PageCommentsProvider
        pageId={page.id}
        available={!missingOptionalObjects.includes(PAGE_COMMENT_OBJECT_NAME_SINGULAR)}
      >
        <PageEditorContent page={page} missingOptional={missingOptionalObjects} />
      </PageCommentsProvider>
    </PageVersionsProvider>
  );
};