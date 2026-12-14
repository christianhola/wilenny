import { useTurnIntoBlockOptions } from '@/advanced-text-editor/hooks/useTurnIntoBlockOptions';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
  import { isAdvancedTextEditorBlockNodeType } from '@/advanced-text-editor/types/AdvancedTextEditorBlockCatalog';
import { getTurnIntoSelection } from '@/advanced-text-editor/utils/getTurnIntoSelection';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ChainedCommands, type Editor } from '@tiptap/core';
import { useId } from 'react';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconAdjustments,
  IconCopy,
  IconGripVertical,
  IconPlus,
  IconTransform,
  IconTrash,
} from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { IconFile } from 'twenty-ui/icon';
import { getCreateSubPageHandler } from '@/pages/utils/pageSubPageRegistry';

/* Asa de seis puntos con punto central verde lima de Wilenny */
const StyledGripButton = styled(LightIconButton)`
  cursor: grab;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:active {
    cursor: grabbing;
  }

  svg {
    color: var(--t-color-lime8);
  }
`;

const TURN_INTO_NODE_TYPES: string[] = [
  TIPTAP_NODE_TYPES.PARAGRAPH,
  TIPTAP_NODE_TYPES.HEADING,
  TIPTAP_NODE_TYPES.BLOCKQUOTE,
  TIPTAP_NODE_TYPES.BULLET_LIST,
  TIPTAP_NODE_TYPES.ORDERED_LIST,
  TIPTAP_NODE_TYPES.TASK_LIST,
  TIPTAP_NODE_TYPES.CODE_BLOCK,
  TIPTAP_NODE_TYPES.DIVIDER,
];

type AdvancedTextEditorBlockHandleMenuProps = {
  editor: Editor;
  blockPos: number;
  onOpenChange: (isOpen: boolean) => void;
  onOpenBlockSettings?: () => void;
};

const NestedDeleteConfirmationDialog = ({
  dialogId,
  onConfirm,
}: {
  dialogId: string;
  onConfirm: () => void;
}) => {
  const { t } = useLingui();
  return (
    <ConfirmationDialog
      dialogId={dialogId}
      title={t`Delete block and its children?`}
      subtitle={t`This block has nested blocks inside it. Deleting it will also delete all of them.`}
      confirmButtonText={t`Delete`}
      onConfirmClick={onConfirm}
    />
  );
};

export const AdvancedTextEditorBlockHandleMenu = ({
  editor,
  blockPos,
  onOpenChange,
  onOpenBlockSettings,
}: AdvancedTextEditorBlockHandleMenuProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const instanceId = useId();
  const { openDialog, closeDialog } = useDialog();
  const deleteDialogId = `block-delete-confirmation-${instanceId}`;
  const isPageEditor = !!getCreateSubPageHandler();
  const turnIntoOptions = useTurnIntoBlockOptions(editor);
  const blockNode =
    blockPos < editor.state.doc.content.size
      ? editor.state.doc.nodeAt(blockPos)
      : null;

  if (!isDefined(blockNode)) {
    return null;
  }

  const blockEnd = blockPos + blockNode.nodeSize;
  const hasBlockSettings =
    isDefined(onOpenBlockSettings) &&
    isAdvancedTextEditorBlockNodeType(blockNode.type.name);
  const canTurnInto = TURN_INTO_NODE_TYPES.includes(blockNode.type.name);
  const currentBlockTypeOptionId =
    blockNode.type.name === TIPTAP_NODE_TYPES.HEADING
      ? `heading${blockNode.attrs.level}`
      : blockNode.type.name;
  const currentBlockTypeTitle = turnIntoOptions.find(
    ({ id }) => id === currentBlockTypeOptionId,
  )?.title;
  const isTable = blockNode.type.name === TIPTAP_NODE_TYPES.TABLE;
  const hasHeaderRow =
    blockNode.firstChild?.children.every(
      (cell) => cell.type.name === TIPTAP_NODE_TYPES.TABLE_HEADER,
    ) ?? false;
  const hasHeaderColumn = blockNode.children.every(
    (row) => row.firstChild?.type.name === TIPTAP_NODE_TYPES.TABLE_HEADER,
  );

  const handleToggleTableHeader = (
    toggleHeader: (chain: ChainedCommands) => ChainedCommands,
  ) =>
    toggleHeader(
      editor
        .chain()
        .focus()
        .setCellSelection({ anchorCell: blockPos + 2 }),
    ).run();

  const handleAddBlock = () =>
    editor
      .chain()
      .insertContentAt(blockEnd, { type: TIPTAP_NODE_TYPES.PARAGRAPH })
      .setTextSelection(blockEnd + 1)
      .insertContent('/')
      .focus(null, { scrollIntoView: false })
      .run();

  const handleDuplicate = () =>
    editor.chain().insertContentAt(blockEnd, blockNode.toJSON()).run();

  const handleConvertToPage = async () => {
    const createSubPage = getCreateSubPageHandler();
    if (!createSubPage) return;
    const targetId = await createSubPage({ open: false });
    if (!targetId) return;
    const type = editor.state.schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
    if (!type) return;
    const replacement = type.create({ pageId: targetId });
    editor.chain().focus().deleteRange({ from: blockPos, to: blockEnd }).insertContentAt(blockPos, replacement as never).run();
  };

  const handleCreateSubPageInside = async () => {
    const createSubPage = getCreateSubPageHandler();
    if (!createSubPage) return;
    const targetId = await createSubPage({ open: false });
    if (!targetId) return;
    const type = editor.state.schema.nodes[TIPTAP_NODE_TYPES.SUB_PAGE];
    if (!type) return;
    const node = type.create({ pageId: targetId });
    editor.chain().focus().insertContentAt(blockEnd, node as never).run();
  };

  const handleOpenBlockSettings = () => {
    editor.chain().setNodeSelection(blockPos).run();
    onOpenBlockSettings?.();
  };

  const handleTurnIntoOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      return;
    }

    editor.view.dispatch(
      editor.state.tr.setSelection(
        getTurnIntoSelection({ doc: editor.state.doc, blockPos }),
      ),
    );
  };

  const countNestedDescendants = (node: import('@tiptap/pm/model').Node): number => {
    let count = 0;
    node.descendants((child) => {
      if (
        child.type.name === TIPTAP_NODE_TYPES.BULLET_LIST ||
        child.type.name === TIPTAP_NODE_TYPES.ORDERED_LIST ||
        child.type.name === TIPTAP_NODE_TYPES.TASK_LIST
      ) {
        count += child.childCount;
      }
    });
    return count;
  };

  const handleDelete = () => {
    // Count nested descendants on the *live* node at blockPos: the
    // captured blockNode may be stale if the document moved since the
    // handle anchored, which made this branch unreachable.
    const liveNode =
      blockPos < editor.state.doc.content.size
        ? editor.state.doc.nodeAt(blockPos)
        : null;
    if (isDefined(liveNode) && countNestedDescendants(liveNode) > 0) {
      openDialog(deleteDialogId);
      return;
    }
    editor.chain().deleteRange({ from: blockPos, to: blockEnd }).run();
  };

  const confirmDeleteWithChildren = () => {
    closeDialog(deleteDialogId);
    editor.chain().deleteRange({ from: blockPos, to: blockEnd }).run();
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      editor.commands.setNodeSelection(blockPos);
    }

    onOpenChange(isOpen);
  };

  return (
    <>
    <NestedDeleteConfirmationDialog
      dialogId={deleteDialogId}
      onConfirm={confirmDeleteWithChildren}
    />
    <DropdownRoot
      dropdownId={`advanced-text-editor-block-handle-${instanceId}`}
      type="menu"
      onOpenChange={handleOpenChange}
    >
      <Dropdown.Trigger
        render={
          <StyledGripButton
            size="sm"
            emphasis="subtle"
            aria-label={t`Drag to move, click for options`}
          >
            <IconGripVertical stroke={theme.icon.stroke.md} />
          </StyledGripButton>
        }
      />
      <DropdownContent
        side="bottom"
        align="start"
        width={GenericDropdownContentWidth.Medium}
      >
        {(canTurnInto || hasBlockSettings) && (
          <>
            <Dropdown.Section>
              {canTurnInto && (
                <Dropdown.Submenu onOpenChange={handleTurnIntoOpenChange}>
                  <Dropdown.SubmenuTrigger
                    startIcon={<IconTransform />}
                    description={currentBlockTypeTitle}
                    descriptionPlacement="end"
                  >
                    {t`Turn into`}
                  </Dropdown.SubmenuTrigger>
                  <Dropdown.Content aria-label={t`Turn into`}>
                    <Dropdown.Section>
                      {turnIntoOptions.map(
                        ({ id, title, icon, onClick, isActive }) => (
                          <Dropdown.OptionItem
                            key={id}
                            selected={isActive()}
                            startIcon={<SelectOptionIcon Icon={icon} />}
                            onSelect={onClick}
                          >
                            {title}
                          </Dropdown.OptionItem>
                        ),
                      )}
                    </Dropdown.Section>
                  </Dropdown.Content>
                </Dropdown.Submenu>
              )}
              {hasBlockSettings && (
                <Dropdown.ActionItem
                  startIcon={<IconAdjustments />}
                  onClick={handleOpenBlockSettings}
                >
                  {t`Block style`}
                </Dropdown.ActionItem>
              )}
            </Dropdown.Section>
            <Dropdown.Separator />
          </>
        )}
        {isTable && (
          <>
            <Dropdown.Section>
              <Dropdown.OptionItem
                selected={hasHeaderRow}
                onSelect={() =>
                  handleToggleTableHeader((chain) => chain.toggleHeaderRow())
                }
              >
                {t`Header row`}
              </Dropdown.OptionItem>
              <Dropdown.OptionItem
                selected={hasHeaderColumn}
                onSelect={() =>
                  handleToggleTableHeader((chain) => chain.toggleHeaderColumn())
                }
              >
                {t`Header column`}
              </Dropdown.OptionItem>
            </Dropdown.Section>
            <Dropdown.Separator />
          </>
        )}
        <Dropdown.Section>
          <Dropdown.ActionItem
            startIcon={<IconPlus />}
            onClick={handleAddBlock}
          >
            {t`Add block below`}
          </Dropdown.ActionItem>
          <Dropdown.ActionItem
            startIcon={<IconCopy />}
            onClick={handleDuplicate}
          >
            {t`Duplicate`}
          </Dropdown.ActionItem>
          {isPageEditor && (
            <>
              <Dropdown.ActionItem
                startIcon={<IconFile />}
                onClick={() => void handleConvertToPage()}
              >
                {t`Turn into page`}
              </Dropdown.ActionItem>
              <Dropdown.ActionItem
                startIcon={<IconFile />}
                onClick={() => void handleCreateSubPageInside()}
              >
                {t`Create sub-page inside`}
              </Dropdown.ActionItem>
            </>
          )}
        </Dropdown.Section>
        <Dropdown.Separator />
        <Dropdown.Section>
          <Dropdown.ActionItem
            color="danger"
            startIcon={<IconTrash />}
            onClick={handleDelete}
          >
            {t`Delete`}
          </Dropdown.ActionItem>
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
    </>
  );
};
