import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/core';
import { BubbleMenu } from '@tiptap/react/menus';
import { isDefined } from 'twenty-shared/utils';
import {
  IconBold,
  IconCode,
  IconEraser,
  IconItalic,
  IconMessage,
  IconPencil,
  IconStrikethrough,
  IconUnderline,
} from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { BubbleMenuIconButton } from '@/advanced-text-editor/components/BubbleMenuIconButton';
import { BubbleMenuSeparator } from '@/advanced-text-editor/components/BubbleMenuSeparator';
import { EditLinkDropdown } from '@/advanced-text-editor/components/EditLinkDropdown';
import { RichTextColorDropdown } from '@/advanced-text-editor/components/RichTextColorDropdown';
import { useTextBubbleState } from '@/advanced-text-editor/hooks/useTextBubbleState';
import { getEditLinkDropdownId } from '@/advanced-text-editor/utils/getEditLinkDropdownId';
import { isTextSelected } from '@/advanced-text-editor/utils/isTextSelected';
import { markBlockWithComment } from '@/pages/utils/pageBlockActions';
import { useEffect, useState } from 'react';

/* Barra flotante de formato sobre la selección de texto (sólo páginas).
   Reutiliza el desplegable de color y el de enlace ya existentes; añade
   resaltado (fondo amarillo vía textStyle), comentario como marcador del
   bloque y limpiar formato. Animación de 140 ms con escala desde 0.96;
   el posicionamiento lo resuelve Floating UI con flip y shift, así la
   barra nunca tapa el teclado ni se sale por los bordes en móvil. */

const StyledBubble = styled.div`
  animation: page-bubble-in 140ms ease;
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  transform-origin: bottom center;

  @keyframes page-bubble-in {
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

const StyledRow = styled.div`
  backdrop-filter: blur(20px);
  background-color: ${themeCssVariables.background.transparent.primary};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow:
    0px 2px 4px 0px ${themeCssVariables.background.transparent.light},
    0px 0px 4px 0px ${themeCssVariables.background.transparent.medium};
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  justify-content: center;
  max-width: 100%;
  padding: ${themeCssVariables.spacing[1]};
`;

const StyledCommentNotice = styled.div`
  background-color: ${themeCssVariables.background.transparent.primary};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  text-align: center;
`;

const useIsHighlighted = (editor: Editor) => {
  const [isHighlighted, setIsHighlighted] = useState(false);
  useEffect(() => {
    const update = () => {
      const attrs = editor.getAttributes('textStyle');
      setIsHighlighted(attrs.backgroundColor === 'yellow');
    };
    update();
    editor.on('selectionUpdate', update);
    editor.on('transaction', update);
    return () => {
      editor.off('selectionUpdate', update);
      editor.off('transaction', update);
    };
  }, [editor]);
  return isHighlighted;
};

type PageBubbleMenuProps = {
  editor: Editor;
  onComment?: () => void;
};

export const PageBubbleMenu = ({ editor, onComment }: PageBubbleMenuProps) => {
  const { t } = useLingui();
  const state = useTextBubbleState(editor);
  const isHighlighted = useIsHighlighted(editor);
  const [showCommentNotice, setShowCommentNotice] = useState(false);

  const handleComment = () => {
    const { from, to } = editor.state.selection;
    const marked = markBlockWithComment(editor, from, to);
    if (marked) {
      setShowCommentNotice(true);
      onComment?.();
      window.setTimeout(() => setShowCommentNotice(false), 2600);
    }
  };

  const toggleHighlight = () => {
    if (isHighlighted) {
      editor
        .chain()
        .focus()
        .setMark('textStyle', { backgroundColor: null })
        .removeEmptyTextStyle()
        .run();
    } else {
      editor
        .chain()
        .focus()
        .setMark('textStyle', { backgroundColor: 'yellow' })
        .removeEmptyTextStyle()
        .run();
    }
  };

  const clearFormatting = () => {
    editor
      .chain()
      .focus()
      .unsetAllMarks()
      .run();
  };

  const handleShouldShow = () => {
    if (editor.isActive('image')) return false;
    return isTextSelected({ editor });
  };

  return (
    <BubbleMenu
      pluginKey="page-text-bubble-menu"
      editor={editor}
      shouldShow={handleShouldShow}
      updateDelay={0}
      options={{
        placement: 'top',
        offset: 8,
        flip: true,
        shift: true,
      }}
    >
      <StyledBubble>
        <StyledRow role="toolbar" aria-label={t`Text formatting`}>
          <BubbleMenuIconButton
            label={t`Bold`}
            Icon={IconBold}
            isActive={state.isBold}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <BubbleMenuIconButton
            label={t`Italic`}
            Icon={IconItalic}
            isActive={state.isItalic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <BubbleMenuIconButton
            label={t`Underline`}
            Icon={IconUnderline}
            isActive={state.isUnderline}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          <BubbleMenuIconButton
            label={t`Strikethrough`}
            Icon={IconStrikethrough}
            isActive={state.isStrike}
            onClick={() =>
              editor.chain().focus().toggleStrike().run()
            }
          />
          <BubbleMenuIconButton
            label={t`Code`}
            Icon={IconCode}
            isActive={state.isCode}
            onClick={() => editor.chain().focus().toggleCode().run()}
          />
          <BubbleMenuSeparator />
          <RichTextColorDropdown
            editor={editor}
            textColor={state.textColor}
            backgroundColor={state.backgroundColor}
          />
          <BubbleMenuIconButton
            label={t`Highlight`}
            Icon={IconPencil}
            isActive={isHighlighted}
            onClick={toggleHighlight}
          />
          <span data-page-bubble="link" style={{ display: 'contents' }}>
            <EditLinkDropdown
              dropdownId={getEditLinkDropdownId({
                editorInstanceId: editor.instanceId,
                bubbleMenuType: 'text',
              })}
              defaultValue={state.linkHref}
              editor={editor}
            />
          </span>
          <BubbleMenuSeparator />
          <BubbleMenuIconButton
            label={t`Comment`}
            Icon={IconMessage}
            onClick={handleComment}
          />
          <BubbleMenuIconButton
            label={t`Clear formatting`}
            Icon={IconEraser}
            onClick={clearFormatting}
          />
        </StyledRow>
        {showCommentNotice && (
          <StyledCommentNotice role="status">
            {t`Comment added as a block marker. Comment threads are coming in a later step.`}
          </StyledCommentNotice>
        )}
      </StyledBubble>
    </BubbleMenu>
  );
};

/* Fila deshacer/rehacer visible arriba del editor (sólo páginas). */
const StyledHistoryRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: flex-end;
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledHistoryButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition: background-color 140ms ease;

  &:hover:not(:disabled) {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  &:disabled {
    color: ${themeCssVariables.font.color.tertiary};
    cursor: default;
    opacity: 0.6;
  }
`;

export const PageHistoryBar = ({ editor }: { editor: Editor }) => {
  const { t } = useLingui();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  useEffect(() => {
    const update = () => {
      setCanUndo(editor.can().undo());
      setCanRedo(editor.can().redo());
    };
    update();
    editor.on('transaction', update);
    return () => {
      editor.off('transaction', update);
    };
  }, [editor]);

  return (
    <StyledHistoryRow>
      <StyledHistoryButton
        type="button"
        aria-label={t`Undo`}
        disabled={!canUndo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        {t`Undo`}
      </StyledHistoryButton>
      <StyledHistoryButton
        type="button"
        aria-label={t`Redo`}
        disabled={!canRedo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        {t`Redo`}
      </StyledHistoryButton>
    </StyledHistoryRow>
  );
};
