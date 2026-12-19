import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { OpenRecordIn } from 'twenty-shared/types';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useCreateOneRecord } from '@/object-record/hooks/useCreateOneRecord';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { generateEmptyFieldValue } from '@/object-record/utils/generateEmptyFieldValue';
import { DateInput } from '@/ui/field/input/components/DateInput';
import { DND_KIT_COLLISION_PRIORITY } from '@/ui/utilities/drag-and-drop/constants/DndKitCollisionPriority';
import { PointerSensorWithSourceGuard } from '@/ui/utilities/drag-and-drop/sensors/PointerSensorWithSourceGuard';
import { shouldPreventDragActivation } from '@/ui/utilities/drag-and-drop/utils/shouldPreventDragActivation';
import { DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION } from '@/ui/utilities/drag-and-drop/constants/DndKitProviderPluginsWithoutDropAnimation';
import { pointerIntersection } from '@dnd-kit/collision';
import { PointerActivationConstraints } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay, KeyboardSensor, useDragDropManager, useDragDropMonitor, useDraggable, useDroppable } from '@dnd-kit/react';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { IconCheck, IconChevronDown, IconChevronLeft, IconChevronRight, IconDotsVertical, IconEye, IconSearch, IconUsers } from 'twenty-ui/icon';
import { Tag } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import {
  getDefaultSelectField,
  getEmailDomainField,
  getGalleryCardBandColorName,
  getGalleryCardSecondLine,
  getGalleryCardTitle,
  getNearestDateFields,
  getNearestDateLine,
  initialsOfName,
} from './galleryCardData';

const DATABASE_TITLE = msg({ id: 'database.title', message: 'Database' });
const DATABASE_LOADING = msg({
  id: 'database.loading',
  message: 'Loading database',
});
const DATABASE_EMPTY = msg({
  id: 'database.empty',
  message: 'No records yet',
});
const DATABASE_ERROR = msg({
  id: 'database.error',
  message: 'Couldn’t load the database',
});
const DATABASE_RETRY = msg({ id: 'database.retry', message: 'Retry' });
const DATABASE_RECORD_SINGULAR = msg({
  id: 'database.recordCount.singular',
  message: '1 record',
});
const DATABASE_RECORD_PLURAL =
  msg({
    id: 'database.recordCount.plural',
    message: '{recordCount} records',
  });
const DATABASE_CHOOSE_OBJECT = msg({
  id: 'database.chooseObject',
  message: 'Choose a table',
});
const DATABASE_SEARCH_OBJECT = msg({
  id: 'database.searchObject',
  message: 'Search a table',
});
const DATABASE_REMOVE = msg({
  id: 'database.remove',
  message: 'Remove database',
});
const DATABASE_REMOVE_CONFIRM_TITLE = msg({
  id: 'database.removeConfirmTitle',
  message: 'Remove this database?',
});
const DATABASE_REMOVE_CONFIRM_BODY = msg({
  id: 'database.removeConfirmBody',
  message: 'The block leaves the page. The records stay in Wilenny.',
});
const DATABASE_REMOVE_CONFIRM_ACTION = msg({
  id: 'database.removeConfirmAction',
  message: 'Remove',
});
const DATABASE_REMOVE_CONFIRM_CANCEL = msg({
  id: 'database.removeConfirmCancel',
  message: 'Cancel',
});
const DATABASE_NEW_ROW_PLACEHOLDER = msg({
  id: 'database.newRowPlaceholder',
  message: 'New record',
});
const DATABASE_SAVING = msg({ id: 'database.saving', message: 'Saving…' });
const DATABASE_SAVE_ERROR = msg({
  id: 'database.saveError',
  message: 'Couldn’t save',
});
const DATABASE_VIEW_TABLE = msg({
  id: 'database.viewTable',
  message: 'Table',
});
const DATABASE_VIEW_BOARD = msg({
  id: 'database.viewBoard',
  message: 'Board',
});
const DATABASE_VIEW_CALENDAR = msg({
  id: 'database.viewCalendar',
  message: 'Calendar',
});
const DATABASE_VIEW_GALLERY = msg({
  id: 'database.viewGallery',
  message: 'Gallery',
});
const DATABASE_LOAD_MORE = msg({
  id: 'database.loadMore',
  message: 'Load more',
});
const DATABASE_EMPTY_GALLERY = msg({
  id: 'database.emptyGallery',
  message: 'No records',
});
const DATABASE_TODAY = msg({
  id: 'database.today',
  message: 'Today',
});
const DATABASE_MORE_COUNT = msg({
  id: 'database.moreCount',
  message: '+{count} more',
});
const DATABASE_NO_RECORDS_THIS_MONTH = msg({
  id: 'database.noRecordsThisMonth',
  message: 'No records this month',
});
const DATABASE_NO_DATE_FIELD = msg({
  id: 'database.noDateField',
  message: 'This object has no date field',
});
const DATABASE_CALENDAR_PREV = msg({
  id: 'database.calendarPrev',
  message: 'Previous month',
});
const DATABASE_CALENDAR_NEXT = msg({
  id: 'database.calendarNext',
  message: 'Next month',
});
const DATABASE_GROUP_BY = msg({
  id: 'database.groupBy',
  message: 'Group by',
});
const DATABASE_NO_GROUP_FIELD = msg({
  id: 'database.noGroupField',
  message: 'This object has no selection field to group by',
});
const DATABASE_BACK_TO_TABLE = msg({
  id: 'database.backToTable',
  message: 'Back to table',
});
const DATABASE_UNGROUPED = msg({
  id: 'database.ungrouped',
  message: 'No {field}',
});
const DATABASE_EMPTY_BOARD = msg({
  id: 'database.emptyBoard',
  message: 'No records',
});
const DATABASE_MOVED_TO = msg({
  id: 'database.movedTo',
  message: 'Moved to {option}',
});
const DATABASE_MOVE_HINT = msg({
  id: 'database.moveHint',
  message: 'Alt + arrows to move',
});
const DATABASE_VIEWS = msg({ id: 'database.views', message: 'Views' });
const DATABASE_SAVE_CURRENT_VIEW = msg({
  id: 'database.saveCurrentView',
  message: 'Save current view',
});
const DATABASE_VIEW_NAME = msg({
  id: 'database.viewName',
  message: 'View name',
});
const DATABASE_SAVE_VIEW = msg({
  id: 'database.saveView',
  message: 'Save view',
});
const DATABASE_RENAME_VIEW = msg({
  id: 'database.renameView',
  message: 'Rename view',
});
const DATABASE_DELETE_VIEW = msg({
  id: 'database.deleteView',
  message: 'Delete view',
});
const DATABASE_CONFIRM_DELETE_VIEW = msg({
  id: 'database.confirmDeleteView',
  message: 'Delete {viewName}?',
});
const DATABASE_LAST_VIEW_CANNOT_BE_DELETED = msg({
  id: 'database.lastViewCannotBeDeleted',
  message: "The last view can't be deleted",
});
const DATABASE_VIEW_NAME_REQUIRED = msg({
  id: 'database.viewNameRequired',
  message: 'Enter a name',
});
const DATABASE_NAME_ALREADY_USED = msg({
  id: 'database.nameAlreadyUsed',
  message: 'That name is already used',
});
const DATABASE_COPY_VIEW_LINK = msg({
  id: 'database.copyViewLink',
  message: 'Copy link to this view',
});
const DATABASE_CARD_IN_COLUMN = msg({
  id: 'database.cardInColumn',
  message: '{title}, in {column}',
});
const DATABASE_MOVE_HINT_FULL = msg({
  id: 'database.moveHintFull',
  message: '{title}, in {column}. Use Alt + arrow keys to move.',
});
const DATABASE_TABLE_LABEL = msg({
  id: 'database.tableLabel',
  message: '{object} table',
});
const DATABASE_LINK_COPIED = msg({
  id: 'database.linkCopied',
  message: 'Link copied',
});
const DATABASE_DEFAULT_VIEW_NAME = msg({
  id: 'database.defaultViewName',
  message: 'View 1',
});

const BOARD_CARD_DND_TYPE = 'wilenny-database-board-card';
const BOARD_COLUMN_DND_TYPE = 'wilenny-database-board-column';
const UNGROUPED_BOARD_KEY = '__ungrouped__';

type DatabaseViewType = 'table' | 'board' | 'calendar' | 'gallery';

interface StoredDatabaseView {
  id: string;
  name: string;
  viewType: DatabaseViewType;
  groupFieldMetadataId: string | null;
  calendarFieldMetadataId: string | null;
}

const DEFAULT_VIEW_ID = 'view-default';

const parseSavedViews = (raw: unknown): StoredDatabaseView[] => {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is StoredDatabaseView => {
      if (!item || typeof item !== 'object') return false;
      const view = item as Record<string, unknown>;
      return (
        typeof view.id === 'string' &&
        typeof view.name === 'string' &&
        (view.viewType === 'table' ||
          view.viewType === 'board' ||
          view.viewType === 'calendar' ||
          view.viewType === 'gallery')
      );
    }).map((view) => ({
      id: view.id,
      name: view.name,
      viewType: view.viewType,
      groupFieldMetadataId:
        typeof view.groupFieldMetadataId === 'string'
          ? view.groupFieldMetadataId
          : null,
      calendarFieldMetadataId:
        typeof view.calendarFieldMetadataId === 'string'
          ? view.calendarFieldMetadataId
          : null,
    }));
  } catch {
    return [];
  }
};

// Toque largo de 200 ms en táctil (Twenty usa 250 ms en su tablero):
// el arrastre empieza sin retraso para no competir con el scroll, y el
// ratón arrastra tras mover 8 px para no tragarse el clic de la ficha.
const getBoardDragActivationConstraints = (
  event: Pick<PointerEvent, 'pointerType'>,
) =>
  event.pointerType === 'touch'
    ? [
        new PointerActivationConstraints.Delay({
          value: 200,
          tolerance: 5,
        }),
      ]
    : [
        new PointerActivationConstraints.Distance({
          value: 8,
        }),
      ];

const BOARD_DND_SENSORS = [
  PointerSensorWithSourceGuard.configure({
    activationConstraints: getBoardDragActivationConstraints,
    preventActivation: shouldPreventDragActivation,
  }),
  KeyboardSensor,
];

// Escape propio durante el arrastre: el sensor de puntero de dnd-kit
// escucha la tecla solo en el elemento que recibe el puntero, así que
// no basta con delegar. Mientras hay arrastre activo, esta pieza
// escucha Escape en la ventana y cancela con la función del gestor;
// el onDragEnd del proveedor ve canceled=true y no guarda nada.
const BoardDragControls = ({
  scrollRef,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const manager = useDragDropManager();
  const removeEscapeRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      removeEscapeRef.current?.();
      removeEscapeRef.current = null;
    },
    [],
  );

  useDragDropMonitor({
    onDragStart: () => {
      removeEscapeRef.current?.();
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        manager?.actions.stop({ event, canceled: true });
      };
      window.addEventListener('keydown', onKeyDown, true);
      removeEscapeRef.current = () =>
        window.removeEventListener('keydown', onKeyDown, true);
    },
    onDragMove: (event) => {
      // Desplazamiento al acercarse al borde: si el puntero va hacia
      // las columnas que quedan fuera (p. ej. «Sin <campo>»), el
      // tablero se desplaza y la columna destino entra en pantalla.
      const scroller = scrollRef.current;
      const x = event.operation.position.current?.x;
      if (!scroller || !isDefined(x)) return;
      const rect = scroller.getBoundingClientRect();
      const EDGE = 72;
      const STEP = 28;
      if (x > rect.right - EDGE) {
        scroller.scrollLeft += STEP;
      } else if (x < rect.left + EDGE) {
        scroller.scrollLeft -= STEP;
      }
    },
    onDragEnd: () => {
      removeEscapeRef.current?.();
      removeEscapeRef.current = null;
    },
  });
  return null;
};

const SYSTEM_FIELD_NAMES = new Set([
  'id',
  'createdat',
  'updatedat',
  'deletedat',
  'creationdate',
  'lastupdate',
]);

const personLikeFieldTypes = new Set<string>([
  FieldMetadataType.FULL_NAME,
  FieldMetadataType.EMAILS,
  FieldMetadataType.RELATION,
]);

const StyledShell = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  max-width: 100%;
  min-width: 0;
  overflow: visible;
  position: relative;
  width: 100%;
`;

const StyledHead = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledHeadName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledHeadActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[1]};
  margin-left: auto;
  flex: none;
  position: relative;
`;

const StyledHeadSpacer = styled.span`
  flex: 1;
  min-width: 0;
`;

const StyledNewButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.color.blue};
  border: none;
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledNameButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  max-width: 100%;
  min-height: 28px;
  padding: ${themeCssVariables.spacing[1]};
  text-align: left;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledDotsButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: inline-flex;
  height: 28px;
  justify-content: center;
  padding: 0;
  width: 28px;
  flex: none;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledPicker = styled.div`
  animation: page-db-picker-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  left: 0;
  max-height: min(320px, calc(100dvh - ${themeCssVariables.spacing[4]}));
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  min-width: min(280px, calc(100vw - ${themeCssVariables.spacing[4]}));
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  transform-origin: top left;
  z-index: 60;

  @keyframes page-db-picker-in {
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

const StyledPickerSearchRow = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};

  svg {
    flex: none;
  }
`;

const StyledPickerSearchInput = styled.input`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  min-width: 0;
  outline: none;
  width: 100%;

  &::placeholder {
    color: ${themeCssVariables.font.color.tertiary};
  }
`;

const StyledPickerItem = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
  text-align: left;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledRemoveMenu = styled.div`
  animation: page-db-picker-in 140ms ease;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  min-width: 220px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  right: 0;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  transform-origin: top right;
  z-index: 60;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const StyledRemoveItem = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
  text-align: left;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledCount = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
`;

const StyledScroll = styled.div`
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
`;

const StyledTable = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  min-width: 100%;
  table-layout: auto;
  width: max-content;
`;

const StyledTh = styled.th<{ $sticky?: boolean }>`
  background-color: ${themeCssVariables.background.secondary};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 32px;
  left: ${({ $sticky }) => ($sticky ? '0' : 'auto')};
  padding: 0 ${themeCssVariables.spacing[3]};
  position: ${({ $sticky }) => ($sticky ? 'sticky' : 'static')};
  text-align: left;
  white-space: nowrap;
  z-index: ${({ $sticky }) => ($sticky ? '20' : 'auto')};
`;

const StyledTd = styled.td<{ $sticky?: boolean; $readOnly?: boolean }>`
  background-color: ${themeCssVariables.background.primary};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.primary};
  height: 36px;
  left: ${({ $sticky }) => ($sticky ? '0' : 'auto')};
  padding: 0 ${themeCssVariables.spacing[3]};
  /* Primera columna fija: position se pasa como propiedad inline (no clase
     Linaria) porque Linaria no aplica position:sticky a <th>/<td> en este
     entorno (queda relative). El resto va relative para anclar el editor
     en edición dentro de la propia celda. */
  position: ${({ $sticky }) => ($sticky ? 'sticky' : 'relative')};
  vertical-align: middle;
  z-index: ${({ $sticky }) => ($sticky ? '10' : 'auto')};
  ${({ $readOnly }) =>
    $readOnly
      ? `
        color: ${themeCssVariables.font.color.tertiary};
        cursor: default;
      `
      : ''}
`;

const StyledCell = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[2]};
  max-width: 280px;
`;

const StyledCellText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledGhostText = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledCellInput = styled.input`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  display: block;
  font-family: ${themeCssVariables.font.family};
  font-size: 16px;
  height: 32px;
  inset: 0;
  line-height: 30px;
  margin: 0;
  max-width: 100%;
  min-width: 0;
  outline: none;
  padding: 0 ${themeCssVariables.spacing[2]};
  position: absolute;
  width: 100%;

  &:focus {
    border-color: ${themeCssVariables.border.color.strong};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }
`;

const StyledCellSelect = styled.select`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  display: block;
  font-family: ${themeCssVariables.font.family};
  font-size: 16px;
  height: 32px;
  inset: 0;
  line-height: 30px;
  margin: 0;
  max-width: 100%;
  min-width: 0;
  outline: none;
  padding: 0 ${themeCssVariables.spacing[2]};
  position: absolute;
  width: 100%;
  &:focus-visible {
    border-color: ${themeCssVariables.border.color.strong};
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledSaveErrorText = styled.span`
  color: ${themeCssVariables.font.color.danger};
  font-size: ${themeCssVariables.font.size.sm};
  white-space: nowrap;
`;

const StyledSaving = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  white-space: nowrap;
`;

const StyledDateFloat = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-shadow: 0 8px 24px ${themeCssVariables.background.transparent.light};
  max-width: calc(100vw - ${themeCssVariables.spacing[2]});
  padding: ${themeCssVariables.spacing[2]};
  position: fixed;
  z-index: 120;
`;

const StyledAvatar = styled.span`
  align-items: center;
  background-color: ${themeCssVariables.background.transparent.light};
  border: none;
  border-radius: 50%;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  flex: none;
  flex-shrink: 0;
  font-size: 10px;
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 20px;
  justify-content: center;
  line-height: 1;
  max-height: 20px;
  max-width: 20px;
  min-height: 20px;
  min-width: 20px;
  overflow: hidden;
  padding: 0;
  width: 20px;
`;

const StyledStateBox = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[6]} ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledStateText = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledErrorText = styled.span`
  color: ${themeCssVariables.font.color.danger};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledRetryButton = styled.button`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledFooterCount = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledSkeletonRow = styled.div`
  height: 36px;
  padding: 0 ${themeCssVariables.spacing[3]};
  display: flex;
  align-items: center;
`;

const StyledSkeletonBar = styled.div`
  animation: page-db-skeleton 1.2s ease-in-out infinite;
  background-color: ${themeCssVariables.background.transparent.lighter};
  border-radius: ${themeCssVariables.border.radius.sm};
  height: 14px;
  width: 60%;
  max-width: 280px;

  @keyframes page-db-skeleton {
    0%,
    100% {
      opacity: 0.5;
    }
    50% {
      opacity: 1;
    }
  }
`;

const StyledViewSwitch = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: inline-flex;
  flex: none;
  padding: 2px;
`;

const StyledViewButton = styled.button<{ $active?: boolean }>`
  background: ${({ $active }) =>
    $active ? themeCssVariables.background.primary : 'transparent'};
  border: none;
  border-radius: 2px;
  box-shadow: ${({ $active }) =>
    $active
      ? `0 1px 2px ${themeCssVariables.background.transparent.light}`
      : 'none'};
  color: ${({ $active }) =>
    $active
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.tertiary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${({ $active }) =>
    $active ? themeCssVariables.font.weight.medium : themeCssVariables.font.weight.regular};
  padding: 3px ${themeCssVariables.spacing[2]};
  white-space: nowrap;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledGroupLabel = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  white-space: nowrap;
`;

const StyledGroupSelect = styled.select`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  max-width: 160px;
  padding: 3px ${themeCssVariables.spacing[1]};
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;


const StyledLinkCopiedToast = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  bottom: ${themeCssVariables.spacing[2]};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  left: ${themeCssVariables.spacing[2]};
  max-width: calc(100% - ${themeCssVariables.spacing[4]});
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  position: absolute;
  z-index: 90;

  @media (max-width: 520px) {
    bottom: ${themeCssVariables.spacing[3]};
    left: ${themeCssVariables.spacing[3]};
    min-height: 44px;
  }
`;

const StyledViewsWrap = styled.div`
  display: inline-flex;
  flex: none;
  min-width: 0;
  position: relative;
`;

const StyledViewsButton = styled.button`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  max-width: 180px;
  min-height: 28px;
  padding: 3px ${themeCssVariables.spacing[2]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    max-width: 110px;
    padding: 3px ${themeCssVariables.spacing[1]};

    svg:last-child {
      display: none;
    }
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsButtonName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledViewsMenu = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  left: 0;
  max-height: min(360px, calc(100dvh - ${themeCssVariables.spacing[4]}));
  max-width: calc(100vw - ${themeCssVariables.spacing[4]});
  min-width: min(280px, calc(100vw - ${themeCssVariables.spacing[4]}));
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  top: calc(100% + ${themeCssVariables.spacing[1]});
  z-index: 70;

  @media (max-width: 520px) {
    border-radius: ${themeCssVariables.border.radius.md} ${themeCssVariables.border.radius.md} 0 0;
    bottom: 0;
    left: 0;
    max-height: 80dvh;
    position: fixed;
    right: 0;
    top: auto;
    width: auto;
  }
`;

const StyledViewsMenuAction = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  min-height: 32px;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsDivider = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  margin: ${themeCssVariables.spacing[1]} 0;
`;

const StyledViewsRowWrap = styled.div`
  position: relative;
`;

const StyledViewsRow = styled.div`
  align-items: center;
  display: flex;
  min-height: 32px;

  @media (max-width: 520px) {
    min-height: 44px;
  }
`;

const StyledViewsRowMain = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  min-height: 32px;
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsRowName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledViewsCheck = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: inline-flex;
  flex: none;
  width: 18px;
`;

const StyledViewsRowMenu = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 2px 12px ${themeCssVariables.background.transparent.light};
  box-sizing: border-box;
  min-width: 180px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  right: 0;
  top: calc(100% + 2px);
  z-index: 80;
`;

const StyledViewsRowMenuItem = styled.button<{ $disabled?: boolean }>`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${({ $disabled }) =>
    $disabled
      ? themeCssVariables.font.color.tertiary
      : themeCssVariables.font.color.primary};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  min-height: 32px;
  opacity: ${({ $disabled }) => ($disabled ? 0.55 : 1)};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
  width: 100%;

  &:hover {
    background-color: ${({ $disabled }) =>
      $disabled
        ? 'transparent'
        : themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledViewsFormLabel = styled.label`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledViewsNameInput = styled.input`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  height: 36px;
  padding: 0 ${themeCssVariables.spacing[2]};
  width: 100%;

  &:focus {
    border-color: ${themeCssVariables.border.color.strong};
    outline: none;
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
`;

const StyledViewsError = styled.span`
  color: ${themeCssVariables.font.color.danger};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
`;

const StyledViewsFormActions = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

const StyledViewsPrimaryButton = styled.button`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  min-height: 32px;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsSecondaryButton = styled.button`
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  min-height: 32px;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }

  @media (max-width: 520px) {
    min-height: 44px;
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledViewsConfirm = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledViewsConfirmText = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledBoardScroll = styled.div`
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  height: 240px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[3]};
  scrollbar-width: thin;
`;

const StyledBoardColumn = styled.div<{
  $highlightColor?: string;
  $isDropTarget?: boolean;
}>`
  border: 1px solid
    ${({ $isDropTarget, $highlightColor }) =>
      $isDropTarget ? ($highlightColor ?? 'transparent') : 'transparent'};
  border-radius: 6px;
  box-sizing: border-box;
  display: flex;
  flex: none;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  transition: border-color 140ms ease;
  width: 260px;
`;

const StyledBoardColumnHead = styled.div`
  align-items: center;
  display: flex;
  flex: none;
  gap: ${themeCssVariables.spacing[2]};
  padding: 0 ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledBoardDot = styled.span<{ $color?: string }>`
  background-color: ${({ $color }) => $color ?? themeCssVariables.font.color.tertiary};
  border-radius: 50%;
  display: inline-block;
  flex: none;
  height: 8px;
  width: 8px;
`;

const StyledBoardColumnTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.medium};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledBoardColumnCount = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  flex: none;
`;

const StyledBoardCards = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  min-height: 0;
  overflow-y: auto;
  padding-right: 2px;
  scrollbar-width: thin;
`;

const StyledBoardCard = styled.button<{ $isDragging?: boolean }>`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 4px;
  box-shadow: ${({ $isDragging }) =>
    $isDragging
      ? '0 10px 24px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.10)'
      : 'none'};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: grab;
  display: flex;
  flex: none;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: 2px;
  opacity: ${({ $isDragging }) => ($isDragging ? '0.45' : '1')};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  text-align: left;
  touch-action: none;
  width: 100%;

  &:active {
    cursor: grabbing;
  }

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledBoardDragOverlayCard = styled.div`
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 4px;
  box-shadow:
    0 12px 28px rgba(0, 0, 0, 0.18),
    0 3px 8px rgba(0, 0, 0, 0.12);
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: grabbing;
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: 2px;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  pointer-events: none;
  width: 100%;
`;

const StyledBoardSaveError = styled.div`
  display: flex;
  justify-content: flex-start;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]} 0;
`;

const StyledBoardMoveHint = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  white-space: nowrap;
`;

const StyledSrOnly = styled.span`
  border: 0;
  clip: rect(0, 0, 0, 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  padding: 0;
  position: absolute;
  white-space: nowrap;
  width: 1px;
`;

// Calendario (7b-4): rejilla de 7 columnas, lunes primero.
const StyledCalendar = styled.div`
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const StyledWeekGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[1]};
  grid-template-columns: 56px repeat(7, 1fr);
  width: 100%;
`;

const StyledWeekTimeColumn = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledWeekTimeLabel = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  height: 40px;
  line-height: 40px;
  text-align: right;
  padding-right: ${themeCssVariables.spacing[1]};
`;

const StyledWeekDayColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const StyledWeekDayHead = styled.div<{ $isToday?: boolean }>`
  color: ${({ $isToday }) => ($isToday ? themeCssVariables.font.color.inverted : themeCssVariables.font.color.primary)};
  background: ${({ $isToday }) => ($isToday ? themeCssVariables.color.blue : 'transparent')};
  border-radius: ${themeCssVariables.border.radius.md};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: ${themeCssVariables.spacing[1]};
  text-align: center;
`;

const StyledWeekDayBody = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  height: 960px;
  position: relative;
`;

const StyledWeekHourCell = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  height: 40px;
  width: 100%;
  cursor: pointer;
`;

const StyledWeekEvent = styled.button`
  background: ${themeCssVariables.color.blue};
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  left: 2px;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  right: 2px;
  text-align: left;
`;

const StyledWeekNowLine = styled.div`
  background: ${themeCssVariables.color.red};
  height: 2px;
  left: 0;
  position: absolute;
  right: 0;
  z-index: 2;
`;

const StyledCalendarLayout = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const StyledCalendarSide = styled.aside`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  min-width: 220px;
  width: 260px;
`;

const StyledCalendarSideSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledCalendarSideTitle = styled.h3`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin: 0;
`;

const StyledCalendarSideEmpty = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  margin: 0;
`;

const StyledCalendarSideEvent = styled.button`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-align: left;
`;

const StyledCalendarSideButton = styled.button`
  background: ${themeCssVariables.color.blue};
  border: none;
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledCalendarShortcut = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledCalendarHead = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  padding: 0 0 ${themeCssVariables.spacing[2]};
`;

const StyledCalendarTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  white-space: nowrap;
`;

const StyledCalendarSpacer = styled.span`
  flex: 1;
`;

const StyledCalendarNavButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  flex: none;
  height: 24px;
  justify-content: center;
  padding: 0;
  width: 24px;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledCalendarTodayButton = styled.button`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  padding: 3px ${themeCssVariables.spacing[2]};
  white-space: nowrap;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledCalendarWeekdays = styled.div`
  display: grid;
  gap: 0;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  padding: 0 0 ${themeCssVariables.spacing[1]};
`;

const StyledCalendarWeekday = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: 11px;
  overflow: hidden;
  padding: 0 ${themeCssVariables.spacing[1]};
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledCalendarGrid = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 6px;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  overflow: hidden;
  width: 100%;
`;

const StyledCalendarCell = styled.button<{
  $isOtherMonth?: boolean;
  $isSelected?: boolean;
}>`
  aspect-ratio: 1;
  background: ${({ $isOtherMonth }) =>
    $isOtherMonth
      ? themeCssVariables.background.secondary
      : themeCssVariables.background.primary};
  border: none;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  border-left: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 0;
  box-shadow: inset 0 0 0 ${({ $isSelected }) => ($isSelected ? '2px' : '0')} ${({ $isSelected }) =>
    $isSelected ? themeCssVariables.border.color.medium : 'transparent'};
  box-sizing: border-box;
  color: ${({ $isOtherMonth }) =>
    $isOtherMonth
      ? themeCssVariables.font.color.secondary
      : themeCssVariables.font.color.primary};
  cursor: ${({ $isOtherMonth }) => ($isOtherMonth ? 'default' : 'pointer')};
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: 2px;
  min-height: 96px;
  min-width: 0;
  overflow: hidden;
  padding: ${themeCssVariables.spacing[1]};
  text-align: left;

  &:nth-child(7n + 1) {
    border-left: none;
  }
  &:nth-child(-n + 7) {
    border-top: none;
  }
`;

const StyledCalendarDayNumber = styled.span<{ $isToday?: boolean }>`
  align-items: center;
  background: ${({ $isToday }) =>
    $isToday ? themeCssVariables.accent.accent9 : 'transparent'};
  border-radius: ${({ $isToday }) => ($isToday ? '50%' : '0')};
  color: ${({ $isToday }) =>
    $isToday
      ? themeCssVariables.font.color.onAccent
      : 'inherit'};
  display: inline-flex;
  flex: none;
  font-size: 11px;
  font-weight: ${({ $isToday }) =>
    $isToday ? themeCssVariables.font.weight.medium : 'normal'};
  height: 20px;
  justify-content: center;
  margin-left: auto;
  width: 20px;
`;

const StyledCalendarPill = styled.button`
  background: ${themeCssVariables.background.transparent.light};
  border: none;
  border-radius: 4px;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: block;
  font-family: ${themeCssVariables.font.family};
  font-size: 11px;
  line-height: 1.4;
  overflow: hidden;
  padding: 1px ${themeCssVariables.spacing[1]};
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.lighter};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledCalendarMore = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: 11px;
  padding: 0 ${themeCssVariables.spacing[1]};
`;

const StyledCalendarDots = styled.span`
  display: none;
  gap: 3px;
  justify-content: center;
  padding: 2px 0 0;
`;

const StyledCalendarDayList = styled.div`
  display: none;
  flex-direction: column;
  margin-top: ${themeCssVariables.spacing[2]};

  @media (max-width: 520px) {
    display: flex;
  }
`;

const StyledCalendarDayRow = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  height: 44px;
  overflow: hidden;
  padding: 0 ${themeCssVariables.spacing[2]};
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledCalendarEmptyNote = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[3]} 0 0;
  text-align: center;
`;

// A 390 px la rejilla sigue a 7 columnas; las píldoras se reducen a
// puntos con la inicial y aparece la lista del día seleccionado.
const StyledCalendarMobile = styled.div`
  @media (max-width: 520px) {
    ${StyledCalendarPill} {
      display: none;
    }
    ${StyledCalendarMore} {
      display: none;
    }
    ${StyledCalendarDots} {
      display: flex;
    }
  }
`;

const StyledCalendarDot = styled.span`
  align-items: center;
  background: ${themeCssVariables.accent.accent9};
  border-radius: 50%;
  color: ${themeCssVariables.font.color.onAccent};
  display: inline-flex;
  font-size: 9px;
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 16px;
  justify-content: center;
  line-height: 1;
  width: 16px;
`;

const StyledBoardCardTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: 13px;
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
`;

const StyledBoardCardLine = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: 11px;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
`;

// Galería (7b-5): rejilla de tarjetas, columnas según el ancho del bloque.
const StyledGallery = styled.div`
  container-name: database-gallery;
  container-type: inline-size;
  box-sizing: border-box;
  padding: ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const StyledGalleryGrid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @container database-gallery (max-width: 900px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @container database-gallery (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @container database-gallery (max-width: 520px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const StyledGalleryCard = styled.button`
  align-items: stretch;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 4px;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  min-width: 0;
  overflow: hidden;
  padding: 0;
  text-align: left;
  width: 100%;

  &:hover {
    box-shadow:
      0 4px 12px rgba(0, 0, 0, 0.08),
      0 1px 3px rgba(0, 0, 0, 0.06);
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledGalleryBand = styled.div<{ $backgroundColor?: string }>`
  align-items: center;
  background-color: ${({ $backgroundColor }) =>
    $backgroundColor
      ? (themeCssVariables.tag.background as Record<string, string>)[$backgroundColor] ??
        themeCssVariables.background.tertiary
      : themeCssVariables.background.tertiary};
  box-sizing: border-box;
  display: flex;
  height: 96px;
  justify-content: center;
  width: 100%;

  @media (max-width: 520px) {
    height: 72px;
  }
`;

const StyledGalleryAvatar = styled.span`
  align-items: center;
  background-color: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 50%;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-size: 16px;
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 44px;
  justify-content: center;
  width: 44px;
`;

const StyledGalleryCardBody = styled.span`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const StyledGalleryCardTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  display: -webkit-box;
  font-size: 13px;
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  width: 100%;
`;

const StyledGalleryCardLine = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-size: 11px;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
`;

const StyledGalleryLoadMore = styled.button`
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[4]};

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 1px;
  }

`;

const StyledGalleryEmpty = styled.div`
  align-items: center;
  display: flex;
  justify-content: center;
  padding: ${themeCssVariables.spacing[6]} ${themeCssVariables.spacing[4]};
`;

const StyledGallerySkeletonBand = styled.div`
  animation: page-db-skeleton 1.2s ease-in-out infinite;
  background-color: ${themeCssVariables.background.transparent.lighter};
  height: 96px;
  width: 100%;
`;

const StyledGallerySkeletonLine = styled.div`
  animation: page-db-skeleton 1.2s ease-in-out infinite;
  background-color: ${themeCssVariables.background.transparent.lighter};
  border-radius: ${themeCssVariables.border.radius.sm};
  height: 12px;
  width: 70%;
`;

type BoardCardData = {
  recordId: string;
  title: string;
  secondLine: string;
  dateLine: string;
  tags: { label: string; color: string }[];
};

const BoardCard = ({
  card,
  columnLabel,
  moveHint,
  onOpen,
  onMoveByKeyboard,
}: {
  card: BoardCardData;
  columnLabel: string;
  moveHint: (title: string, column: string) => string;
  onOpen: (recordId: string) => void;
  onMoveByKeyboard: (recordId: string, direction: -1 | 1) => void;
}) => {
  const { ref, isDragging } = useDraggable({
    id: card.recordId,
    type: BOARD_CARD_DND_TYPE,
    data: { recordId: card.recordId },
  });
  const wasDraggingRef = useRef(false);
  useEffect(() => {
    if (isDragging) wasDraggingRef.current = true;
  }, [isDragging]);
  return (
    <StyledBoardCard
      ref={ref}
      type="button"
      $isDragging={isDragging}
      aria-label={moveHint(card.title, columnLabel)}
      data-testid="database-board-card"
      data-record-id={card.recordId}
      data-column-label={columnLabel}
      onClick={(event) => {
        event.stopPropagation();
        if (wasDraggingRef.current) {
          wasDraggingRef.current = false;
          return;
        }
        onOpen(card.recordId);
      }}
      onKeyDown={(event) => {
        if (!event.altKey) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          onMoveByKeyboard(card.recordId, -1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          onMoveByKeyboard(card.recordId, 1);
        }
      }}
    >
      <StyledBoardCardTitle>{card.title}</StyledBoardCardTitle>
      {card.secondLine ? (
        <StyledBoardCardLine>{card.secondLine}</StyledBoardCardLine>
      ) : null}
      {card.dateLine ? (
        <StyledBoardCardLine>{card.dateLine}</StyledBoardCardLine>
      ) : null}
      {card.tags.length > 0 ? (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
          {card.tags.map((tag, i) => (
            <Tag key={i} color={tag.color as any}>
              {tag.label}
            </Tag>
          ))}
        </div>
      ) : null}
    </StyledBoardCard>
  );
};

const BoardColumn = ({
  groupKey,
  title,
  dotColor,
  highlightColor,
  count,
  children,
}: {
  groupKey: string;
  title: string;
  dotColor?: string;
  highlightColor?: string;
  count: number;
  children: React.ReactNode;
}) => {
  const { droppable, ref } = useDroppable({
    id: `database-board-column-${groupKey}`,
    collisionPriority: DND_KIT_COLLISION_PRIORITY,
    type: BOARD_COLUMN_DND_TYPE,
    accept: BOARD_CARD_DND_TYPE,
    collisionDetector: pointerIntersection,
   data: { groupKey },
  });
  return (
    <StyledBoardColumn
      ref={ref}
      $isDropTarget={droppable.isDropTarget}
      $highlightColor={highlightColor}
      data-testid="database-board-column"
      data-group-value={groupKey}
      data-drop-target={droppable.isDropTarget ? 'true' : undefined}
    >
      <StyledBoardColumnHead>
        <StyledBoardDot $color={dotColor} />
        <StyledBoardColumnTitle>{`${title} · ${count}`}</StyledBoardColumnTitle>
      </StyledBoardColumnHead>
      <StyledBoardCards>{children}</StyledBoardCards>
    </StyledBoardColumn>
  );
};

const toFieldValue = (value: unknown): string => {
  if (!isDefined(value)) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (
      typeof record.firstName === 'string' ||
      typeof record.lastName === 'string'
    ) {
      return `${String(record.firstName ?? '')} ${String(record.lastName ?? '')}`.trim();
    }
    if (typeof record.primaryEmail === 'string') return record.primaryEmail;
    if (typeof record.number === 'string') return record.number;
    // LINKS (p. ej. domainName): { primaryLinkUrl, primaryLinkLabel, secondaryLinks }
    if (typeof record.primaryLinkUrl === 'string') {
      if (record.primaryLinkLabel) return String(record.primaryLinkLabel);
      return record.primaryLinkUrl;
    }
    // CURRENCY (p. ej. annualRevenue): { amountMicros, currencyCode }
    if (typeof record.amountMicros === 'number') {
      return String(record.amountMicros / 1000000);
    }
    if (typeof record.name === 'string') return record.name;
    const label = record.label;
    if (typeof label === 'string') return label;
  }
  return '';
};

const initialsOf = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

type SavingKey = { rowId: string; fieldName: string } | null;

const savingCellKey = (cell: SavingKey) =>
  cell ? `${cell.rowId}|${cell.fieldName}` : null;

const focusGhostInputAtEnd = (
  input: HTMLInputElement | null,
  again = true,
) => {
  if (!input) return;
  input.focus({ preventScroll: true });
  const end = input.value.length;
  try {
    input.setSelectionRange(end, end);
  } catch {
    // ignore selection errors
  }
  if (again) {
    window.setTimeout(() => {
      if (document.activeElement !== input) {
        focusGhostInputAtEnd(input, false);
      }
    }, 120);
  }
};

const toEditText = (value: unknown): string => {
  if (!isDefined(value)) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.firstName === 'string' && record.firstName) {
      const last = typeof record.lastName === 'string' ? record.lastName : '';
      return last ? `${record.firstName} ${last}` : record.firstName;
    }
    if (typeof record.primaryEmail === 'string' && record.primaryEmail)
      return record.primaryEmail;
    if (
      typeof record.primaryPhoneNumber === 'string' &&
      record.primaryPhoneNumber
    ) {
      return record.primaryPhoneNumber;
    }
  }
  return '';
};

const parseFullNameParts = (text: string): [string, string] => {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return ['', ''];
  if (parts.length === 1) return [parts[0], ''];
  return [parts[0], parts.slice(1).join(' ')];
};

const parseNumberInput = (
  raw: string,
): { ok: true; value: number | null } | { ok: false } => {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  if (!normalized) return { ok: true, value: null };
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? { ok: true, value: parsed } : { ok: false };
};

const formatNumberInput = (value: unknown): string =>
  typeof value === 'number' && Number.isFinite(value) ? String(value) : '';

const buildFieldInputFromText = (
  field: { type: string; name: string },
  text: string,
): { ok: true; input: unknown } | { ok: false } => {
  switch (field.type) {
    case FieldMetadataType.FULL_NAME: {
      const [firstName, lastName] = parseFullNameParts(text);
      return { ok: true, input: { firstName, lastName } };
    }
    case FieldMetadataType.EMAILS:
      return {
        ok: true,
        input: { primaryEmail: text.trim() },
      };
    case FieldMetadataType.PHONES:
      return {
        ok: true,
        input: { primaryPhoneNumber: text.trim() },
      };
    case FieldMetadataType.NUMBER: {
      const parsed = parseNumberInput(text);
      return parsed.ok ? { ok: true, input: parsed.value } : { ok: false };
    }
    case FieldMetadataType.TEXT:
    default:
      return { ok: true, input: text.trim() };
  }
};

const parseDateOnly = (value: string | null): string | null => {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
};

const toDateTimeLocal = (value: unknown): string => {
  if (typeof value !== 'string' || !value) return '';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (!match) return '';
  const date = match[1];
  const time = match[2] ?? '00:00';
  return `${date}T${time}`;
};

const NON_EDITABLE_TYPES = new Set<string>([
  FieldMetadataType.RELATION,
  FieldMetadataType.MORPH_RELATION,
  FieldMetadataType.CURRENCY,
  FieldMetadataType.FILES,
  FieldMetadataType.POSITION,
  FieldMetadataType.UUID,
  FieldMetadataType.ACTOR,
  FieldMetadataType.TS_VECTOR,
  FieldMetadataType.RAW_JSON,
  FieldMetadataType.RICH_TEXT,
  FieldMetadataType.ADDRESS,
  FieldMetadataType.ARRAY,
  FieldMetadataType.LINKS,
  FieldMetadataType.BOOLEAN,
  FieldMetadataType.RATING,
]);

const EDITABLE_TEXT_TYPES = new Set<string>([
  FieldMetadataType.TEXT,
  FieldMetadataType.FULL_NAME,
  FieldMetadataType.EMAILS,
  FieldMetadataType.NUMBER,
  FieldMetadataType.PHONES,
]);

type EditingCell = { rowId: string; fieldName: string };
type CellError = { rowId: string; fieldName: string; until: number };
type OptimisticCell = { rowId: string; fieldName: string; value: unknown };

export const DatabaseNodeView = ({
  node,
  updateAttributes,
  getPos,
  deleteNode,
}: NodeViewProps) => {
  const { t, i18n } = useLingui();
  const theme = useTheme();
  const { objectMetadataItems } = useObjectMetadataItems();
  const storedObjectMetadataId =
    (node.attrs?.objectMetadataId as string | null) ?? null;
  const storedViewType =
    (node.attrs?.viewType as string | null) ?? null;
  const storedGroupFieldMetadataId =
    (node.attrs?.groupFieldMetadataId as string | null) ?? null;
  const storedCalendarFieldMetadataId =
    (node.attrs?.calendarFieldMetadataId as string | null) ?? null;
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [isRemoveMenuOpen, setIsRemoveMenuOpen] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  const [pendingObjectId, setPendingObjectId] = useState<string | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const removeWrapRef = useRef<HTMLDivElement>(null);
  const pickerSearchRef = useRef<HTMLInputElement>(null);
  const storedSavedViews = (node.attrs?.savedViews as string | null) ?? null;
  const storedActiveViewId =
    (node.attrs?.activeViewId as string | null) ?? null;
  const viewsWrapRef = useRef<HTMLDivElement>(null);
  const viewsButtonRef = useRef<HTMLButtonElement>(null);
  const pickerButtonRef = useRef<HTMLButtonElement>(null);
  const removeButtonRef = useRef<HTMLButtonElement>(null);
  const rowMenuButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevViewsMenuOpenRef = useRef(false);
  const prevPickerOpenRef = useRef(false);
  const prevRemoveMenuOpenRef = useRef(false);
  const previouslyFocusedRef = useRef<Element | null>(null);
  const [isViewsMenuOpen, setIsViewsMenuOpen] = useState(false);
  const [openViewRowMenuId, setOpenViewRowMenuId] = useState<string | null>(
    null,
  );
  const [viewFormMode, setViewFormMode] = useState<
    'save' | 'rename' | null
  >(null);
  const [viewFormTargetId, setViewFormTargetId] = useState<string | null>(
    null,
  );
  const [viewNameDraft, setViewNameDraft] = useState('');
  const [viewNameError, setViewNameError] = useState<string | null>(null);
  const [viewToDelete, setViewToDelete] = useState<StoredDatabaseView | null>(
    null,
  );
  const viewNameInputRef = useRef<HTMLInputElement>(null);
  const [urlViewId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('v');
    } catch {
      return null;
    }
  });
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const linkCopiedTimerRef = useRef<number | undefined>(undefined);
  const { openDialog: openRemoveDialog, closeDialog: closeRemoveDialog } =
    useDialog();
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingDraft, setEditingDraft] = useState<unknown>(null);
  const [optimisticCell, setOptimisticCell] =
    useState<OptimisticCell | null>(null);
  const [savingCell, setSavingCell] = useState<SavingKey>(null);
  const [cellError, setCellError] = useState<CellError | null>(null);
  const [boardMoveAnnouncement, setBoardMoveAnnouncement] = useState('');
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [calendarSelectedDay, setCalendarSelectedDay] = useState<string | null>(null);
  const [calendarViewMode, setCalendarViewMode] = useState<'month' | 'week'>('month');
  const [calendarWeekStart, setCalendarWeekStart] = useState<Date>(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  });
  const [galleryVisibleCount, setGalleryVisibleCount] = useState(30);
  const boardScrollRef = useRef<HTMLDivElement | null>(null);
  const [boardOptimisticMove, setBoardOptimisticMove] = useState<{
    recordId: string;
    optionValue: string | null;
  } | null>(null);
  const boardMoveInFlightRef = useRef(false);
  const [ghostEdit, setGhostEdit] = useState(false);
  const [ghostText, setGhostText] = useState('');
  const [ghostCreating, setGhostCreating] = useState(false);
  const [dateFloat, setDateFloat] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const cellInputRef = useRef<HTMLInputElement | null>(null);
  const ghostInputRef = useRef<HTMLInputElement | null>(null);
  const editingRef = useRef<{
    cell: EditingCell | null;
    draft: unknown;
    fieldType: string;
    fieldName: string;
  }>({ cell: null, draft: null, fieldType: '', fieldName: '' });
  const ghostRef = useRef<{
    active: boolean;
    text: string;
    creating: boolean;
    createdId: string | null;
  }>({ active: false, text: '', creating: false, createdId: null });
  const errorTimerRef = useRef<number | undefined>(undefined);
  const dateInstanceId = useMemo(
    () => `database-date-${editingCell?.rowId ?? 'x'}-${editingCell?.fieldName ?? 'x'}`,
    [editingCell?.rowId, editingCell?.fieldName],
  );

  useEffect(() => {
    editingRef.current = {
      cell: editingCell,
      draft: editingDraft,
      fieldType: editingRef.current.fieldType,
      fieldName: editingCell?.fieldName ?? '',
    };
  }, [editingCell, editingDraft]);

  useEffect(() => {
    ghostRef.current = {
      ...ghostRef.current,
      active: ghostEdit,
      text: ghostText,
      creating: ghostCreating,
    };
  }, [ghostEdit, ghostText, ghostCreating]);

  useEffect(
    () => () => {
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      if (linkCopiedTimerRef.current)
        window.clearTimeout(linkCopiedTimerRef.current);
    },
    [],
  );

  const personItem = useMemo(
    () =>
      objectMetadataItems.find((item) => item.nameSingular === 'person') ??
      null,
    [objectMetadataItems],
  );

  const objectItem = useMemo(() => {
    const byId = objectMetadataItems.find(
      (item) => item.id === storedObjectMetadataId,
    );
    return byId ?? personItem;
  }, [objectMetadataItems, personItem, storedObjectMetadataId]);

  // Persiste el id real de Personas la primera vez que la vista lo resuelve.
  // updateAttributes no marca la página como modificada por sí solo; el
  // autoguardado de la página solo guarda el bloque cuando ya cambió.
  useEffect(() => {
    if (!storedObjectMetadataId && objectItem) {
      updateAttributes({ objectMetadataId: objectItem.id });
    }
  }, [objectItem, storedObjectMetadataId, updateAttributes]);

  const objectMetadataId = storedObjectMetadataId ?? objectItem?.id ?? null;

  const fields = useMemo(() => {
    if (!objectItem) return [];
    const activeFields = objectItem.fields.filter(
      (field) => field.isActive !== false,
    );
    const isSystemField = (field: (typeof activeFields)[number]) =>
      SYSTEM_FIELD_NAMES.has(field.name.toLowerCase().replace(/[^a-z]/g, ''));
    const nonSystem = activeFields.filter((field) => !isSystemField(field));
    const source = nonSystem.length > 0 ? nonSystem : activeFields;
    return source.slice(0, 5).map((field) => ({
      id: field.id,
      name: field.name,
      label: field.label,
      type: String(field.type),
      options: (field.options ?? []).filter(
        (option) => option.isActive !== false,
      ),
    }));
  }, [objectItem]);

  const objectNameSingular = objectItem?.nameSingular ?? 'person';
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openRecordShowPage } = useOpenRecordShowPage();
  const resolvedOpenRecordIn = useResolveOpenRecordIn(objectNameSingular);
  const viewType =
    storedViewType === 'board'
      ? 'board'
      : storedViewType === 'calendar'
        ? 'calendar'
        : storedViewType === 'gallery'
          ? 'gallery'
          : 'table';
  const savedViews = useMemo(
    () => parseSavedViews(storedSavedViews),
    [storedSavedViews],
  );
  const linkView = useMemo(
    () =>
      urlViewId
        ? (savedViews.find((view) => view.id === urlViewId) ?? null)
        : null,
    [savedViews, urlViewId],
  );
  const activeSavedView = useMemo(
    () =>
      savedViews.find((view) => view.id === storedActiveViewId) ??
      savedViews.find((view) => view.id === DEFAULT_VIEW_ID) ??
      null,
    [savedViews, storedActiveViewId],
  );
  const currentViewName = useMemo(() => {
    if (linkView) return linkView.name;
    if (activeSavedView) return activeSavedView.name;
    return t(DATABASE_DEFAULT_VIEW_NAME);
  }, [activeSavedView, linkView, t]);
  const effectiveViewType: DatabaseViewType = linkView
    ? linkView.viewType
    : (viewType as DatabaseViewType);
  const effectiveGroupFieldMetadataId = linkView
    ? linkView.groupFieldMetadataId
    : storedGroupFieldMetadataId;
  const effectiveCalendarFieldMetadataId = linkView
    ? linkView.calendarFieldMetadataId
    : storedCalendarFieldMetadataId;
  const isBoardView = effectiveViewType === 'board';
  const isCalendarView = effectiveViewType === 'calendar';
  const isGalleryView = effectiveViewType === 'gallery';
  const selectGroupFields = useMemo(() => {
    if (!objectItem) return [];
    return objectItem.fields.filter(
      (field) =>
        field.isActive !== false &&
        field.type === FieldMetadataType.SELECT &&
        (field.options ?? []).some((option) => option.isActive !== false),
    );
  }, [objectItem]);
  const groupField = useMemo(() => {
    if (selectGroupFields.length === 0) return null;
    return (
      selectGroupFields.find((field) => field.id === effectiveGroupFieldMetadataId) ??
      selectGroupFields[0]
    );
  }, [selectGroupFields, effectiveGroupFieldMetadataId]);
  const groupFieldLabel = groupField?.label ?? '';
  const ungroupedTitle = groupField
    ? i18n._(DATABASE_UNGROUPED, { field: groupFieldLabel })
    : '';
  const allGroupFields = useMemo(
    () =>
      objectItem?.fields.filter((field) => field.isActive !== false) ?? [],
    [objectItem],
  );
  const emailDomainField = useMemo(() => {
    const candidates = allGroupFields.filter(
      (field) =>
        field.type === FieldMetadataType.EMAILS ||
        field.type === FieldMetadataType.LINKS,
    );
    return candidates[0] ?? null;
  }, [allGroupFields]);
  const nearestDateField = useMemo(() => {
    // La fecha más cercana con valor en el registro se resuelve por
    // tarjeta en cardDateLineOf; aquí solo va el conjunto de candidatas.
    // Se excluyen los campos de sistema (createdAt/updatedAt): pisarían
    // siempre a la fecha útil del registro (p. ej. closeDate).
    return allGroupFields.filter((field) => {
      const normalized = field.name.toLowerCase().replace(/[^a-z]/g, '');
      return (
        !SYSTEM_FIELD_NAMES.has(normalized) &&
        (field.type === FieldMetadataType.DATE ||
          field.type === FieldMetadataType.DATE_TIME)
      );
    });
  }, [allGroupFields]);
  // Calendario (7b-4): campos de fecha, por defecto el primero que no
  // sea solo hora. Se excluyen los de sistema (createdAt/updatedAt):
  // pisarían siempre a la fecha útil del registro (p. ej. closeDate).
  const dateFields = useMemo(() => {
    if (!objectItem) return [];
    return objectItem.fields.filter(
      (field) =>
        field.isActive !== false &&
        !SYSTEM_FIELD_NAMES.has(
          field.name.toLowerCase().replace(/[^a-z]/g, ''),
        ) &&
        (field.type === FieldMetadataType.DATE ||
          field.type === FieldMetadataType.DATE_TIME),
    );
  }, [objectItem]);
  const calendarField = useMemo(() => {
    if (dateFields.length === 0) return null;
    const stored = dateFields.find(
      (field) => field.id === effectiveCalendarFieldMetadataId,
    );
    if (stored) return stored;
    return (
      dateFields.find((field) => field.type === FieldMetadataType.DATE) ??
      dateFields[0]
    );
  }, [dateFields, effectiveCalendarFieldMetadataId]);
  // Galería (7b-5): reutiliza los campos por defecto vía helper compartido.
  const gallerySelectField = useMemo(
    () => getDefaultSelectField(objectItem),
    [objectItem],
  );
  const galleryEmailDomainField = useMemo(
    () => getEmailDomainField(objectItem),
    [objectItem],
  );
  const galleryDateFields = useMemo(
    () => getNearestDateFields(objectItem),
    [objectItem],
  );
  const { createOneRecord } = useCreateOneRecord({ objectNameSingular });
  const { updateOneRecord } = useUpdateOneRecord();
  const createOneRef = useRef(createOneRecord);
  createOneRef.current = createOneRecord;
  const updateOneRef = useRef(updateOneRecord);
  updateOneRef.current = updateOneRecord;

  const { records, totalCount, loading, error, refetch } = useFindManyRecords({
    objectNameSingular,
    skip: !isDefined(objectItem),
    limit: 50,
  });

  const boardGroups = useMemo(() => {
    if (!groupField) return [];
    const options = (groupField.options ?? []).filter(
      (option) => option.isActive !== false,
    );
    const byValue = new Map<string, { id: string }[]>();
    const ungrouped: { id: string }[] = [];
    for (const record of records ?? []) {
      const rawValue =
        boardOptimisticMove && boardOptimisticMove.recordId === record.id
          ? boardOptimisticMove.optionValue
          : (record as Record<string, unknown>)[groupField.name];
      const value =
        typeof rawValue === 'string' && rawValue ? rawValue : null;
      if (value && options.some((option) => option.value === value)) {
        const list = byValue.get(value) ?? [];
        list.push(record);
        byValue.set(value, list);
      } else {
        ungrouped.push(record);
      }
    }
    const groups = options.map((option) => ({
      key: option.value,
      title: option.label,
      colorName: String((option as { color?: string }).color ?? ''),
      records: byValue.get(option.value) ?? [],
    }));
    // La columna «Sin <campo>» existe solo si el campo admite valor
    // vacío. Si no lo admite (p. ej. stage en Opportunities), la
    // columna no aparece y Alt+flecha la salta. Sin tocar el esquema.
    if (groupField.isNullable === true) {
      groups.push({
        key: UNGROUPED_BOARD_KEY,
        title: ungroupedTitle,
        colorName: '',
        records: ungrouped,
      });
    }
        return groups;
  }, [groupField, records, ungroupedTitle, boardOptimisticMove]);

  // Calendario (7b-4): rejilla del mes visible. Las semanas empiezan
  // en lunes; los días de otro mes van desactivados.
  const calendarDays = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstOfMonth = new Date(year, month, 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const start = new Date(year, month, 1 - mondayOffset);
    const days: { date: Date; key: string; isOtherMonth: boolean }[] = [];
    for (let index = 0; index < 42; index += 1) {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      days.push({ date, key, isOtherMonth: date.getMonth() !== month });
    }
    return days;
  }, [calendarMonth]);
  const calendarRecordsByDay = useMemo(() => {
    const byDay = new Map<string, NonNullable<typeof records>>();
    if (!calendarField || !records) return byDay;
    for (const record of records) {
      const rawValue = (record as Record<string, unknown>)[calendarField.name];
      const dateOnly = parseDateOnly(typeof rawValue === 'string' ? rawValue : null);
      if (!dateOnly) continue;
      const list = byDay.get(dateOnly) ?? [];
      list.push(record);
      byDay.set(dateOnly, list);
    }
    return byDay;
  }, [calendarField, records]);
  const calendarMonthHasRecords = useMemo(() => {
    for (const day of calendarDays) {
      if (!day.isOtherMonth && (calendarRecordsByDay.get(day.key)?.length ?? 0) > 0) {
        return true;
      }
    }
    return false;
  }, [calendarDays, calendarRecordsByDay]);
  const calendarMonthTitle = useMemo(
    () =>
      new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric',
      }),
    [calendarMonth],
  );
  const calendarWeekdayNames = useMemo(() => {
    const base = new Date(2024, 0, 1);
    return Array.from({ length: 7 }, (_, index) =>
      new Date(base.getFullYear(), base.getMonth(), base.getDate() + index).toLocaleDateString(
        'en-GB',
        { weekday: 'short' },
      ),
    );
  }, []);
  const calendarTodayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);
  const goToPreviousMonth = () => {
    setCalendarMonth((current) => {
      const date = new Date(current.year, current.month - 1, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };
  const goToNextMonth = () => {
    setCalendarMonth((current) => {
      const date = new Date(current.year, current.month + 1, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };
  const goToToday = () => {
    const now = new Date();
    setCalendarMonth({ year: now.getFullYear(), month: now.getMonth() });
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    setCalendarWeekStart(d);
  };
  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const d = new Date(calendarWeekStart);
        d.setDate(calendarWeekStart.getDate() + index);
        return d;
      }),
    [calendarWeekStart],
  );
  const weekTitle = useMemo(() => {
    const first = weekDays[0];
    const last = weekDays[6];
    return `${first.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }, [weekDays]);
  const goToPreviousWeek = () => {
    setCalendarWeekStart((current) => {
      const d = new Date(current);
      d.setDate(current.getDate() - 7);
      return d;
    });
  };
  const goToNextWeek = () => {
    setCalendarWeekStart((current) => {
      const d = new Date(current);
      d.setDate(current.getDate() + 7);
      return d;
    });
  };
  const recordsForDay = (date: Date) => {
    if (!calendarField) return [];
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return calendarRecordsByDay.get(key) ?? [];
  };
  const upcomingCalendarRecords = useMemo(() => {
    if (!calendarField || !records) return [];
    const todayKey = calendarTodayKey;
    return records
      .filter((record) => {
        const raw = (record as Record<string, unknown>)[calendarField.name];
        const dateOnly = parseDateOnly(typeof raw === 'string' ? raw : null);
        return !!dateOnly && dateOnly >= todayKey;
      })
      .sort((a, b) => {
        const ra = String((a as Record<string, unknown>)[calendarField.name] ?? '');
        const rb = String((b as Record<string, unknown>)[calendarField.name] ?? '');
        return ra.localeCompare(rb);
      })
      .slice(0, 5);
  }, [calendarField, records, calendarTodayKey]);
  const moveRecordToGroup = async (
    recordId: string,
    nextOptionValue: string | null,
  ) => {
    if (!groupField || boardMoveInFlightRef.current) return;
    const record = (records ?? []).find((item) => item.id === recordId);
    if (!record) return;
    const rawValue = (record as Record<string, unknown>)[groupField.name];
    const currentOptionValue =
      typeof rawValue === 'string' && rawValue ? rawValue : null;
    if (currentOptionValue === nextOptionValue) return;
    boardMoveInFlightRef.current = true;
    setBoardOptimisticMove({ recordId, optionValue: nextOptionValue });
    // La columna «Sin <campo>» no manda un nulo: el servidor lo rechaza
    // cuando la opción no admite vacío (stage en Opportunities). Manda
    // el valor vacío del editor de Twenty: así queda vacío de verdad.
    const updateValue =
      nextOptionValue === null
        ? generateEmptyFieldValue({ fieldMetadataItem: groupField as never })
        : nextOptionValue;
    try {
      await updateOneRef.current({
        objectNameSingular,
        idToUpdate: recordId,
        updateOneRecordInput: {
          [groupField.name]: updateValue,
        } as Record<string, unknown>,
      });
    } catch {
      setBoardOptimisticMove(null);
      showCellError(recordId, groupField.name);
      boardMoveInFlightRef.current = false;
      return;
    }
    setBoardOptimisticMove(null);
    boardMoveInFlightRef.current = false;
    const nextGroup = boardGroups.find((group) => group.key === (nextOptionValue ?? UNGROUPED_BOARD_KEY));
    const nextLabel =
      nextOptionValue === null
        ? ungroupedTitle
        : (nextGroup?.title ?? nextOptionValue);
    setBoardMoveAnnouncement(i18n._(DATABASE_MOVED_TO, { option: nextLabel }));
    void refetch();
  };

  const moveRecordByKeyboard = (recordId: string, direction: -1 | 1) => {
    if (!groupField || boardGroups.length === 0) return;
    const currentIndex = boardGroups.findIndex((group) =>
      group.records.some((record) => record.id === recordId),
    );
    if (currentIndex < 0) return;
    const nextGroup = boardGroups[currentIndex + direction];
    if (!nextGroup) return;
    void moveRecordToGroup(
      recordId,
      nextGroup.key === UNGROUPED_BOARD_KEY ? null : nextGroup.key,
    );
  };
  const cardTitleOf = (record: { id: string }) => {
    const firstField = fields[0];
    if (!firstField) return '';
    const rawValue = (record as Record<string, unknown>)[firstField.name];
    return toFieldValue(rawValue);
  };
  const cardSecondLineOf = (record: { id: string }) => {
    if (!emailDomainField) return '';
    const rawValue = (record as Record<string, unknown>)[emailDomainField.name];
    if (emailDomainField.type === FieldMetadataType.LINKS && typeof rawValue === 'object' && rawValue !== null) {
      const linkRecord = rawValue as Record<string, unknown>;
      const url = typeof linkRecord.primaryLinkUrl === 'string' ? linkRecord.primaryLinkUrl : '';
      if (!url) return '';
      try {
        return new URL(url.includes('://') ? url : `https://${url}`).hostname.replace(/^www\./, '');
      } catch {
        return url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      }
    }
    return toFieldValue(rawValue);
  };
  const cardDateLineOf = (record: { id: string }) => {
    // Fecha más cercana: la candidata DATE/DATE_TIME cuyo valor esté
    // más próximo a hoy; si ninguna tiene valor, no se muestra nada.
    let best: { distance: number; text: string } | null = null;
    const today = Date.now();
    for (const field of nearestDateField) {
      const rawValue =
        (record as Record<string, unknown>)[field.name];
      const dateOnly = parseDateOnly(
        typeof rawValue === 'string' ? rawValue : null,
      );
      if (!dateOnly) continue;
      const [year, month, day] = dateOnly.split('-').map(Number);
      if (!year || !month || !day) continue;
      const date = new Date(year, month - 1, day);
      const distance = Math.abs(date.getTime() - today);
      if (!best || distance < best.distance) {
        best = {
          distance,
          text: date.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        };
      }
    }
    return best?.text ?? '';
  };
  const openRecord = (recordId: string) => {
    if (resolvedOpenRecordIn === OpenRecordIn.SIDE_PANEL) {
      openRecordInSidePanel({ recordId, objectNameSingular, resetNavigationStack: true });
      return;
    }
    openRecordShowPage({ objectNameSingular, recordId, openRecordIn: resolvedOpenRecordIn });
  };
  const markActiveViewFromConfig = (patch: {
    viewType?: DatabaseViewType;
    groupFieldMetadataId?: string | null;
    calendarFieldMetadataId?: string | null;
  }) => {
    const nextConfig: {
      viewType: DatabaseViewType;
      groupFieldMetadataId: string | null;
      calendarFieldMetadataId: string | null;
    } = {
      viewType: patch.viewType ?? effectiveViewType,
      groupFieldMetadataId:
        patch.groupFieldMetadataId !== undefined
          ? patch.groupFieldMetadataId
          : effectiveGroupFieldMetadataId,
      calendarFieldMetadataId:
        patch.calendarFieldMetadataId !== undefined
          ? patch.calendarFieldMetadataId
          : effectiveCalendarFieldMetadataId,
    };
    updateAttributes({
      ...nextConfig,
      activeViewId: linkView ? linkView.id : (storedActiveViewId ?? DEFAULT_VIEW_ID),
    });
  };

  const setViewType = (nextViewType: 'table' | 'board' | 'calendar' | 'gallery') => {
    if (nextViewType === effectiveViewType) return;
    markActiveViewFromConfig({ viewType: nextViewType });
  };
  const setGroupField = (fieldMetadataId: string) => {
    markActiveViewFromConfig({ groupFieldMetadataId: fieldMetadataId });
  };
  const setCalendarField = (fieldMetadataId: string) => {
    markActiveViewFromConfig({ calendarFieldMetadataId: fieldMetadataId });
  };
  const backToTable = () => markActiveViewFromConfig({ viewType: 'table' });

  const applyViewConfig = (config: {
    viewType: DatabaseViewType;
    groupFieldMetadataId: string | null;
    calendarFieldMetadataId: string | null;
  }) => {
    updateAttributes({
      viewType: config.viewType,
      groupFieldMetadataId: config.groupFieldMetadataId,
      calendarFieldMetadataId: config.calendarFieldMetadataId,
      ...(linkView
        ? { activeViewId: linkView.id }
        : { activeViewId: storedActiveViewId ?? DEFAULT_VIEW_ID }),
    });
  };

  const persistSavedViews = (
    nextViews: StoredDatabaseView[],
    nextActiveViewId: string,
  ) => {
    updateAttributes({
      savedViews: JSON.stringify(nextViews),
      activeViewId: nextActiveViewId,
    });
  };

  // Vista por defecto del bloque: se materializa una sola vez en los
  // datos del bloque, con la configuración con la que se abrió.
  useEffect(() => {
    if (storedSavedViews !== null) return;
    persistSavedViews(
      [
        {
          id: DEFAULT_VIEW_ID,
          name: t(DATABASE_DEFAULT_VIEW_NAME),
          viewType: viewType as DatabaseViewType,
          groupFieldMetadataId: storedGroupFieldMetadataId,
          calendarFieldMetadataId: storedCalendarFieldMetadataId,
        },
      ],
      DEFAULT_VIEW_ID,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedSavedViews]);

  const focusFirstIn = (container: HTMLElement | null) => {
    if (!container) return;
    const focusable = container.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    (focusable ?? container).focus();
  };

  const trapTab = (event: KeyboardEvent, container: HTMLElement | null) => {
    if (event.key !== 'Tab' || !container) return;
    const items = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (items.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const openViewsMenu = () => {
    setIsPickerOpen(false);
    setIsRemoveMenuOpen(false);
    setOpenViewRowMenuId(null);
    setViewFormMode(null);
    setViewFormTargetId(null);
    setViewNameDraft('');
    setViewNameError(null);
    setViewToDelete(null);
    setIsViewsMenuOpen((current) => !current);
  };

  const closeViewsMenu = () => {
    setIsViewsMenuOpen(false);
    setOpenViewRowMenuId(null);
    setViewFormMode(null);
    setViewFormTargetId(null);
    setViewNameDraft('');
    setViewNameError(null);
    setViewToDelete(null);
  };

  const selectSavedView = (view: StoredDatabaseView) => {
    closeViewsMenu();
    applyViewConfig(view);
    updateAttributes({ activeViewId: view.id });
  };

  useEffect(() => {
    if (viewFormMode) {
      viewNameInputRef.current?.focus();
    } else if (viewToDelete) {
      focusFirstIn(viewsWrapRef.current);
    }
  }, [viewFormMode, viewToDelete]);

  const startSaveCurrentView = () => {
    setOpenViewRowMenuId(null);
    setViewToDelete(null);
    setViewFormMode('save');
    setViewFormTargetId(null);
    setViewNameDraft('');
    setViewNameError(null);
  };

  const startRenameView = (view: StoredDatabaseView) => {
    setOpenViewRowMenuId(null);
    setViewToDelete(null);
    setViewFormMode('rename');
    setViewFormTargetId(view.id);
    setViewNameDraft(view.name);
    setViewNameError(null);
  };

  const submitViewForm = (event?: React.FormEvent) => {
    event?.preventDefault();
    const name = viewNameDraft.trim();
    if (!name) {
      setViewNameError(t(DATABASE_VIEW_NAME_REQUIRED));
      return;
    }
    const duplicate = savedViews.some(
      (view) =>
        view.name.toLowerCase() === name.toLowerCase() &&
        (viewFormMode === 'save' || view.id !== viewFormTargetId),
    );
    if (duplicate) {
      setViewNameError(t(DATABASE_NAME_ALREADY_USED));
      return;
    }
    if (viewFormMode === 'save') {
      const newView: StoredDatabaseView = {
        id: `view-${Date.now()}`,
        name,
        viewType: effectiveViewType,
        groupFieldMetadataId: effectiveGroupFieldMetadataId,
        calendarFieldMetadataId: effectiveCalendarFieldMetadataId,
      };
      persistSavedViews([...savedViews, newView], newView.id);
    } else if (viewFormMode === 'rename' && viewFormTargetId) {
      const nextViews = savedViews.map((view) =>
        view.id === viewFormTargetId ? { ...view, name } : view,
      );
      persistSavedViews(nextViews, storedActiveViewId ?? DEFAULT_VIEW_ID);
    }
    closeViewsMenu();
  };

  const copyViewLink = async (view: StoredDatabaseView) => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.pathname = url.pathname.replace(/\/+$/, '') + '/';
    url.searchParams.set('v', view.id);
    const link = url.toString();
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Sin portapapeles: el aviso sale igual y el enlace queda en la barra.
    }
    closeViewsMenu();
    setIsLinkCopied(true);
    if (linkCopiedTimerRef.current)
      window.clearTimeout(linkCopiedTimerRef.current);
    linkCopiedTimerRef.current = window.setTimeout(
      () => setIsLinkCopied(false),
      3000,
    );
  };

  const confirmDeleteView = () => {
    if (!viewToDelete || savedViews.length <= 1) return;
    const nextViews = savedViews.filter(
      (view) => view.id !== viewToDelete.id,
    );
    const deletingActive = storedActiveViewId === viewToDelete.id;
    const fallbackId = deletingActive
      ? (nextViews[0]?.id ?? DEFAULT_VIEW_ID)
      : (storedActiveViewId ?? DEFAULT_VIEW_ID);
    persistSavedViews(nextViews, fallbackId);
    if (deletingActive && nextViews[0]) {
      applyViewConfig(nextViews[0]);
    }
    closeViewsMenu();
  };

  useEffect(() => {
    const wasOpen = prevViewsMenuOpenRef.current;
    prevViewsMenuOpenRef.current = isViewsMenuOpen;
    if (!isViewsMenuOpen) {
      if (wasOpen) viewsButtonRef.current?.focus();
      return;
    }
    if (!previouslyFocusedRef.current) {
      previouslyFocusedRef.current = document.activeElement;
    }
    // El primer enfocable del wrap es el propio botón de vistas: hace
    // falta entrar en el menú (role="menu"), no quedarse en el botón.
    const menuEl = viewsWrapRef.current?.querySelector<HTMLElement>('[role="menu"]');
    focusFirstIn(menuEl ?? viewsWrapRef.current);
    const onPointerDown = (event: PointerEvent) => {
      if (
        viewsWrapRef.current &&
        !viewsWrapRef.current.contains(event.target as Node)
      ) {
        closeViewsMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeViewsMenu();
      trapTab(event, viewsWrapRef.current);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isViewsMenuOpen]);

  useEffect(() => {
    if (openViewRowMenuId) {
      const btn = rowMenuButtonRefs.current.get(openViewRowMenuId);
      const wrap = btn?.closest('div');
      const menu = wrap?.parentElement?.querySelector('[role="menu"]');
      if (menu instanceof HTMLElement) focusFirstIn(menu);
    }
  }, [openViewRowMenuId]);

  const shownCount = records?.length ?? 0;
  const recordCount =
    typeof totalCount === 'number' ? totalCount : shownCount;
  const countText =
    recordCount === 1
      ? t(DATABASE_RECORD_SINGULAR)
      : i18n._(DATABASE_RECORD_PLURAL, { recordCount });

  const removeDialogId = useMemo(
    () =>
      `database-remove-${objectMetadataId ?? 'pending'}-${getPos ? getPos() : 'x'}`,
    [objectMetadataId, getPos],
  );

  const closePicker = () => {
    setIsPickerOpen(false);
    setPickerQuery('');
  };

  const togglePicker = () => {
    setIsRemoveMenuOpen(false);
    setPickerQuery('');
    setIsPickerOpen((current) => !current);
  };

  const chooseObject = (id: string) => {
    closePicker();
    if (id === objectMetadataId) return;
    setPendingObjectId(id);
    setIsPickerOpen(false);
  };

  useEffect(() => {
    if (!pendingObjectId) return;
    const target = objectMetadataItems.find(
      (item) => item.id === pendingObjectId,
    );
    if (!target) return;
    updateAttributes({ objectMetadataId: pendingObjectId });
    setPendingObjectId(null);
  }, [pendingObjectId, objectMetadataItems, updateAttributes]);

  useEffect(() => {
    const wasOpen = prevPickerOpenRef.current;
    prevPickerOpenRef.current = isPickerOpen;
    if (!isPickerOpen) {
      if (wasOpen) pickerButtonRef.current?.focus();
      return;
    }
    pickerSearchRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        closePicker();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePicker();
      trapTab(event, pickerRef.current);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isPickerOpen]);

  useEffect(() => {
    const wasOpen = prevRemoveMenuOpenRef.current;
    prevRemoveMenuOpenRef.current = isRemoveMenuOpen;
    if (!isRemoveMenuOpen) {
      if (wasOpen) removeButtonRef.current?.focus();
      return;
    }
    focusFirstIn(removeWrapRef.current);
    const onPointerDown = (event: PointerEvent) => {
      if (
        removeWrapRef.current &&
        !removeWrapRef.current.contains(event.target as Node)
      ) {
        setIsRemoveMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsRemoveMenuOpen(false);
      trapTab(event, removeWrapRef.current);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isRemoveMenuOpen]);

  const openRemove = () => {
    setIsRemoveMenuOpen(false);
    setIsPickerOpen(false);
    setIsRemoveDialogOpen(true);
    openRemoveDialog(removeDialogId);
  };

  const closeRemoveDialogHandler = () => {
    setIsRemoveDialogOpen(false);
    closeRemoveDialog(removeDialogId);
  };

  const confirmRemove = () => {
    setIsRemoveDialogOpen(false);
    closeRemoveDialog(removeDialogId);
    deleteNode();
  };

  const filteredObjects = useMemo(() => {
    const normalized = pickerQuery.trim().toLowerCase();
    const searchable = objectMetadataItems.filter(
      (item) => item.isSearchable !== false,
    );
    if (!normalized) return searchable;
    return searchable.filter((item) =>
      item.labelPlural.toLowerCase().includes(normalized),
    );
  }, [objectMetadataItems, pickerQuery]);

  const stopHeadEvent = (event: React.SyntheticEvent) => {
    event.stopPropagation();
  };

  const isSwitching = !!pendingObjectId;
  const isSaving = !!savingCell || ghostCreating;

  const ghostKey = '__ghost__';

  const findField = (fieldName: string) =>
    fields.find((field) => field.name === fieldName) ?? null;

  const isFieldEditable = (field: (typeof fields)[number] | null) => {
    if (!field) return false;
    if (NON_EDITABLE_TYPES.has(field.type)) return false;
    if (
      EDITABLE_TEXT_TYPES.has(field.type) ||
      field.type === FieldMetadataType.SELECT ||
      field.type === FieldMetadataType.DATE ||
      field.type === FieldMetadataType.DATE_TIME
    ) {
      return true;
    }
    return false;
  };

  const showCellError = (rowId: string, fieldName: string) => {
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    setCellError({ rowId, fieldName, until: Date.now() + 4000 });
    errorTimerRef.current = window.setTimeout(() => setCellError(null), 4000);
  };

  const positionDateFloat = (cellElement: HTMLElement | null) => {
    if (!cellElement) {
      setDateFloat(null);
      return;
    }
    const rect = cellElement.getBoundingClientRect();
    const width = 330;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const belowTop = rect.bottom + 6;
    const top =
      belowTop + 340 <= window.innerHeight ? belowTop : Math.max(8, rect.top - 346);
    setDateFloat({ top, left });
  };

  const startEdit = (
    rowId: string,
    fieldName: string,
    fieldType: string,
    initialValue: unknown,
    cellElement?: HTMLElement | null,
  ) => {
    const field = findField(fieldName);
    if (!isFieldEditable(field)) return;
    let draft: unknown;
    if (fieldType === FieldMetadataType.DATE) {
      const plain = parseDateOnly(
        typeof initialValue === 'string' ? initialValue : null,
      );
      draft = plain;
    } else if (fieldType === FieldMetadataType.DATE_TIME) {
      draft = toDateTimeLocal(initialValue);
    } else if (fieldType === FieldMetadataType.SELECT) {
      draft = typeof initialValue === 'string' ? initialValue : null;
      if (draft === null || draft === '') {
        draft = field?.options[0]?.value ?? null;
      }
    } else if (fieldType === FieldMetadataType.NUMBER) {
      draft = formatNumberInput(initialValue);
    } else {
      draft = toEditText(initialValue);
    }
    setEditingText(typeof draft === 'string' ? draft : '');
    setEditingDraft(draft);
    setEditingCell({ rowId, fieldName });
    editingRef.current = {
      cell: { rowId, fieldName },
      draft,
      fieldType,
      fieldName,
    };
    if (
      fieldType === FieldMetadataType.DATE ||
      fieldType === FieldMetadataType.DATE_TIME
    ) {
      positionDateFloat(cellElement ?? null);
    } else {
      setDateFloat(null);
    }
    requestAnimationFrame(() => {
      cellInputRef.current?.focus();
      try {
        cellInputRef.current?.select?.();
      } catch {
        // ignore
      }
    });
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditingDraft(null);
    setEditingText('');
    setDateFloat(null);
    editingRef.current = {
      cell: null,
      draft: null,
      fieldType: '',
      fieldName: '',
    };
  };

  const openCell = (
    rowId: string,
    fieldName: string,
    cellElement?: HTMLTableCellElement | null,
  ) => {
    const field = findField(fieldName);
    if (!field || !isFieldEditable(field)) return;
    const record = records.find((item) => item.id === rowId);
    const raw =
      record !== undefined
        ? (record as Record<string, unknown>)[fieldName]
        : null;
    startEdit(rowId, fieldName, field.type, raw, cellElement ?? undefined);
  };

  const persistEdit = async (
    rowId: string,
    fieldName: string,
    fieldType: string,
    draft: unknown,
    options?: { moveRight?: boolean; moveDown?: boolean },
  ) => {
    const record = records.find((item) => item.id === rowId);
    const previousRaw =
      record !== undefined
        ? (record as Record<string, unknown>)[fieldName]
        : undefined;
    let input: unknown;
    if (fieldType === FieldMetadataType.DATE || fieldType === FieldMetadataType.DATE_TIME) {
      input = typeof draft === 'string' ? draft : null;
    } else if (fieldType === FieldMetadataType.SELECT) {
      input = typeof draft === 'string' ? draft : null;
    } else if (fieldType === FieldMetadataType.NUMBER) {
      const text = typeof draft === 'string' ? draft : '';
      const built = buildFieldInputFromText(
        { type: fieldType, name: fieldName },
        text,
      );
      if (!built.ok) {
        showCellError(rowId, fieldName);
        return;
      }
      input = built.input;
    } else {
      const text = typeof draft === 'string' ? draft : '';
      const built = buildFieldInputFromText(
        { type: fieldType, name: fieldName },
        text,
      );
      if (!built.ok) {
        showCellError(rowId, fieldName);
        return;
      }
      input = built.input;
    }
    const isUnchanged =
      fieldType === FieldMetadataType.SELECT
        ? String(previousRaw ?? '') === String(input ?? '')
        : fieldType === FieldMetadataType.NUMBER
          ? formatNumberInput(previousRaw) === (typeof draft === 'string' ? draft.trim().replace(',', '.') : '')
          : toEditText(previousRaw) === (typeof draft === 'string' ? draft.trim() : '');
    if (isUnchanged) {
      cancelEditing();
      if (options?.moveRight) {
        moveRightFrom(rowId, fieldName);
      } else if (options?.moveDown) {
        moveDownFrom(rowId, fieldName);
      }
      return;
    }
    setOptimisticCell({ rowId, fieldName, value: input });
    setSavingCell({ rowId, fieldName });
    cancelEditing();
    try {
      await updateOneRef.current({
        objectNameSingular,
        idToUpdate: rowId,
        updateOneRecordInput: {
          [fieldName]: input,
        } as Record<string, unknown>,
      });
      setOptimisticCell(null);
      setSavingCell(null);
      void refetch();
    } catch {
      setOptimisticCell(null);
      setSavingCell(null);
      showCellError(rowId, fieldName);
      return;
    }
    if (options?.moveRight) {
      moveRightFrom(rowId, fieldName);
    } else if (options?.moveDown) {
      moveDownFrom(rowId, fieldName);
    }
  };

  const moveRightFrom = (rowId: string, fieldName: string) => {
    const index = fields.findIndex((field) => field.name === fieldName);
    if (index < 0) return;
    for (let next = index + 1; next < fields.length; next += 1) {
      const nextField = fields[next];
      if (!isFieldEditable(nextField)) continue;
      const record = records.find((item) => item.id === rowId);
      const raw =
        record !== undefined
          ? (record as Record<string, unknown>)[nextField.name]
          : null;
      startEdit(rowId, nextField.name, nextField.type, raw);
      return;
    }
  };

  const moveDownFrom = (rowId: string, fieldName: string) => {
    const rowIndex = records.findIndex((item) => item.id === rowId);
    if (rowIndex < 0) return;
    if (rowIndex + 1 < records.length) {
      const nextRecord = records[rowIndex + 1];
      const field = findField(fieldName);
      if (!field || !isFieldEditable(field)) return;
      const raw = (nextRecord as Record<string, unknown>)[fieldName];
      startEdit(nextRecord.id, fieldName, field.type, raw);
    }
  };

  const commitEditing = (options?: {
    moveRight?: boolean;
    moveDown?: boolean;
  }) => {
    const current = editingRef.current;
    if (!current.cell) return;
    void persistEdit(
      current.cell.rowId,
      current.cell.fieldName,
      current.fieldType,
      current.draft,
      options,
    );
  };

  const startGhost = () => {
    if (!fields[0]) return;
    setGhostEdit(true);
    setGhostText('');
    ghostRef.current = { active: true, text: '', creating: false, createdId: null };
    requestAnimationFrame(() => {
      focusGhostInputAtEnd(ghostInputRef.current);
    });
  };

  const cancelGhost = () => {
    setGhostEdit(false);
    setGhostText('');
    setGhostCreating(false);
    ghostRef.current = { active: false, text: '', creating: false, createdId: null };
  };

  const createGhostRecord = async (text: string) => {
    const firstField = fields[0];
    if (!firstField) return;
    const built = buildFieldInputFromText(firstField, text);
    if (!built.ok) return;
    const buildBase = () => {
      const base: Record<string, unknown> = {
        [firstField.name]: built.input,
      };
      // Solo campos simples: relaciones y de sistema se omiten y el
      // backend/stándard pone sus valores por defecto.
      objectItem?.fields.forEach((field) => {
        if (field.name in base) return;
        const normalized = field.name.toLowerCase().replace(/[^a-z]/g, '');
        if (SYSTEM_FIELD_NAMES.has(normalized)) return;
        if (
          field.type === FieldMetadataType.RELATION ||
          field.type === FieldMetadataType.MORPH_RELATION
        )
          return;
        try {
          base[field.name] = generateEmptyFieldValue({
            fieldMetadataItem: field,
          });
        } catch {
          // ignore unsupported field types when building the base input
        }
      });
      return base;
    };
    const baseInput = buildBase();
    ghostRef.current = { active: true, text, creating: true, createdId: ghostRef.current.createdId };
    setGhostCreating(true);
    setOptimisticCell(null);
    let createdRecord: { id?: string } | undefined;
    try {
      createdRecord = (await createOneRef.current(baseInput)) as
        | { id?: string }
        | undefined;
    } catch {
      ghostRef.current = { active: true, text: ghostRef.current.text, creating: false, createdId: ghostRef.current.createdId };
      setGhostCreating(false);
      setSavingCell(null);
      showCellError(ghostKey, firstField.name);
      setGhostEdit(true);
      setGhostText(ghostRef.current.text);
      requestAnimationFrame(() => {
        focusGhostInputAtEnd(ghostInputRef.current);
      });
      return;
    }
    ghostRef.current = { ...ghostRef.current, creating: false };
    setGhostCreating(false);
    setSavingCell(null);
    const createdId = createdRecord?.id ?? null;
    const latestText = ghostRef.current.text;
    if (createdId) {
      ghostRef.current = { active: true, text: latestText, creating: false, createdId };
      // La fila fantasma se mantiene abierta sobre el texto ya tecleado:
      // al salir (blur/Enter) se guarda esa fila ya creada, no una nueva.
      setGhostEdit(true);
      setGhostText(ghostRef.current.text);
      // Sin refetch aquí: la recarga sustituye la tabla por el esqueleto
      // y el input fantasma se desmonta perdiendo el foco y lo tecleado.
      // El registro ya está en la caché de createOne; al salir del campo
      // (commitGhost) se hace el refetch.
      requestAnimationFrame(() => {
        focusGhostInputAtEnd(ghostInputRef.current);
      });
      return;
    }
    cancelGhost();
    void refetch();
  };

  const commitGhost = () => {
    const current = ghostRef.current;
    if (!current.active || current.creating) return;
    const text = current.text;
    if (!text.trim()) {
      cancelGhost();
      return;
    }
    if (current.createdId) {
      const firstField = fields[0];
      if (!firstField) return;
      const built = buildFieldInputFromText(firstField, text);
      if (!built.ok) return;
      setSavingCell({ rowId: current.createdId, fieldName: firstField.name });
      updateOneRef
        .current({
          objectNameSingular,
          idToUpdate: current.createdId,
          updateOneRecordInput: {
            [firstField.name]: built.input,
          } as Record<string, unknown>,
        })
        .catch(() => showCellError(current.createdId as string, firstField.name))
        .finally(() => setSavingCell(null));
      cancelGhost();
      void refetch();
      return;
    }
    void createGhostRecord(text);
  };

  const handleTablePointerDown = (event: React.PointerEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest('input, select, [data-database-date-float]')) return;
    const cellElement = target.closest('td') as HTMLTableCellElement | null;
    const current = editingRef.current;
    const ghost = ghostRef.current;
    if (current.cell) {
      const sameCell =
        cellElement?.getAttribute('data-row-id') === current.cell.rowId &&
        cellElement?.getAttribute('data-field-name') ===
          current.cell.fieldName;
      if (!sameCell) {
        event.preventDefault();
        commitEditing();
        return;
      }
    }
    if (ghost.active && !ghost.creating) {
      const isGhostCell =
        !!cellElement?.getAttribute('data-ghost-cell');
      if (!isGhostCell) {
        event.preventDefault();
        commitGhost();
        return;
      }
    }
  };

  return (
    <NodeViewWrapper
      contentEditable={false}
    >
      <StyledShell
        data-testid="database-block"
        data-object-metadata-id={objectMetadataId ?? ''}
      >
        {isLinkCopied && (
          <StyledLinkCopiedToast
            role="status"
            data-testid="database-link-copied"
          >
            {t(DATABASE_LINK_COPIED)}
          </StyledLinkCopiedToast>
        )}
        <StyledHead onMouseDown={stopHeadEvent} onPointerDown={stopHeadEvent}>
          <IconUsers size={theme.icon.size.md} />
          <div ref={pickerRef} style={{ position: 'relative', minWidth: 0 }}>
            <StyledNameButton
              ref={pickerButtonRef}
              type="button"
              data-testid="database-change-object"
              aria-haspopup="listbox"
              aria-expanded={isPickerOpen}
              aria-label={t(DATABASE_CHOOSE_OBJECT)}
              onClick={togglePicker}
            >
              <StyledHeadName>
                {objectItem?.label ?? t(DATABASE_TITLE)}
              </StyledHeadName>
            </StyledNameButton>
            {isPickerOpen && (
              <StyledPicker role="listbox" aria-label={t(DATABASE_CHOOSE_OBJECT)}>
                <StyledPickerSearchRow>
                  <IconSearch size={theme.icon.size.md} />
                  <StyledPickerSearchInput
                    ref={pickerSearchRef}
                    value={pickerQuery}
                    onChange={(event) => setPickerQuery(event.target.value)}
                    placeholder={t(DATABASE_SEARCH_OBJECT)}
                    aria-label={t(DATABASE_SEARCH_OBJECT)}
                    data-testid="database-picker-search"
                  />
                </StyledPickerSearchRow>
                {filteredObjects.map((item) => (
                  <StyledPickerItem
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={item.id === objectMetadataId}
                    data-testid="database-picker-item"
                    data-object-id={item.id}
                    onClick={() => chooseObject(item.id)}
                  >
                    {item.labelPlural}
                  </StyledPickerItem>
                ))}
              </StyledPicker>
            )}
          </div>
          <StyledCount>{countText}</StyledCount>
          <StyledViewsWrap ref={viewsWrapRef}>
            <StyledViewsButton
              ref={viewsButtonRef}
              type="button"
              data-testid="database-views-button"
              aria-haspopup="menu"
              aria-expanded={isViewsMenuOpen}
              aria-label={`${t(DATABASE_VIEWS)}: ${currentViewName}`}
              onClick={openViewsMenu}
            >
              <IconEye size={theme.icon.size.md} />
              <StyledViewsButtonName>{currentViewName}</StyledViewsButtonName>
              <IconChevronDown size={theme.icon.size.sm} />
            </StyledViewsButton>
            {isViewsMenuOpen && (
              <StyledViewsMenu
                role="menu"
                aria-label={t(DATABASE_VIEWS)}
                data-testid="database-views-menu"
              >
                {viewToDelete ? (
                  <StyledViewsConfirm>
                    <StyledViewsConfirmText data-testid="database-delete-view-confirm-text">
                      {i18n._(DATABASE_CONFIRM_DELETE_VIEW, {
                        viewName: viewToDelete.name,
                      })}
                    </StyledViewsConfirmText>
                    {savedViews.length <= 1 && (
                      <StyledViewsError>
                        {t(DATABASE_LAST_VIEW_CANNOT_BE_DELETED)}
                      </StyledViewsError>
                    )}
                    <StyledViewsFormActions>
                      <StyledViewsSecondaryButton
                        type="button"
                        data-testid="database-delete-view-cancel"
                        onClick={() => setViewToDelete(null)}
                      >
                        {t(DATABASE_REMOVE_CONFIRM_CANCEL)}
                      </StyledViewsSecondaryButton>
                      <StyledViewsPrimaryButton
                        type="button"
                        data-testid="database-delete-view-confirm"
                        disabled={savedViews.length <= 1}
                        onClick={confirmDeleteView}
                      >
                        {t(DATABASE_DELETE_VIEW)}
                      </StyledViewsPrimaryButton>
                    </StyledViewsFormActions>
                  </StyledViewsConfirm>
                ) : viewFormMode ? (
                  <StyledViewsForm
                    onSubmit={submitViewForm}
                    data-testid="database-view-form"
                  >
                    <StyledViewsFormLabel htmlFor="database-view-name-input">
                      {t(DATABASE_VIEW_NAME)}
                    </StyledViewsFormLabel>
                    <StyledViewsNameInput
                      id="database-view-name-input"
                      ref={viewNameInputRef}
                      data-testid="database-view-name-input"
                      value={viewNameDraft}
                      aria-invalid={!!viewNameError}
                      onChange={(event) => {
                        setViewNameDraft(event.target.value);
                        if (viewNameError) setViewNameError(null);
                      }}
                    />
                    {viewNameError && (
                      <StyledViewsError
                        role="alert"
                        data-testid="database-view-name-error"
                      >
                        {viewNameError}
                      </StyledViewsError>
                    )}
                    <StyledViewsFormActions>
                      <StyledViewsSecondaryButton
                        type="button"
                        data-testid="database-view-form-cancel"
                        onClick={closeViewsMenu}
                      >
                        {t(DATABASE_REMOVE_CONFIRM_CANCEL)}
                      </StyledViewsSecondaryButton>
                      <StyledViewsPrimaryButton
                        type="submit"
                        data-testid="database-view-form-save"
                      >
                        {viewFormMode === 'save'
                          ? t(DATABASE_SAVE_VIEW)
                          : t(DATABASE_RENAME_VIEW)}
                      </StyledViewsPrimaryButton>
                    </StyledViewsFormActions>
                  </StyledViewsForm>
                ) : (
                  <>
                    <StyledViewsMenuAction
                      type="button"
                      role="menuitem"
                      data-testid="database-save-current-view"
                      onClick={startSaveCurrentView}
                    >
                      {t(DATABASE_SAVE_CURRENT_VIEW)}
                    </StyledViewsMenuAction>
                    <StyledViewsDivider />
                    {savedViews.map((view) => {
                      const isActive = linkView
                        ? view.id === linkView.id
                        : storedActiveViewId === view.id ||
                          (!storedActiveViewId &&
                            view.id === DEFAULT_VIEW_ID);
                      return (
                        <StyledViewsRowWrap key={view.id}>
                          <StyledViewsRow>
                            <StyledViewsRowMain
                              type="button"
                              role="menuitemradio"
                              aria-checked={isActive}
                              data-testid="database-saved-view"
                              data-view-id={view.id}
                              onClick={() => selectSavedView(view)}
                            >
                              <StyledViewsCheck>
                                {isActive && (
                                  <IconCheck size={theme.icon.size.sm} />
                                )}
                              </StyledViewsCheck>
                              <StyledViewsRowName>{view.name}</StyledViewsRowName>
                            </StyledViewsRowMain>
                            <StyledDotsButton
                              ref={(el) => {
                                if (el) rowMenuButtonRefs.current.set(view.id, el);
                                else rowMenuButtonRefs.current.delete(view.id);
                              }}
                              type="button"
                              aria-haspopup="menu"
                              aria-expanded={openViewRowMenuId === view.id}
                              aria-label={`${t(DATABASE_VIEWS)}: ${view.name}`}
                              data-testid="database-view-row-menu"
                              data-view-id={view.id}
                              onClick={() =>
                                setOpenViewRowMenuId((current) =>
                                  current === view.id ? null : view.id,
                                )
                              }
                            >
                              <IconDotsVertical size={theme.icon.size.md} />
                            </StyledDotsButton>
                          </StyledViewsRow>
                          {openViewRowMenuId === view.id && (
                            <StyledViewsRowMenu role="menu">
                              <StyledViewsRowMenuItem
                                type="button"
                                role="menuitem"
                                data-testid="database-rename-view"
                                data-view-id={view.id}
                                onClick={() => startRenameView(view)}
                              >
                                {t(DATABASE_RENAME_VIEW)}
                              </StyledViewsRowMenuItem>
                              <StyledViewsRowMenuItem
                                type="button"
                                role="menuitem"
                                data-testid="database-delete-view"
                                data-view-id={view.id}
                                disabled={savedViews.length <= 1}
                                $disabled={savedViews.length <= 1}
                                title={
                                  savedViews.length <= 1
                                    ? t(DATABASE_LAST_VIEW_CANNOT_BE_DELETED)
                                    : undefined
                                }
                                onClick={() => {
                                  setOpenViewRowMenuId(null);
                                  setViewToDelete(view);
                                }}
                              >
                                {t(DATABASE_DELETE_VIEW)}
                              </StyledViewsRowMenuItem>
                            </StyledViewsRowMenu>
                          )}
                        </StyledViewsRowWrap>
                      );
                    })}
                    <StyledViewsDivider />
                    <StyledViewsMenuAction
                      type="button"
                      role="menuitem"
                      data-testid="database-copy-view-link"
                      data-view-id={
                        (linkView ?? activeSavedView)?.id ?? DEFAULT_VIEW_ID
                      }
                      onClick={() =>
                        copyViewLink(
                          linkView ??
                            activeSavedView ?? {
                              id: DEFAULT_VIEW_ID,
                              name: currentViewName,
                              viewType: effectiveViewType,
                              groupFieldMetadataId:
                                effectiveGroupFieldMetadataId,
                              calendarFieldMetadataId:
                                effectiveCalendarFieldMetadataId,
                            },
                        )
                      }
                    >
                      {t(DATABASE_COPY_VIEW_LINK)}
                    </StyledViewsMenuAction>
                  </>
                )}
              </StyledViewsMenu>
            )}
          </StyledViewsWrap>
          <StyledViewSwitch data-testid="database-view-switch">
            <StyledViewButton
              type="button"
              data-testid="database-view-table"
              aria-pressed={effectiveViewType === 'table'}
              $active={effectiveViewType === 'table'}
              onClick={() => setViewType('table')}
            >
              {t(DATABASE_VIEW_TABLE)}
            </StyledViewButton>
            <StyledViewButton
              type="button"
              data-testid="database-view-board"
              aria-pressed={isBoardView}
              $active={isBoardView}
              onClick={() => setViewType('board')}
            >
              {t(DATABASE_VIEW_BOARD)}
            </StyledViewButton>
            <StyledViewButton
              type="button"
              data-testid="database-view-calendar"
              aria-pressed={isCalendarView}
              $active={isCalendarView}
              onClick={() => setViewType('calendar')}
            >
              {t(DATABASE_VIEW_CALENDAR)}
            </StyledViewButton>
            <StyledViewButton
              type="button"
              data-testid="database-view-gallery"
              aria-pressed={isGalleryView}
              $active={isGalleryView}
              onClick={() => setViewType('gallery')}
            >
              {t(DATABASE_VIEW_GALLERY)}
            </StyledViewButton>
          </StyledViewSwitch>
                    {isCalendarView && dateFields.length > 1 && (
            <>
              <StyledGroupLabel>{t(DATABASE_GROUP_BY)}</StyledGroupLabel>
              <StyledGroupSelect
                data-testid="database-calendar-field-select"
                aria-label={t(DATABASE_GROUP_BY)}
                value={calendarField?.id ?? ''}
                onChange={(event) => setCalendarField(event.target.value)}
              >
                {dateFields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label}
                  </option>
                ))}
              </StyledGroupSelect>
            </>
          )}
          {isBoardView && selectGroupFields.length > 1 && (
            <>
              <StyledGroupLabel>{t(DATABASE_GROUP_BY)}</StyledGroupLabel>
              <StyledGroupSelect
                data-testid="database-group-select"
                aria-label={t(DATABASE_GROUP_BY)}
                value={groupField?.id ?? ''}
                onChange={(event) => setGroupField(event.target.value)}
              >
                {selectGroupFields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label}
                  </option>
                ))}
              </StyledGroupSelect>
            </>
          )}
          {isSaving && (
            <StyledSaving data-testid="database-saving">
              {t(DATABASE_SAVING)}
            </StyledSaving>
          )}
          <StyledHeadSpacer />
          <StyledNewButton
            type="button"
            data-testid="database-new-row-button"
            onClick={() => {
              if (!firstField) return;
              startEdit(ghostKey, firstField.name, firstField.type, null);
            }}
          >
            New
            <IconChevronDown size={theme.icon.size.sm} />
          </StyledNewButton>
          <StyledHeadActions ref={removeWrapRef}>
            <StyledDotsButton
              ref={removeButtonRef}
              type="button"
              data-testid="database-remove-menu"
              aria-haspopup="menu"
              aria-expanded={isRemoveMenuOpen}
              aria-label={t(DATABASE_REMOVE)}
              onClick={() => {
                setIsPickerOpen(false);
                setIsRemoveMenuOpen((current) => !current);
              }}
            >
              <IconDotsVertical size={theme.icon.size.md} />
            </StyledDotsButton>
            {isRemoveMenuOpen && (
              <StyledRemoveMenu role="menu" aria-label={t(DATABASE_REMOVE)}>
                <StyledRemoveItem
                  type="button"
                  role="menuitem"
                  data-testid="database-remove-action"
                  onClick={openRemove}
                >
                  {t(DATABASE_REMOVE)}
                </StyledRemoveItem>
              </StyledRemoveMenu>
            )}
          </StyledHeadActions>
        </StyledHead>

        {isSwitching || loading ? (
          isGalleryView ? (
            <StyledGallery data-testid="database-gallery-loading" aria-label={t(DATABASE_LOADING)}>
              <StyledGalleryGrid>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
                  <StyledGalleryCard key={index} as="div" aria-hidden="true">
                    <StyledGallerySkeletonBand />
                    <StyledGalleryCardBody>
                      <StyledGallerySkeletonLine />
                      <StyledGallerySkeletonLine style={{ width: '45%' }} />
                    </StyledGalleryCardBody>
                  </StyledGalleryCard>
                ))}
              </StyledGalleryGrid>
            </StyledGallery>
          ) : isCalendarView ? (
            <StyledCalendar data-testid="database-calendar-loading" aria-label={t(DATABASE_LOADING)}>
              {[0, 1, 2].map((index) => (
                <StyledSkeletonRow key={index}>
                  <StyledSkeletonBar />
                </StyledSkeletonRow>
              ))}
            </StyledCalendar>
          ) : isBoardView ? (
            <StyledBoardScroll data-testid="database-board-loading" aria-label={t(DATABASE_LOADING)}>
              {[0, 1, 2].map((columnIndex) => (
                <StyledBoardColumn key={columnIndex} aria-hidden="true">
                  <StyledBoardColumnHead>
                    <StyledSkeletonBar style={{ height: 12, width: 90, maxWidth: 90 }} />
                  </StyledBoardColumnHead>
                  <StyledBoardCards>
                    {[0, 1].map((cardIndex) => (
                      <StyledBoardCard key={cardIndex} as="div">
                        <StyledSkeletonBar style={{ height: 13, width: '70%', maxWidth: '70%' }} />
                        <StyledSkeletonBar style={{ height: 11, width: '45%', maxWidth: '45%' }} />
                      </StyledBoardCard>
                    ))}
                  </StyledBoardCards>
                </StyledBoardColumn>
              ))}
            </StyledBoardScroll>
          ) : (
            <div data-testid="database-loading" aria-label={t(DATABASE_LOADING)}>
              {[0, 1, 2].map((index) => (
                <StyledSkeletonRow key={index}>
                  <StyledSkeletonBar />
                </StyledSkeletonRow>
              ))}
            </div>
          )
        ) : error ? (
          <StyledStateBox>
            <StyledErrorText>{t(DATABASE_ERROR)}</StyledErrorText>
            <StyledRetryButton
              type="button"
              data-testid="database-retry"
              onClick={() => void refetch()}
            >
              {t(DATABASE_RETRY)}
            </StyledRetryButton>
          </StyledStateBox>
        ) :           recordCount === 0 && !ghostEdit && !isCalendarView && !isGalleryView ? (
          isBoardView ? (
            <StyledStateBox data-testid="database-board-empty">
              <StyledStateText>{t(DATABASE_EMPTY_BOARD)}</StyledStateText>
            </StyledStateBox>
          ) : (
            <StyledStateBox>
              <StyledStateText>{t(DATABASE_EMPTY)}</StyledStateText>
              {fields[0] && isFieldEditable(fields[0]) && (
                <StyledRetryButton
                  type="button"
                  data-testid="database-ghost-start"
                  onClick={() => startGhost()}
                >
                  {t(DATABASE_NEW_ROW_PLACEHOLDER)}
                </StyledRetryButton>
              )}
            </StyledStateBox>
          )
        ) : isBoardView && !groupField ? (
          <StyledStateBox data-testid="database-board-no-group">
            <StyledStateText>{t(DATABASE_NO_GROUP_FIELD)}</StyledStateText>
            <StyledRetryButton
              type="button"
              data-testid="database-board-back-to-table"
              onClick={backToTable}
            >
              {t(DATABASE_BACK_TO_TABLE)}
            </StyledRetryButton>
          </StyledStateBox>
        ) : isGalleryView ? (
          recordCount === 0 ? (
            <StyledGalleryEmpty data-testid="database-gallery-empty">
              <StyledStateText>{t(DATABASE_EMPTY_GALLERY)}</StyledStateText>
            </StyledGalleryEmpty>
          ) : (
            <StyledGallery data-testid="database-gallery">
              <StyledGalleryGrid>
                {(records ?? []).slice(0, galleryVisibleCount).map((record) => {
                  const recordData = record as Record<string, unknown>;
                  const title = getGalleryCardTitle(recordData, fields);
                  const bandColorName = getGalleryCardBandColorName(recordData, gallerySelectField);
                  const secondLine = getGalleryCardSecondLine(recordData, galleryEmailDomainField);
                  const dateLine = getNearestDateLine(recordData, galleryDateFields);
                  return (
                    <StyledGalleryCard
                      key={record.id}
                      type="button"
                      data-testid="database-gallery-card"
                      data-record-id={record.id}
                      onClick={() => openRecord(record.id)}
                    >
                      <StyledGalleryBand $backgroundColor={bandColorName ?? undefined}>
                        {bandColorName ? null : (
                          <StyledGalleryAvatar>{initialsOfName(title) || '?'}</StyledGalleryAvatar>
                        )}
                      </StyledGalleryBand>
                      <StyledGalleryCardBody>
                        <StyledGalleryCardTitle>{title}</StyledGalleryCardTitle>
                        {secondLine ? <StyledGalleryCardLine>{secondLine}</StyledGalleryCardLine> : null}
                        {dateLine ? <StyledGalleryCardLine>{dateLine}</StyledGalleryCardLine> : null}
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                          {fields
                            .filter((f) => f.type === FieldMetadataType.SELECT)
                            .map((f) => {
                              const raw = (record as Record<string, unknown>)[f.name];
                              const opt = (f.options ?? []).find(
                                (o: { value: string; label?: string; color?: string }) =>
                                  o.value === raw,
                              );
                              if (!opt) return null;
                              return (
                                <Tag key={f.name} color={(opt.color ?? 'transparent') as any}>
                                  {opt.label ?? String(raw)}
                                </Tag>
                              );
                            })}
                        </div>
                      </StyledGalleryCardBody>
                    </StyledGalleryCard>
                  );
                })}
              </StyledGalleryGrid>
              {(records?.length ?? 0) > galleryVisibleCount ? (
                <StyledGalleryLoadMore type="button" data-testid="database-gallery-load-more" onClick={() => setGalleryVisibleCount((count) => count + 30)}>
                  {t(DATABASE_LOAD_MORE)}
                </StyledGalleryLoadMore>
              ) : null}
            </StyledGallery>
          )
        ) : isCalendarView && !calendarField ? (
          <StyledStateBox data-testid="database-calendar-no-date">
            <StyledStateText>{t(DATABASE_NO_DATE_FIELD)}</StyledStateText>
            <StyledRetryButton
              type="button"
              data-testid="database-calendar-back-to-table"
              onClick={backToTable}
            >
              {t(DATABASE_BACK_TO_TABLE)}
            </StyledRetryButton>
          </StyledStateBox>
        ) : isCalendarView ? (
          <StyledCalendarLayout>
          <StyledCalendar data-testid="database-calendar">
            <StyledCalendarHead>
              <StyledCalendarTitle>{calendarViewMode === 'week' ? weekTitle : calendarMonthTitle}</StyledCalendarTitle>
              <StyledViewSwitch data-testid="database-calendar-mode-switch">
                <StyledViewButton type="button" $active={calendarViewMode === 'month'} aria-pressed={calendarViewMode === 'month'} onClick={() => setCalendarViewMode('month')}>
                  Month
                </StyledViewButton>
                <StyledViewButton type="button" $active={calendarViewMode === 'week'} aria-pressed={calendarViewMode === 'week'} onClick={() => setCalendarViewMode('week')}>
                  Week
                </StyledViewButton>
              </StyledViewSwitch>
              <StyledCalendarSpacer />
              <StyledCalendarNavButton type="button" data-testid="database-calendar-prev" aria-label={t(DATABASE_CALENDAR_PREV)} onClick={calendarViewMode === 'week' ? goToPreviousWeek : goToPreviousMonth}>
                <IconChevronLeft size={theme.icon.size.md} />
              </StyledCalendarNavButton>
              <StyledCalendarNavButton type="button" data-testid="database-calendar-next" aria-label={t(DATABASE_CALENDAR_NEXT)} onClick={calendarViewMode === 'week' ? goToNextWeek : goToNextMonth}>
                <IconChevronRight size={theme.icon.size.md} />
              </StyledCalendarNavButton>
              {calendarField && calendarField.type === FieldMetadataType.DATE ? (
                <StyledCalendarSideEmpty>Campo de fecha sin hora.</StyledCalendarSideEmpty>
              ) : null}
              <StyledCalendarTodayButton type="button" data-testid="database-calendar-today" onClick={goToToday}>
                {t(DATABASE_TODAY)}
              </StyledCalendarTodayButton>
            </StyledCalendarHead>
            {calendarViewMode === 'month' ? (
            <>
            <StyledCalendarWeekdays aria-hidden="true">
              {calendarWeekdayNames.map((name) => (
                <StyledCalendarWeekday key={name}>{name}</StyledCalendarWeekday>
              ))}
            </StyledCalendarWeekdays>
            <StyledCalendarMobile>
              <StyledCalendarGrid>
                {calendarDays.map((day) => {
                  const dayRecords = calendarRecordsByDay.get(day.key) ?? [];
                  const isSelected = calendarSelectedDay === day.key;
                  return (
                    <StyledCalendarCell
                      key={day.key}
                      type="button"
                      $isOtherMonth={day.isOtherMonth}
                      $isSelected={isSelected}
                      data-testid="database-calendar-cell"
                      data-day-key={day.key}
                      aria-pressed={isSelected}
                      disabled={day.isOtherMonth}
                      onClick={() => {
                        if (!day.isOtherMonth) setCalendarSelectedDay(day.key);
                      }}
                    >
                      <StyledCalendarDayNumber $isToday={day.key === calendarTodayKey} data-testid={day.key === calendarTodayKey ? 'database-calendar-today-cell' : undefined}>
                        {day.date.getDate()}
                      </StyledCalendarDayNumber>
                      {dayRecords.slice(0, 3).map((record) => (
                        <StyledCalendarPill
                          key={record.id}
                          type="button"
                          data-testid="database-calendar-pill"
                          data-record-id={record.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            openRecord(record.id);
                          }}
                        >
                          {cardTitleOf(record)}
                        </StyledCalendarPill>
                      ))}
                      {dayRecords.length > 3 ? (
                        <StyledCalendarMore data-testid="database-calendar-more">
                          {i18n._(DATABASE_MORE_COUNT, { count: dayRecords.length - 3 })}
                        </StyledCalendarMore>
                      ) : null}
                      {dayRecords.length > 0 ? (
                        <StyledCalendarDots aria-hidden="true">
                          {dayRecords.slice(0, 3).map((record) => {
                            const title = cardTitleOf(record);
                            return (
                              <StyledCalendarDot key={record.id}>
                                {(title.trim().charAt(0) || '?').toUpperCase()}
                              </StyledCalendarDot>
                            );
                          })}
                        </StyledCalendarDots>
                      ) : null}
                    </StyledCalendarCell>
                  );
                })}
              </StyledCalendarGrid>
            </StyledCalendarMobile>
            {!calendarMonthHasRecords ? (
              <StyledCalendarEmptyNote data-testid="database-calendar-empty">
                {t(DATABASE_NO_RECORDS_THIS_MONTH)}
              </StyledCalendarEmptyNote>
            ) : null}
            {calendarSelectedDay ? (
              <StyledCalendarDayList data-testid="database-calendar-day-list">
                {(calendarRecordsByDay.get(calendarSelectedDay) ?? []).map((record) => (
                  <StyledCalendarDayRow
                    key={record.id}
                    type="button"
                    data-testid="database-calendar-day-record"
                    data-record-id={record.id}
                    onClick={() => openRecord(record.id)}
                  >
                    {cardTitleOf(record)}
                  </StyledCalendarDayRow>
                ))}
              </StyledCalendarDayList>
            ) : null}
            </>
            ) : (
            <StyledWeekGrid data-testid="database-calendar-week">
              <StyledWeekTimeColumn>
                {Array.from({ length: 24 }, (_, hour) => (
                  <StyledWeekTimeLabel key={hour}>{String(hour).padStart(2, '0')}:00</StyledWeekTimeLabel>
                ))}
              </StyledWeekTimeColumn>
              {weekDays.map((day) => {
                const isToday = day.toDateString() === new Date().toDateString();
                const dayRecords = recordsForDay(day).filter((record) => {
                  const raw = (record as Record<string, unknown>)[calendarField?.name ?? ''];
                  return typeof raw === 'string' && /T\d{2}:\d{2}/.test(raw);
                });
                const now = new Date();
                const currentHour = now.getHours() + now.getMinutes() / 60;
                return (
                  <StyledWeekDayColumn key={day.toISOString()}>
                    <StyledWeekDayHead $isToday={isToday}>
                      {day.toLocaleDateString('en-GB', { weekday: 'short' })} {day.getDate()}
                    </StyledWeekDayHead>
                    <StyledWeekDayBody>
                      {Array.from({ length: 24 }, (_, hour) => (
                        <StyledWeekHourCell
                          key={hour}
                          data-testid="database-week-hour-cell"
                          onClick={() => {
                            const dateField =
                              fields.find(
                                (f) =>
                                  f.type === FieldMetadataType.DATE ||
                                  f.type === FieldMetadataType.DATE_TIME,
                              ) ?? firstField;
                            if (!dateField) return;
                            const dayKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
                            const iso = `${dayKey}T${String(hour).padStart(2, '0')}:00`;
                            startEdit(ghostKey, dateField.name, dateField.type, iso);
                          }}
                        />
                      ))}
                      {(() => {
                        const events = dayRecords.map((record) => {
                          const raw = String((record as Record<string, unknown>)[calendarField!.name]);
                          const m = raw.match(/T(\d{2}):(\d{2})/);
                          const startHour = m ? parseInt(m[1], 10) + parseInt(m[2], 10) / 60 : 0;
                          const endField = fields.find(
                            (f) =>
                              /end/i.test(f.name) &&
                              (f.type === FieldMetadataType.DATE ||
                                f.type === FieldMetadataType.DATE_TIME),
                          );
                          let duration = 1;
                          if (endField) {
                            const endRaw = (record as Record<string, unknown>)[endField.name];
                            if (typeof endRaw === 'string') {
                              const em = endRaw.match(/T(\d{2}):(\d{2})/);
                              if (em) {
                                const endHour =
                                  parseInt(em[1], 10) + parseInt(em[2], 10) / 60;
                                if (endHour > startHour) duration = endHour - startHour;
                              }
                            }
                          }
                          return { record, startHour, duration };
                        });
                        const columns: { end: number }[] = [];
                        const laid = events.map((ev) => {
                          let col = columns.findIndex((c) => c.end <= ev.startHour);
                          if (col === -1) {
                            col = columns.length;
                            columns.push({ end: ev.startHour + ev.duration });
                          } else {
                            columns[col].end = ev.startHour + ev.duration;
                          }
                          return { ...ev, col };
                        });
                        const numCols = Math.max(1, columns.length);
                        return laid.map((ev) => (
                          <StyledWeekEvent
                            key={ev.record.id}
                            type="button"
                            style={{
                              top: `${ev.startHour * 40}px`,
                              height: `${ev.duration * 40}px`,
                              left: `${(ev.col / numCols) * 100}%`,
                              width: `${100 / numCols}%`,
                              right: 'auto',
                            }}
                            onClick={() => openRecord(ev.record.id)}
                          >
                            {cardTitleOf(ev.record)}
                          </StyledWeekEvent>
                        ));
                      })()}
                      {isToday ? (
                        <StyledWeekNowLine style={{ top: `${currentHour * 40}px` }} />
                      ) : null}
                    </StyledWeekDayBody>
                  </StyledWeekDayColumn>
                );
              })}
            </StyledWeekGrid>
            )}
          </StyledCalendar>
          <StyledCalendarSide data-testid="database-calendar-side">
            <StyledCalendarSideSection>
              <StyledCalendarSideTitle>Próximos</StyledCalendarSideTitle>
              {upcomingCalendarRecords.length === 0 ? (
                <StyledCalendarSideEmpty>Sin eventos próximos.</StyledCalendarSideEmpty>
              ) : (
                upcomingCalendarRecords.map((record) => (
                  <StyledCalendarSideEvent key={record.id} type="button" onClick={() => openRecord(record.id)}>
                    {cardTitleOf(record)}
                  </StyledCalendarSideEvent>
                ))
              )}
            </StyledCalendarSideSection>
            <StyledCalendarSideSection>
              <StyledCalendarSideTitle>Reuniones rápidas</StyledCalendarSideTitle>
              <StyledCalendarSideButton type="button" onClick={() => { if (firstField) startEdit(ghostKey, firstField.name, firstField.type, null); }}>
                Crear evento
              </StyledCalendarSideButton>
            </StyledCalendarSideSection>
            <StyledCalendarSideSection>
              <StyledCalendarSideTitle>Atajos</StyledCalendarSideTitle>
              <StyledCalendarSideEmpty>Sin atajos disponibles.</StyledCalendarSideEmpty>
            </StyledCalendarSideSection>
          </StyledCalendarSide>
          </StyledCalendarLayout>
        ) : isBoardView ? (
          <>
            {cellError &&
              groupField &&
              cellError.fieldName === groupField.name && (
                <StyledBoardSaveError>
                  <StyledSaveErrorText data-testid="database-board-save-error">
                    {t(DATABASE_SAVE_ERROR)}
                  </StyledSaveErrorText>
                </StyledBoardSaveError>
              )}
            <DragDropProvider
              sensors={BOARD_DND_SENSORS}
              plugins={DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION}
              onDragEnd={(event) => {
                if (event.canceled) return;
                const sourceId = event.operation.source?.id;
                const targetData = event.operation.target?.data as
                  | { groupKey?: string }
                  | undefined;
                if (!isDefined(sourceId) || !isDefined(targetData?.groupKey)) return;
                const nextOptionValue =
                  targetData.groupKey === UNGROUPED_BOARD_KEY
                    ? null
                    : targetData.groupKey;
                void moveRecordToGroup(String(sourceId), nextOptionValue);
              }}
            >
              <BoardDragControls scrollRef={boardScrollRef} />
              <StyledBoardScroll
                ref={boardScrollRef}
                data-testid="database-board"
                onMouseDown={(event) => event.stopPropagation()}
                onPointerDown={(event) => {
                  // Sin stopPropagation: lo necesita el sensor de dnd-kit
                  // (PointerSensor escucha pointerdown en la tarjeta).
                  // El editor de páginas se protege en la raíz del bloque.
                  void event;
                }}
              >
                {boardGroups.map((group) => {
                  const dotColor = group.colorName
                    ? (theme.tag.text as Record<string, string>)[group.colorName]
                    : undefined;
                  return (
                    <BoardColumn
                      key={group.key}
                      groupKey={group.key}
                      title={group.title}
                      dotColor={dotColor}
                      highlightColor={dotColor}
                      count={group.records.length}
                    >
                      {group.records.map((record) => (
                        <BoardCard
                          key={record.id}
                          card={{
                            recordId: record.id,
                            title: cardTitleOf(record),
                            secondLine: cardSecondLineOf(record),
                            dateLine: cardDateLineOf(record),
                            tags: fields
                              .filter((f) => f.type === FieldMetadataType.SELECT)
                              .map((f) => {
                                const raw = (record as Record<string, unknown>)[f.name];
                                const opt = (f.options ?? []).find(
                                  (o: { value: string; label?: string; color?: string }) =>
                                    o.value === raw,
                                );
                                if (!opt) return null;
                                return {
                                  label: opt.label ?? String(raw),
                                  color: opt.color ?? 'transparent',
                                };
                              })
                              .filter(Boolean) as { label: string; color: string }[],
                          }}
columnLabel={group.title}
                          moveHint={(title, column) =>
                            i18n._(DATABASE_MOVE_HINT_FULL, {
                              title,
                              column,
                            })
                          }
                          onOpen={openRecord}
                          onMoveByKeyboard={moveRecordByKeyboard}
                        />
                      ))}
                    </BoardColumn>
                  );
                })}
              </StyledBoardScroll>
              <DragOverlay>
                {(source) => {
                  const recordId = source ? String(source.id) : '';
                  const record = recordId
                    ? (records ?? []).find((item) => item.id === recordId)
                    : undefined;
                  if (!record) return null;
                  return (
                    <StyledBoardDragOverlayCard>
                      <StyledBoardCardTitle>{cardTitleOf(record)}</StyledBoardCardTitle>
                      {cardSecondLineOf(record) ? (
                        <StyledBoardCardLine>{cardSecondLineOf(record)}</StyledBoardCardLine>
                      ) : null}
                      {cardDateLineOf(record) ? (
                        <StyledBoardCardLine>{cardDateLineOf(record)}</StyledBoardCardLine>
                      ) : null}
                    </StyledBoardDragOverlayCard>
                  );
                }}
              </DragOverlay>
            </DragDropProvider>
            <StyledBoardMoveHint data-testid="database-board-move-hint">
              {t(DATABASE_MOVE_HINT)}
            </StyledBoardMoveHint>
            <StyledSrOnly aria-live="polite">
              {boardMoveAnnouncement}
            </StyledSrOnly>
          </>
        ) : (
          <>
            <div
              ref={tableWrapRef}
              onPointerDown={handleTablePointerDown}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <StyledScroll>
<StyledTable
                  data-testid="database-table"
                  aria-label={i18n._(DATABASE_TABLE_LABEL, {
                    object: objectItem?.labelPlural ?? objectItem?.label ?? '',
                  })}
                >
                  <caption style={{ display: 'none' }}>
                    {i18n._(DATABASE_TABLE_LABEL, {
                      object: objectItem?.labelPlural ?? objectItem?.label ?? '',
                    })}
                  </caption>
                  <thead>
                    <tr>
                      {fields.map((field, index) => (
<StyledTh
                          key={field.id}
                          scope="col"
                          $sticky={index === 0}
                          style={
                            index === 0
                              ? { position: 'sticky', left: 0, zIndex: 20 }
                              : undefined
                          }
                        >
                          {field.label}
                        </StyledTh>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.id}>
                        {fields.map((field, fieldIndex) => {
                          const editable = isFieldEditable(field);
                          const isEditing =
                            !!editingCell &&
                            editingCell.rowId === record.id &&
                            editingCell.fieldName === field.name;
                          const hasError =
                            !!cellError &&
                            cellError.rowId === record.id &&
                            cellError.fieldName === field.name;
                          const hasOptimistic =
                            !!optimisticCell &&
                            optimisticCell.rowId === record.id &&
                            optimisticCell.fieldName === field.name;
                          const rawValue = hasOptimistic
                            ? optimisticCell.value
                            : (record as Record<string, unknown>)[
                                field.name
                              ];
                          let text = toFieldValue(rawValue);
                          if (
                            hasOptimistic &&
                            field.type === FieldMetadataType.SELECT
                          ) {
                            const opt = field.options.find(
                              (option) => option.value === rawValue,
                            );
                            text = opt?.label ?? String(rawValue ?? '');
                          }
                          const showAvatar =
                            fieldIndex === 0 &&
                            personLikeFieldTypes.has(field.type) &&
                            text.length > 0 &&
                            !isEditing;
                          return (
<StyledTd
                              key={field.id}
                              $sticky={fieldIndex === 0}
                              $readOnly={!editable}
                              aria-label={
                                isEditing
                                  ? undefined
                                  : i18n._(DATABASE_CARD_IN_COLUMN, {
                                      title: field.label,
                                      column: text,
                                    })
                              }
                              data-testid="database-cell"
                              data-row-id={record.id}
                              data-field-name={field.name}
                              data-editable={editable ? 'true' : 'false'}
                              style={
                                fieldIndex === 0
                                  ? { position: 'sticky', left: 0, zIndex: 10 }
                                  : undefined
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                if (!editable || isEditing) return;
                                openCell(
                                  record.id,
                                  field.name,
                                  event.currentTarget,
                                );
                              }}
                            >
                              {isEditing ? (
                                field.type === FieldMetadataType.SELECT ? (
                                  <StyledCellSelect
                                    data-testid="database-cell-editor"
                                    data-cell-editor="true"
                                    autoFocus
                                    value={typeof editingDraft === 'string' ? editingDraft : ''}
                                    onChange={(event) => {
                                      setEditingDraft(event.target.value);
                                      editingRef.current = {
                                        ...editingRef.current,
                                        draft: event.target.value,
                                      };
                                    }}
                                    onBlur={() => commitEditing()}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Escape') {
                                        event.preventDefault();
                                        cancelEditing();
                                      } else if (event.key === 'Enter') {
                                        event.preventDefault();
                                        commitEditing({ moveDown: true });
                                      } else if (event.key === 'Tab') {
                                        event.preventDefault();
                                        commitEditing({ moveRight: true });
                                      }
                                    }}
                                  >
                                    {field.options.map((option) => (
                                      <option
                                        key={option.id}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </option>
                                    ))}
                                  </StyledCellSelect>
                                ) : field.type === FieldMetadataType.DATE ||
                                  field.type === FieldMetadataType.DATE_TIME ? (
                                    <StyledCell>
                                      <StyledCellText>
                                        {typeof editingDraft === 'string'
                                          ? editingDraft
                                          : ''}
                                      </StyledCellText>
                                    </StyledCell>
                                  ) : (
                                    <StyledCellInput
                                      ref={cellInputRef}
                                      data-cell-editor="true"
                                      data-testid="database-cell-editor"
                                      data-field-type={field.type}
                                      type={field.type === FieldMetadataType.DATE_TIME ? 'datetime-local' : 'text'}
                                      inputMode={
                                        field.type === FieldMetadataType.NUMBER
                                          ? 'decimal'
                                          : field.type ===
                                              FieldMetadataType.EMAILS
                                            ? 'email'
                                            : field.type ===
                                                FieldMetadataType.PHONES
                                              ? 'tel'
                                              : undefined
                                      }
                                      value={editingText}
                                      onFocus={(event) =>
                                        event.currentTarget.select()
                                      }
                                      onChange={(event) => {
                                        setEditingText(event.target.value);
                                        setEditingDraft(event.target.value);
                                        editingRef.current = {
                                          ...editingRef.current,
                                          draft: event.target.value,
                                        };
                                      }}
                                      onBlur={() => commitEditing()}
                                      onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          cancelEditing();
                                        } else if (event.key === 'Enter') {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          commitEditing({
                                            moveDown: true,
                                          });
                                        } else if (event.key === 'Tab') {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          commitEditing({
                                            moveRight: true,
                                          });
                                        }
                                      }}
                                    />
                                  )
                              ) : hasError ? (
                                <StyledSaveErrorText data-testid="database-save-error">
                                  {t(DATABASE_SAVE_ERROR)}
                                </StyledSaveErrorText>
                              ) : field.type === FieldMetadataType.SELECT ? (
                                <StyledCell>
                                  {(() => {
                                    const opt = field.options.find(
                                      (option) => option.value === rawValue,
                                    );
                                    const color =
                                      (opt as { color?: string } | undefined)?.color ??
                                      'transparent';
                                    const label = opt?.label ?? text;
                                    if (!label) return null;
                                    return (
                                      <Tag color={color as any}>
                                        {label}
                                      </Tag>
                                    );
                                  })()}
                                </StyledCell>
                              ) : (
                                <StyledCell>
                                  {showAvatar && (
                                    <StyledAvatar aria-hidden>
                                      {initialsOf(text)}
                                    </StyledAvatar>
                                  )}
                                  <StyledCellText>{text}</StyledCellText>
                                </StyledCell>
                              )}
                            </StyledTd>
                          );
                        })}
                      </tr>
                    ))}
                    {fields[0] && (
                      <tr data-testid="database-ghost-row">
                        {fields.map((field, fieldIndex) => {
                          const isFirst = fieldIndex === 0;
                          const ghostError =
                            !!cellError &&
                            cellError.rowId === ghostKey &&
                            cellError.fieldName === fields[0].name;
                          return (
                            <StyledTd
                              key={field.id}
                              $sticky={isFirst}
                              $readOnly={!isFirst}
                              data-testid="database-ghost-cell"
                              data-ghost-cell={isFirst ? 'true' : undefined}
                              data-row-id={ghostKey}
                              data-field-name={field.name}
                              style={
                                isFirst
                                  ? { position: 'sticky', left: 0, zIndex: 10 }
                                  : undefined
                              }
                              onClick={(event) => {
                                event.stopPropagation();
                                if (isFirst && isFieldEditable(field))
                                  startGhost();
                              }}
                            >
                              {isFirst && ghostEdit ? (
                                <StyledCellInput
                                  ref={ghostInputRef}
                                  data-cell-editor="true"
                                  data-testid="database-ghost-editor"
                                  data-field-type={field.type}
                                  type="text"
                                  inputMode={
                                    field.type === FieldMetadataType.NUMBER
                                      ? 'decimal'
                                      : field.type ===
                                          FieldMetadataType.EMAILS
                                        ? 'email'
                                        : field.type ===
                                            FieldMetadataType.PHONES
                                          ? 'tel'
                                          : undefined
                                  }
                                  value={ghostText}
                                  onFocus={(event) => {
                                    if (!ghostRef.current.createdId) {
                                      event.currentTarget.setSelectionRange(
                                        event.currentTarget.value.length,
                                        event.currentTarget.value.length,
                                      );
                                    }
                                  }}
                                  onChange={(event) => {
                                    const nextValue = event.target.value;
                                    setGhostText(nextValue);
                                    const wasCreating = ghostRef.current.creating;
                                    ghostRef.current = {
                                      ...ghostRef.current,
                                      text: nextValue,
                                    };
                                    if (
                                      nextValue.trim() &&
                                      !wasCreating &&
                                      !ghostRef.current.createdId
                                    ) {
                                      void createGhostRecord(nextValue);
                                    }
                                  }}
                                  onBlur={() => commitGhost()}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Escape') {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      if (!ghostRef.current.creating) {
                                        cancelGhost();
                                      }
                                    } else if (event.key === 'Enter') {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      commitGhost();
                                    } else if (event.key === 'Tab') {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      commitGhost();
                                    }
                                  }}
                                />
                              ) : isFirst ? (
                                ghostError ? (
                                  <StyledSaveErrorText data-testid="database-save-error">
                                    {t(DATABASE_SAVE_ERROR)}
                                  </StyledSaveErrorText>
                                ) : (
                                  <StyledGhostText>
                                    {t(DATABASE_NEW_ROW_PLACEHOLDER)}
                                  </StyledGhostText>
                                )
                              ) : null}
                            </StyledTd>
                          );
                        })}
                      </tr>
                    )}
                  </tbody>
                </StyledTable>
              </StyledScroll>
            </div>
            {recordCount > shownCount && (
              <StyledFooterCount data-testid="database-limit">
                {i18n._(
                  msg({
                    id: 'database.showing',
                    message: 'Showing {shown} of {total}',
                  }),
                  { shown: shownCount, total: recordCount },
                )}
              </StyledFooterCount>
            )}
          </>
        )}
      </StyledShell>
      {dateFloat && editingCell && (
        <StyledDateFloat
          data-testid="database-date-float"
          data-database-date-float="true"
          style={{ top: dateFloat.top, left: dateFloat.left }}
          onMouseDown={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <DateInput
            instanceId={dateInstanceId}
            value={typeof editingDraft === 'string' ? editingDraft : null}
            clearable
            onChange={(newDate) => {
              setEditingDraft(newDate);
              editingRef.current = {
                ...editingRef.current,
                draft: newDate,
              };
            }}
            onEnter={(newDate) => {
              setEditingDraft(newDate);
              editingRef.current = {
                ...editingRef.current,
                draft: newDate,
              };
              commitEditing();
            }}
            onSubmit={(newDate) => {
              setEditingDraft(newDate);
              editingRef.current = {
                cell: editingRef.current.cell,
                draft: newDate,
                fieldType: editingRef.current.fieldType,
                fieldName: editingRef.current.fieldName,
              };
              void persistEdit(
                editingRef.current.cell!!.rowId,
                editingRef.current.cell!!.fieldName,
                editingRef.current.fieldType,
                newDate,
              );
            }}
            onEscape={() => cancelEditing()}
            onClear={() => {
              setEditingDraft(null);
              editingRef.current = {
                ...editingRef.current,
                draft: null,
              };
            }}
            onClickOutside={() => commitEditing()}
          />
        </StyledDateFloat>
      )}
      {isRemoveDialogOpen && (
        <ConfirmationDialog
          dialogId={removeDialogId}
          title={t(DATABASE_REMOVE_CONFIRM_TITLE)}
          subtitle={t(DATABASE_REMOVE_CONFIRM_BODY)}
          confirmButtonText={t(DATABASE_REMOVE_CONFIRM_ACTION)}
          confirmButtonColor="danger"
          hideCancelButton={false}
          onConfirmClick={confirmRemove}
          onClose={closeRemoveDialogHandler}
        />
      )}
    </NodeViewWrapper>
  );
};
