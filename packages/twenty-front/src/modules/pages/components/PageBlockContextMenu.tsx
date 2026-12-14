import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/core';
import { useEffect, useRef, useState } from 'react';
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconLink,
  IconMessage,
  IconTrash,
} from 'twenty-ui/icon';

import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { Dropdown } from 'twenty-ui/components/navigation';

import {
  convertBlockAt,
  countNestedBlocks,
  deleteBlockAt,
  duplicateBlockAt,
  getSpanAtPosition,
  markBlockWithComment,
  moveBlockAt,
  nestBlockAt,
  unnestBlockAt,
} from '@/pages/utils/pageBlockActions';
import { copyBlocksAsMarkdown } from '@/pages/utils/pageClipboard';
import { usePageEditorContext } from '@/pages/utils/pageEditorContext';

/* Menú contextual de bloque (sólo páginas): duplicar, convertir en,
   mover, anidar, desanidar, comentar, copiar enlace del bloque, copiar
   como Markdown y borrar. Se abre con clic derecho y, en móvil, con
   pulsación larga. */

type MenuState = {
  x: number;
  y: number;
  blockFrom: number;
};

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

const useLongPress = (
  editor: Editor,
  onLongPress: (clientX: number, clientY: number, pos: number) => void,
) => {
  useEffect(() => {
    if (!editor.isEditable) return;
    let dom: HTMLElement;
    try {
      dom = editor.view.dom;
    } catch {
      return;
    }
    let timer: number | null = null;
    let startX = 0;
    let startY = 0;
    let fired = false;

    const clear = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      startX = event.clientX;
      startY = event.clientY;
      fired = false;
      clear();
      timer = window.setTimeout(() => {
        fired = true;
        let pos: number | undefined;
        try {
          pos = editor.view.posAtCoords({
            clientX: startX,
            clientY: startY,
          })?.pos;
        } catch {
          pos = undefined;
        }
        if (typeof pos === 'number' && Number.isFinite(pos)) {
          onLongPress(startX, startY, pos);
        } else {
          onLongPress(startX, startY, editor.state.selection.anchor);
        }
      }, 550);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (
        Math.abs(event.clientX - startX) > 10 ||
        Math.abs(event.clientY - startY) > 10
      ) {
        clear();
      }
    };

    const onPointerUp = () => clear();
    const onContextMenuFromTouch = (event: MouseEvent) => {
      if (fired) {
        event.preventDefault();
        fired = false;
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('contextmenu', onContextMenuFromTouch, true);
    return () => {
      clear();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('contextmenu', onContextMenuFromTouch, true);
    };
  }, [editor, onLongPress]);
};

export const PageBlockContextMenu = ({ editor }: { editor: Editor }) => {
  const { t } = useLingui();
  const { openDialog, closeDialog } = useDialog();
  const { openDropdown } = useOpenDropdown();
  const pageContext = usePageEditorContext();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const deleteDialogId = 'page-block-delete-confirmation';
  const blockNode = menu
    ? editor.state.doc.nodeAt(menu.blockFrom)
    : null;
  const hasNestedChildren =
    blockNode !== null && countNestedBlocks(blockNode) > 0;

  const close = () => {
    setMenu(null);
    setIsConfirmingDelete(false);
  };

  const openAt = (clientX: number, clientY: number, pos: number) => {
    if (!Number.isFinite(pos)) return;
    const span = getSpanAtPosition(editor.state.doc, pos);
    if (!span) return;
    const x = Math.max(8, Math.min(clientX, window.innerWidth - 268));
    const y = Math.max(8, Math.min(clientY, window.innerHeight - 320));
    setMenu({ x, y, blockFrom: span.from });
    openDropdown({
      dropdownComponentInstanceIdFromProps: 'page-block-context-menu',
    });
  };

  const posFromCoords = (clientX: number, clientY: number): number => {
    try {
      const found = editor.view.posAtCoords({ clientX, clientY })?.pos;
      if (typeof found === 'number' && Number.isFinite(found)) return found;
    } catch {
      // posAtCoords can throw inside iframes; resolve from the DOM node.
    }
    try {
      const el = document.elementFromPoint(clientX, clientY);
      const root = el?.closest('.tiptap');
      if (root) {
        const index = Array.from(root.children).findIndex((child) =>
          child.contains(el),
        );
        if (index >= 0) {
          let pos = 0;
          editor.state.doc.forEach((node, offset) => {
            if (editor.state.doc.child(index) === node) pos = offset;
          });
          return pos + 1;
        }
      }
    } catch {
      // ignore
    }
    return editor.state.selection.anchor;
  };

  useLongPress(editor, openAt);

  useEffect(() => {
    if (!editor.isEditable) return;
    let dom: HTMLElement;
    try {
      dom = editor.view.dom;
    } catch {
      return;
    }
    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      openAt(event.clientX, event.clientY, posFromCoords(event.clientX, event.clientY));
    };
    dom.addEventListener('contextmenu', onContextMenu);
    return () => dom.removeEventListener('contextmenu', onContextMenu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        close();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu]);

  const confirmDelete = () => {
    if (!menu) return;
    closeDialog(deleteDialogId);
    deleteBlockAt(editor, menu.blockFrom, { confirmed: true });
    close();
  };

  const handleDelete = () => {
    if (!menu) return;
    const result = deleteBlockAt(editor, menu.blockFrom);
    if (result === 'needs-confirm') {
      setIsConfirmingDelete(true);
      openDialog(deleteDialogId);
      return;
    }
    close();
  };

  const handleComment = () => {
    if (!menu || !blockNode) return;
    markBlockWithComment(editor, menu.blockFrom, menu.blockFrom + blockNode.nodeSize);
    pageContext?.notify(
      t`Comment added as a block marker. Comment threads are coming in a later step.`,
    );
    close();
  };

  const handleCopyLink = async () => {
    if (!menu || !pageContext) return;
    const url = `${window.location.origin}/pages/${pageContext.pageId}#block-${menu.blockFrom}`;
    try {
      await navigator.clipboard.writeText(url);
      pageContext.notify(t`Block link copied`);
    } catch {
      pageContext.notify(url);
    }
    close();
  };

  const handleCopyMarkdown = async () => {
    if (!menu || !blockNode) return;
    const span = getSpanAtPosition(editor.state.doc, menu.blockFrom);
    if (span) {
      await copyBlocksAsMarkdown(editor, [span]);
    }
    close();
  };

  const handleConvert = (targetId: string, attrs?: Record<string, unknown>) => {
    if (!menu) return;
    convertBlockAt(editor, menu.blockFrom, targetId, attrs);
    close();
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
      {menu && (
        <div
          ref={rootRef}
          style={{
            left: menu.x,
            position: 'fixed',
            top: menu.y,
            zIndex: 80,
          }}
        >
          <DropdownRoot
            dropdownId="page-block-context-menu"
            type="menu"
            onOpenChange={(isOpen: boolean) => {
              if (!isOpen) close();
            }}
          >
            <Dropdown.Trigger render={<span style={{ display: 'none' }} />} />
            <DropdownContent
              width={GenericDropdownContentWidth.Medium}
              aria-label={t`Block actions`}
            >
              <Dropdown.Section>
                <Dropdown.ActionItem
                  startIcon={<IconCopy />}
                  onClick={() => {
                    duplicateBlockAt(editor, menu.blockFrom);
                    close();
                  }}
                >
                  {t`Duplicate`}
                </Dropdown.ActionItem>
                <Dropdown.Separator />
                <Dropdown.ActionItem
                  startIcon={<IconArrowUp />}
                  onClick={() => {
                    moveBlockAt(editor, menu.blockFrom, 'up');
                    close();
                  }}
                >
                  {t`Move up`}
                </Dropdown.ActionItem>
                <Dropdown.ActionItem
                  startIcon={<IconArrowDown />}
                  onClick={() => {
                    moveBlockAt(editor, menu.blockFrom, 'down');
                    close();
                  }}
                >
                  {t`Move down`}
                </Dropdown.ActionItem>
              </Dropdown.Section>
              <Dropdown.Separator />
              <Dropdown.Section>
                <Dropdown.ActionItem
                  onClick={() => {
                    nestBlockAt(editor, menu.blockFrom);
                    close();
                  }}
                >
                  {t`Nest`}
                </Dropdown.ActionItem>
                <Dropdown.ActionItem
                  onClick={() => {
                    unnestBlockAt(editor, menu.blockFrom);
                    close();
                  }}
                >
                  {t`Unnest`}
                </Dropdown.ActionItem>
              </Dropdown.Section>
              <Dropdown.Separator />
              <Dropdown.Section>
                <Dropdown.ActionItem
                  startIcon={<IconMessage />}
                  onClick={handleComment}
                >
                  {t`Comment`}
                </Dropdown.ActionItem>
                <Dropdown.ActionItem
                  startIcon={<IconLink />}
                  onClick={() => void handleCopyLink()}
                >
                  {t`Copy block link`}
                </Dropdown.ActionItem>
                <Dropdown.ActionItem onClick={() => void handleCopyMarkdown()}>
                  {t`Copy as Markdown`}
                </Dropdown.ActionItem>
              </Dropdown.Section>
              <Dropdown.Separator />
              <Dropdown.Section aria-label={t`Turn into`}>
                {CONVERT_TARGETS.map((target) => (
                  <Dropdown.ActionItem
                    key={`${target.id}-${target.label}`}
                    onClick={() => handleConvert(target.id, target.attrs)}
                  >
                    {target.label === 'Text'
                      ? t`Text`
                      : target.label === 'Heading 1'
                        ? t`Heading 1`
                        : target.label === 'Heading 2'
                          ? t`Heading 2`
                          : target.label === 'Heading 3'
                            ? t`Heading 3`
                            : target.label === 'Bullet List'
                              ? t`Bullet List`
                              : target.label === 'Ordered List'
                                ? t`Ordered List`
                                : target.label === 'Check List'
                                  ? t`Check List`
                                  : target.label === 'Quote'
                                    ? t`Quote`
                                    : target.label === 'Code Block'
                                      ? t`Code Block`
                                      : t`Divider`}
                  </Dropdown.ActionItem>
                ))}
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
        </div>
      )}
    </>
  );
};
