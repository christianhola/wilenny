import { usePages } from '@/pages/hooks/usePages';
import { type PageRecord } from '@/pages/types/PageBlockRecord';
import {
  buildPageTree,
  filterPagesByTitle,
  getDescendantIds,
  type PageTreeNode,
} from '@/pages/utils/pageTree';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';
import { NavigationDrawerSectionTitle } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSectionTitle';
import { styled } from '@linaria/react';
import { DragDropProvider, useDraggable, useDroppable } from '@dnd-kit/react';
import { pointerIntersection } from '@dnd-kit/collision';
import { useLingui } from '@lingui/react/macro';
import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import {
  IconChevronDown,
  IconChevronRight,
  IconGripVertical,
  IconNotes,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from 'twenty-ui/icon';
import { LightIconButton } from 'twenty-ui/components/input';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const PAGE_DND_TYPE = 'wilenny-page';
const PAGE_DND_ACCEPT = 'wilenny-page';

const StyledSearchInput = styled.input`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  height: ${themeCssVariables.spacing[7]};
  outline: none;
  padding: 0 ${themeCssVariables.spacing[2]};
  transition: border-color 140ms ease;
  width: 100%;

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
  }

  &:focus {
    border-color: ${themeCssVariables.border.color.strong};
  }
`;

const StyledTreeRow = styled.div<{ depth: number }>`
  margin-left: ${({ depth }) =>
    `calc(${depth} * ${themeCssVariables.spacing[4]})`};
`;

const StyledExpander = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  height: ${themeCssVariables.spacing[5]};
  justify-content: center;
  padding: 0;
  width: ${themeCssVariables.spacing[5]};
`;

const StyledRowActions = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledDropHighlight = styled.div<{ isOver: boolean }>`
  border: 1px solid
    ${({ isOver }) =>
      isOver ? themeCssVariables.accent.accent9 : 'transparent'};
  border-radius: ${themeCssVariables.border.radius.sm};
  transition: border-color 140ms ease;
`;

/* El asa de arrastre ocupa el borde izquierdo de la fila: la superficie pasa
   `data-draggable` a dnd-kit y el enlace queda fuera del arrastre. */
const StyledRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledDragHandle = styled.div`
  align-items: center;
  cursor: grab;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[5]};
  justify-content: center;
  touch-action: none;
  width: ${themeCssVariables.spacing[5]};

  &:active {
    cursor: grabbing;
  }
`;


const StyledRootDropZone = styled.div<{ isOver: boolean }>`
  align-items: center;
  border: 1px dashed
    ${({ isOver }) =>
      isOver
        ? themeCssVariables.accent.accent9
        : themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
  transition:
    border-color 140ms ease,
    color 140ms ease;
`;

const RootDropZone = ({ label }: { label: string }) => {
  const { t } = useLingui();
  const { ref, isDropTarget } = useDroppable({
    id: 'wilenny-page-root-drop',
    type: PAGE_DND_TYPE,
    accept: PAGE_DND_ACCEPT,
    collisionDetector: pointerIntersection,
    data: { root: true },
  });

  return (
    <StyledRootDropZone ref={ref} isOver={isDropTarget}>
      {label}
      <span aria-hidden style={{ marginLeft: 'auto' }}>
        {isDropTarget ? '↓' : ''}
      </span>
      <span className="sr-only">{t`Drop here to move to top level`}</span>
    </StyledRootDropZone>
  );
};

type PagesNavigationDrawerSectionProps = {
  onNavigate?: () => void;
};

export const PagesNavigationDrawerSection = ({
  onNavigate,
}: PagesNavigationDrawerSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const navigate = useNavigate();
  const { openDialog, closeDialog } = useDialog();
  const { pageId: activePageId } = useParams<{ pageId: string }>();
  const { pages, pagesError, createPage, updatePage, deletePage } = usePages();
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<{ id: string; label: string; hasChildren: boolean } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const dragPointerRef = useRef<{ x: number; y: number } | null>(null);

  const visiblePages = useMemo(
    () => filterPagesByTitle(pages, searchQuery),
    [pages, searchQuery],
  );
  const tree = useMemo(() => buildPageTree(visiblePages), [visiblePages]);
  const isSearching = searchQuery.trim().length > 0;

  const openPage = (pageId: string) => {
    navigate(getAppPath(AppPath.Pages, { pageId }));
    onNavigate?.();
  };

  const handleCreatePage = async (parentPageId?: string | null) => {
    setCreateError(null);
    try {
      const created = await createPage(parentPageId ?? null);
      if (isDefined(created?.id)) {
        openPage(created.id);
      }
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : t`Could not create page.`,
      );
    }
  };

  const toggleCollapsed = (pageId: string) => {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(pageId)) {
        next.delete(pageId);
      } else {
        next.add(pageId);
      }
      return next;
    });
  };

  const handleDropOnPage = async (draggedPageId: string, targetPageId: string) => {
    if (draggedPageId === targetPageId) return;
    const descendants = getDescendantIds(pages, draggedPageId);
    if (descendants.has(targetPageId)) return;
    await updatePage(draggedPageId, { parentPageId: targetPageId });
  };

  const renderNode = (node: PageTreeNode) => {
    const { page, children, depth } = node;
    const hasChildren = children.length > 0;
    const isCollapsed = !isSearching && collapsedIds.has(page.id);
    const label = page.title?.trim() ? page.title : t`Untitled`;

    return (
      <StyledTreeRow key={page.id} depth={depth}>
        <PageTreeRow
          page={page}
          label={label}
          icon={page.icon}
          isActive={page.id === activePageId}
          hasChildren={hasChildren}
          isCollapsed={isCollapsed}
          onOpen={() => openPage(page.id)}
          onToggle={() => toggleCollapsed(page.id)}
          onCreateSub={() => void handleCreatePage(page.id)}
          onDelete={() => {
            const hasChildren = getDescendantIds(pages, page.id).size > 0;
            setPageToDelete({ id: page.id, label, hasChildren });
            openDialog('page-tree-delete');
          }}
          onDrop={(draggedPageId) =>
            void handleDropOnPage(draggedPageId, page.id)
          }
        />
        {!isCollapsed &&
          children.map((child) => renderNode(child))}
      </StyledTreeRow>
    );
  };

  return (
    <NavigationDrawerSection>
      <NavigationDrawerSectionTitle
        label={t`Pages`}
        rightIcon={
          <LightIconButton
            size="sm"
            emphasis="subtle"
            aria-label={t`New page`}
            onClick={() => void handleCreatePage(null)}
          >
            <IconPencil size={theme.icon.size.sm} />
          </LightIconButton>
        }
      />
      <StyledSearchInput
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        onFocus={() => setIsSearchFocused(true)}
        onBlur={() => setIsSearchFocused(false)}
        placeholder={isSearchFocused ? t`Search pages…` : t`Search pages`}
        aria-label={t`Search pages by name`}
      />
      {(createError || pagesError) && (
        <div role="alert" style={{ color: 'var(--t-color-red9, #d00)', fontSize: '0.8rem' }}>
          {createError || pagesError?.message}
        </div>
      )}
      <DragDropProvider
        onDragStart={(event) => {
          dragPointerRef.current = {
            x: event.operation.position.current.x,
            y: event.operation.position.current.y,
          };
        }}
        onDragEnd={(event) => {
          if (event.canceled) return;
          const sourceId = event.operation.source?.id;
          const target = event.operation.target;
          const targetData = target?.data as
            | { pageId?: string; root?: boolean }
            | undefined;
          if (isDefined(sourceId) && targetData?.root) {
            const draggedId = String(sourceId);
            const dragged = pages.find((candidate) => candidate.id === draggedId);
            if (dragged?.parentPageId) {
              void updatePage(draggedId, { parentPageId: null });
            }
          } else if (isDefined(sourceId) && isDefined(targetData?.pageId)) {
            void handleDropOnPage(String(sourceId), targetData.pageId);
          }
          dragPointerRef.current = null;
        }}
      >
        {tree.map((node) => renderNode(node))}
        <RootDropZone label={t`Top level`} />
      </DragDropProvider>
      {pageToDelete && (
        <ConfirmationDialog
          dialogId="page-tree-delete"
          title={t`Delete page`}
          subtitle={
            pageToDelete.hasChildren
              ? t`Delete “${pageToDelete.label}” and its sub-pages?`
              : t`Delete “${pageToDelete.label}”?`
          }
          confirmButtonText={t`Delete page`}
          confirmButtonColor="danger"
          onConfirmClick={async () => {
            const target = pageToDelete;
            setPageToDelete(null);
            closeDialog('page-tree-delete');
            if (target.hasChildren) {
              const ids = [target.id, ...getDescendantIds(pages, target.id)];
              for (const id of ids) {
                await deletePage(id);
              }
            } else {
              await deletePage(target.id);
            }
          }}
          onClose={() => {
            setPageToDelete(null);
            closeDialog('page-tree-delete');
          }}
        />
      )}
      {pages.length === 0 && (
        <NavigationDrawerItem
          label={t`No pages yet`}
          Icon={IconNotes}
          variant="placeholder"
        />
      )}
    </NavigationDrawerSection>
  );
};

type PageTreeRowProps = {
  page: PageRecord;
  label: string;
  icon: string | null;
  isActive: boolean;
  hasChildren: boolean;
  isCollapsed: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onCreateSub: () => void;
  onDelete: () => void;
  onDrop: (draggedPageId: string) => void;
};

const PageTreeRow = ({
  page,
  label,
  icon,
  isActive,
  hasChildren,
  isCollapsed,
  onOpen,
  onToggle,
  onCreateSub,
  onDelete,
  onDrop,
}: PageTreeRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { ref: dragRef, handleRef, isDragging } = useDraggable({
    id: page.id,
    type: PAGE_DND_TYPE,
  });
  const { ref: dropRef, isDropTarget } = useDroppable({
    id: `${page.id}-drop`,
    type: PAGE_DND_TYPE,
    accept: PAGE_DND_ACCEPT,
    collisionDetector: pointerIntersection,
    data: { pageId: page.id },
  });

  return (
    <StyledDropHighlight isOver={isDropTarget}>
      <div ref={dropRef}>
        <StyledRow>
          <StyledDragHandle ref={handleRef}>
            <IconGripVertical size={theme.icon.size.sm} />
          </StyledDragHandle>
          <div ref={dragRef} data-dragging={isDragging ? 'true' : undefined} style={{ flex: 1, minWidth: 0 }}>
          <NavigationDrawerItem
            label={icon ? `${icon} ${label}` : label}
            Icon={icon ? undefined : IconNotes}
            to={getAppPath(AppPath.Pages, { pageId: page.id })}
            active={isActive}
            onClick={onOpen}
            iconAccessory={
              hasChildren ? (
                <StyledExpander
                  type="button"
                  aria-label={isCollapsed ? t`Expand page` : t`Collapse page`}
                  aria-expanded={!isCollapsed}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onToggle();
                  }}
                >
                  {isCollapsed ? (
                    <IconChevronRight size={theme.icon.size.sm} />
                  ) : (
                    <IconChevronDown size={theme.icon.size.sm} />
                  )}
                </StyledExpander>
              ) : undefined
            }
            rightOptions={
              <StyledRowActions>
                <LightIconButton
                  size="sm"
                  emphasis="subtle"
                  aria-label={t`New sub-page`}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onCreateSub();
                  }}
                >
                  <IconPlus size={theme.icon.size.sm} />
                </LightIconButton>
                <LightIconButton
                  size="sm"
                  emphasis="subtle"
                  aria-label={t`Delete page`}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onDelete();
                  }}
                >
                  <IconTrash size={theme.icon.size.sm} />
                </LightIconButton>
              </StyledRowActions>
            }
            alwaysShowRightOptions={false}
          />
        </div>
        </StyledRow>
      </div>
    </StyledDropHighlight>
  );
};
