import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/core';
import { useEffect, useState } from 'react';
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconTrash,
} from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { Dropdown } from 'twenty-ui/components/navigation';

import {
  getPageSelectionBlocks,
  setPageSelectionBlocks,
} from '@/pages/extensions/PageSelection';
import {
  convertBlocksAt,
  countNestedBlocks,
  deleteBlockAt,
  duplicateBlockAt,
  getTopLevelSpans,
  moveBlockAt,
  type PageBlockSpan,
} from '@/pages/utils/pageBlockActions';
import {
  copyBlocksAsMarkdown,
  copyBlocksToClipboard,
} from '@/pages/utils/pageClipboard';
import { usePageEditorContext } from '@/pages/utils/pageEditorContext';

/* Barra flotante de acciones de selección múltiple (sólo páginas): borrar,
   copiar, copiar como Markdown, duplicar, mover y convertir. Aparece al
   haber dos o más bloques seleccionados y se pinta con la barra lima de
   2 px (`page-block-selected`) en cada bloque. */

const StyledBar = styled.div`
  animation: page-selection-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  align-items: center;

  @keyframes page-selection-in {
    from {
      opacity: 0;
      transform: scale(0.96) translateY(4px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const StyledCount = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: 0 ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[1]} 0;
  white-space: nowrap;
`;

const StyledButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  transition: background-color 140ms ease;
  white-space: nowrap;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledDangerButton = styled(StyledButton)`
  color: ${themeCssVariables.font.color.danger};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.danger};
  }
`;

const StyledFixedBarHolder = styled.div`
  bottom: calc(${themeCssVariables.spacing[4]} + env(safe-area-inset-bottom, 0px));
  display: flex;
  justify-content: center;
  left: 50%;
  pointer-events: none;
  position: fixed;
  transform: translateX(-50%);
  z-index: 70;
`;

const toSpans = (editor: Editor, froms: number[]): PageBlockSpan[] =>
  getTopLevelSpans(editor.state.doc).filter((span) =>
    froms.includes(span.from),
  );

const CONVERT_TARGETS: { id: string; label: string; attrs?: Record<string, unknown> }[] = [
  { id: 'paragraph', label: 'Text' },
  { id: 'heading', label: 'Heading 1', attrs: { level: 1 } },
  { id: 'heading', label: 'Heading 2', attrs: { level: 2 } },
  { id: 'heading', label: 'Heading 3', attrs: { level: 3 } },
  { id: 'bulletList', label: 'Bullet List' },
  { id: 'orderedList', label: 'Ordered List' },
  { id: 'taskList', label: 'Check List' },
  { id: 'blockquote', label: 'Quote' },
  { id: 'codeBlock', label: 'Code Block' },
  { id: 'divider', label: 'Divider' },
];

export const PageSelectionBar = ({ editor }: { editor: Editor }) => {
  const { t } = useLingui();
  const { openDialog, closeDialog } = useDialog();
  const pageContext = usePageEditorContext();
  const [selectedFroms, setSelectedFroms] = useState<number[]>([]);
  const [pendingDelete, setPendingDelete] = useState(false);

  const deleteDialogId = 'page-selection-delete-confirmation';

  useEffect(() => {
    const update = () => {
      setSelectedFroms(getPageSelectionBlocks(editor));
    };
    update();
    editor.on('transaction', update);
    editor.on('selectionUpdate', update);
    return () => {
      editor.off('transaction', update);
      editor.off('selectionUpdate', update);
    };
  }, [editor]);

  if (selectedFroms.length < 2) return null;

  const spans = toSpans(editor, selectedFroms);
  const hasNestedChildren = spans.some(
    (span) => countNestedBlocks(span.node) > 0,
  );

  const clearSelection = () => setPageSelectionBlocks(editor, []);

  const handleDelete = () => {
    if (hasNestedChildren) {
      setPendingDelete(true);
      openDialog(deleteDialogId);
      return;
    }
    [...spans]
      .sort((a, b) => b.from - a.from)
      .forEach((span) => deleteBlockAt(editor, span.from, { confirmed: true }));
    clearSelection();
  };

  const confirmDelete = () => {
    closeDialog(deleteDialogId);
    setPendingDelete(false);
    [...spans]
      .sort((a, b) => b.from - a.from)
      .forEach((span) =>
        deleteBlockAt(editor, span.from, { confirmed: true }),
      );
    clearSelection();
  };

  const handleMove = (direction: 'up' | 'down') => {
    const ordered = [...spans].sort(
      (a, b) => (direction === 'up' ? b.from - a.from : a.from - b.from),
    );
    ordered.forEach((span) => moveBlockAt(editor, span.from, direction));
    clearSelection();
  };

  const handleDuplicate = () => {
    [...spans]
      .sort((a, b) => b.from - a.from)
      .forEach((span) => duplicateBlockAt(editor, span.from));
    clearSelection();
  };

  const handleCopy = async () => {
    await copyBlocksToClipboard(editor, spans);
    pageContext?.notify(t`Copied`);
  };

  const handleCopyMarkdown = async () => {
    await copyBlocksAsMarkdown(editor, spans);
    pageContext?.notify(t`Copied as Markdown`);
  };

  const handleConvert = (
    targetId: string,
    attrs?: Record<string, unknown>,
  ) => {
    convertBlocksAt(
      editor,
      spans.map((span) => span.from),
      targetId,
      attrs,
    );
    clearSelection();
  };

  return (
    <>
      <ConfirmationDialog
        dialogId={deleteDialogId}
        title={t`Delete block and its children?`}
        subtitle={t`This block has nested blocks inside it. Deleting it will also delete all of them.`}
        confirmButtonText={t`Delete`}
        onConfirmClick={confirmDelete}
      />
      <StyledFixedBarHolder>
        <StyledBar role="toolbar" aria-label={t`Selected blocks actions`}>
          <StyledCount>
            {t`${selectedFroms.length} blocks selected`}
          </StyledCount>
          <StyledButton type="button" onClick={() => void handleCopy()}>
            <IconCopy size={16} />
            {t`Copy`}
          </StyledButton>
          <StyledButton
            type="button"
            onClick={() => void handleCopyMarkdown()}
          >
            {t`Copy as Markdown`}
          </StyledButton>
          <StyledButton type="button" onClick={handleDuplicate}>
            {t`Duplicate`}
          </StyledButton>
          <StyledButton
            type="button"
            onClick={() => handleMove('up')}
            aria-label={t`Move up`}
          >
            <IconArrowUp size={16} />
            {t`Move up`}
          </StyledButton>
          <StyledButton
            type="button"
            onClick={() => handleMove('down')}
            aria-label={t`Move down`}
          >
            <IconArrowDown size={16} />
            {t`Move down`}
          </StyledButton>
          <DropdownRoot
            dropdownId="page-selection-convert-menu"
            type="menu"
          >
            <Dropdown.Trigger
              render={
                <StyledButton type="button">{t`Turn into`}</StyledButton>
              }
            />
            <DropdownContent
              width={GenericDropdownContentWidth.Medium}
              aria-label={t`Turn into`}
            >
              <Dropdown.Section>
                {CONVERT_TARGETS.map((target) => (
                  <Dropdown.ActionItem
                    key={`${target.id}-${String(target.label)}`}
                    onClick={() =>
                      handleConvert(target.id, target.attrs)
                    }
                  >
                    {String(target.label) === 'Text'
                      ? t`Text`
                      : String(target.label) === 'Heading 1'
                        ? t`Heading 1`
                        : String(target.label) === 'Heading 2'
                          ? t`Heading 2`
                          : String(target.label) === 'Heading 3'
                            ? t`Heading 3`
                            : String(target.label) === 'Bullet List'
                              ? t`Bullet List`
                              : String(target.label) === 'Ordered List'
                                ? t`Ordered List`
                                : String(target.label) === 'Check List'
                                  ? t`Check List`
                                  : String(target.label) === 'Quote'
                                    ? t`Quote`
                                    : String(target.label) ===
                                        'Code Block'
                                      ? t`Code Block`
                                      : t`Divider`}
                  </Dropdown.ActionItem>
                ))}
              </Dropdown.Section>
            </DropdownContent>
          </DropdownRoot>
          <StyledDangerButton type="button" onClick={handleDelete}>
            <IconTrash size={16} />
            {t`Delete`}
          </StyledDangerButton>
          <StyledButton type="button" onClick={clearSelection}>
            {t`Cancel`}
          </StyledButton>
          {pendingDelete && <span hidden aria-hidden />}
        </StyledBar>
      </StyledFixedBarHolder>
    </>
  );
};
