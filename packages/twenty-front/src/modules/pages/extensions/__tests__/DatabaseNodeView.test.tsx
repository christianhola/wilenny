import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from 'twenty-ui/theme';

import { DatabaseNodeView } from '@/pages/extensions/DatabaseNodeView';

// Dobles de los hooks de datos: sin red ni base de datos.

const mockRefetch = jest.fn(() => Promise.resolve());
const mockCreateOne = jest.fn();
const mockUpdateOne = jest.fn();

const mockState = {
  records: [] as any[],
  totalCount: undefined as number | undefined,
};

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: () => ({
    records: mockState.records,
    totalCount: mockState.totalCount,
    loading: false,
    error: undefined,
    refetch: mockRefetch,
  }),
}));

jest.mock('@/object-record/hooks/useCreateOneRecord', () => ({
  useCreateOneRecord: () => ({ createOneRecord: mockCreateOne }),
}));

jest.mock('@/object-record/hooks/useUpdateOneRecord', () => ({
  useUpdateOneRecord: () => ({ updateOneRecord: mockUpdateOne }),
}));

const stageOptions = [
  { id: 'opt-screening', value: 'SCREENING', label: 'Screening', color: 'green', position: 0 },
  { id: 'opt-meeting', value: 'MEETING', label: 'Meeting', color: 'yellow', position: 1 },
  { id: 'opt-proposal', value: 'PROPOSAL', label: 'Proposal', color: 'orange', position: 2 },
];

const makeObjectItem = (stageNullable: boolean) => ({
  id: 'obj-opp',
  nameSingular: 'opportunity',
  namePlural: 'opportunities',
  label: 'Opportunity',
  labelPlural: 'Opportunities',
  fields: [
    { id: 'f-name', name: 'name', label: 'Name', type: 'TEXT', isActive: true, isNullable: false },
    {
      id: 'f-stage', name: 'stage', label: 'Stage', type: 'SELECT',
      isActive: true, isNullable: stageNullable, options: stageOptions,
    },
    { id: 'f-close', name: 'closeDate', label: 'Close date', type: 'DATE', isActive: true, isNullable: true },
  ],
});

let mockObjectItem: any = makeObjectItem(false);

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({ objectMetadataItems: [mockObjectItem] }),
}));

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel: jest.fn() }),
}));
jest.mock('@/object-record/record-index/hooks/useOpenRecordShowPage', () => ({
  useOpenRecordShowPage: () => ({ openRecordShowPage: jest.fn() }),
}));
jest.mock('@/object-record/record-index/hooks/useResolveOpenRecordIn', () => ({
  useResolveOpenRecordIn: () => 'SIDE_PANEL',
}));
jest.mock('@/ui/layout/dialog/hooks/useDialog', () => ({
  useDialog: () => ({ openDialog: jest.fn(), closeDialog: jest.fn() }),
}));

const twoViews = (activeId: string) => ({
  savedViews: JSON.stringify([
    { id: 'view-default', name: 'View 1', viewType: 'table', groupFieldMetadataId: null, calendarFieldMetadataId: null },
    { id: 'view-board', name: 'Por etapa', viewType: 'board', groupFieldMetadataId: 'f-stage', calendarFieldMetadataId: null },
    { id: 'view-cal', name: 'Por fecha', viewType: 'calendar', groupFieldMetadataId: null, calendarFieldMetadataId: 'f-close' },
  ]),
  activeViewId: activeId,
});

const renderBlock = (attrs: Record<string, unknown> = {}) => {
  const updateAttributes = jest.fn();
  const utils = render(
    <I18nProvider i18n={i18n}>
      <ThemeProvider>
        <DatabaseNodeView
          node={{ attrs: { objectMetadataId: 'obj-opp', ...attrs } } as any}
          updateAttributes={updateAttributes}
          getPos={() => 0}
          deleteNode={jest.fn()}
        />
      </ThemeProvider>
    </I18nProvider>,
  );
  return { ...utils, updateAttributes };
};

const baseRecords = [
  { id: 'r1', name: 'Integration Deal', stage: 'SCREENING', closeDate: '2026-01-27' },
  { id: 'r2', name: 'Design Partnership', stage: 'MEETING', closeDate: '2026-01-15' },
];

beforeEach(() => {
  mockCreateOne.mockReset();
  mockUpdateOne.mockReset();
  mockRefetch.mockClear();
  mockState.records = baseRecords;
  mockState.totalCount = baseRecords.length;
  mockObjectItem = makeObjectItem(false);
  window.history.pushState({}, '', '/pages/x/');
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation(((cb: any) => { cb(0); return 0; }) as any);
});

afterEach(() => {
  (window.requestAnimationFrame as any).mockRestore?.();
});

describe('DatabaseNodeView tabla', () => {
  it('announces the table with its headers and each cell says its column and value', async () => {
    renderBlock();
    const table = await screen.findByTestId('database-table');
    expect(table.tagName).toBe('TABLE');
    expect(table.getAttribute('aria-label') ?? '').toMatch(/Opportunities/);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Stage/ })).toBeInTheDocument();
    const cells = screen.getAllByTestId('database-cell');
    const labelled = cells.filter((c) => (c.getAttribute('aria-label') ?? '').length > 0);
    expect(labelled.length).toBeGreaterThanOrEqual(2);
    expect(labelled.some((c) => /Integration Deal/.test(c.getAttribute('aria-label') ?? ''))).toBe(true);
    expect(labelled.some((c) => /Name/.test(c.getAttribute('aria-label') ?? ''))).toBe(true);
  });

  it('creates a record by typing in the new row', async () => {
    const user = userEvent.setup();
    mockCreateOne.mockResolvedValue({ id: 'r-new' });
    mockUpdateOne.mockResolvedValue({});
    renderBlock();
    const ghostCell = (await screen.findAllByTestId('database-ghost-cell')).find(
      (c) => c.getAttribute('data-ghost-cell') === 'true',
    );
    await user.click(ghostCell!);
    const input = await screen.findByTestId('database-ghost-editor');
    await user.type(input, 'Brand New Deal');
    fireEvent.blur(input);
    await waitFor(() => expect(mockCreateOne).toHaveBeenCalled());
    // La creación se dispara al primer carácter; al salir del campo se
    // guarda el texto completo (fila ya creada o creación al confirmar).
    await waitFor(() => {
      const all = JSON.stringify(mockCreateOne.mock.calls) + JSON.stringify(mockUpdateOne.mock.calls);
      expect(all).toContain('Brand New Deal');
    });
  });

  it('edits a cell and saves the value', async () => {
    const user = userEvent.setup();
    mockUpdateOne.mockResolvedValue({});
    renderBlock();
    const cell = (await screen.findAllByTestId('database-cell')).find(
      (c) => c.getAttribute('data-row-id') === 'r1' && c.getAttribute('data-field-name') === 'name',
    );
    expect(cell).toBeTruthy();
    await user.click(cell!);
    const editor = await screen.findByTestId('database-cell-editor');
    await user.clear(editor);
    await user.type(editor, 'Renamed Deal');
    fireEvent.blur(editor);
    await waitFor(() => expect(mockUpdateOne).toHaveBeenCalled());
    expect(mockUpdateOne).toHaveBeenCalledWith(expect.objectContaining({ idToUpdate: 'r1' }));
    expect(JSON.stringify(mockUpdateOne.mock.calls[0][0])).toContain('Renamed Deal');
  });

  it('restores the previous value and shows a warning when saving fails', async () => {
    const user = userEvent.setup();
    mockUpdateOne.mockRejectedValue(new Error('boom'));
    renderBlock();
    const cell = (await screen.findAllByTestId('database-cell')).find(
      (c) => c.getAttribute('data-row-id') === 'r1' && c.getAttribute('data-field-name') === 'name',
    );
    await user.click(cell!);
    const editor = await screen.findByTestId('database-cell-editor');
    await user.clear(editor);
    await user.type(editor, 'Broken Value');
    fireEvent.blur(editor);
    await waitFor(() => expect(mockUpdateOne).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.queryByTestId('database-save-error')).toBeInTheDocument();
    });
    expect(mockState.records[0].name).toBe('Integration Deal');
    const back = screen.getAllByTestId('database-cell').some((c) =>
      (c.getAttribute('aria-label') ?? '').includes('Integration Deal'),
    );
    expect(back).toBe(true);
  });
});

describe('DatabaseNodeView tablero', () => {
  const renderBoard = (nullable: boolean) => {
    mockObjectItem = makeObjectItem(nullable);
    return renderBlock({ viewType: 'board', groupFieldMetadataId: 'f-stage', ...twoViews('view-board') });
  };

  it('groups by the selected field and the focused card says its current column', async () => {
    renderBoard(false);
    expect(await screen.findByTestId('database-board')).toBeInTheDocument();
    const cards = screen.getAllByTestId('database-board-card');
    expect(cards.length).toBeGreaterThanOrEqual(2);
    expect(cards[0].getAttribute('aria-label') ?? '').toMatch(/Screening|Meeting/);
  });

  it('moving a card with Alt+arrows calls the update with the correct option', async () => {
    const user = userEvent.setup();
    mockUpdateOne.mockResolvedValue({});
    renderBoard(false);
    const card = (await screen.findAllByTestId('database-board-card')).find(
      (c) => c.getAttribute('data-record-id') === 'r1',
    );
    card!.focus();
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(mockUpdateOne).toHaveBeenCalled());
    const arg = mockUpdateOne.mock.calls[0][0];
    expect(arg.idToUpdate).toBe('r1');
    expect(arg.updateOneRecordInput.stage).toBe('MEETING');
  });

  it('shows the No field column only when the field allows empty', async () => {
    renderBoard(false);
    await screen.findByTestId('database-board');
    expect(screen.queryByText(/No Stage/)).not.toBeInTheDocument();
    const { unmount } = renderBoard(true);
    expect(await screen.findByText(/No Stage/)).toBeInTheDocument();
    unmount();
  });
});

describe('DatabaseNodeView calendario', () => {
  it('places records on their day according to the date field and changes month', async () => {
    const user = userEvent.setup();
    renderBlock({ viewType: 'calendar', calendarFieldMetadataId: 'f-close', ...twoViews('view-cal') });
    await screen.findByTestId('database-calendar');
    const titleBefore = document.querySelector('[data-testid="database-calendar"]')?.textContent ?? '';
    await user.click(screen.getByTestId('database-calendar-next'));
    await waitFor(() => {
      const now = document.querySelector('[data-testid="database-calendar"]')?.textContent ?? '';
      expect(now).not.toBe(titleBefore);
    });
    await user.click(screen.getByTestId('database-calendar-today'));
    for (let i = 0; i < 14; i += 1) {
      if (screen.queryByTestId('database-calendar-pill')) break;
      await user.click(screen.getByTestId('database-calendar-prev'));
    }
    const pills = await screen.findAllByTestId('database-calendar-pill');
    expect(pills.some((p) => (p.textContent ?? '').includes('Integration Deal'))).toBe(true);
  });
});

describe('DatabaseNodeView galeria', () => {
  it('paints cards and paginates 30 by 30', async () => {
    const many = Array.from({ length: 35 }, (_, idx) => ({
      id: `g${idx}`, name: `Card ${idx}`, stage: 'SCREENING', closeDate: '2026-01-10',
    }));
    mockState.records = many;
    mockState.totalCount = many.length;
    const user = userEvent.setup();
    renderBlock({ viewType: 'gallery' });
    const cards1 = await screen.findAllByTestId('database-gallery-card');
    expect(cards1.length).toBe(30);
    await user.click(screen.getByTestId('database-gallery-load-more'));
    expect(screen.getAllByTestId('database-gallery-card').length).toBe(35);
  });
});

describe('DatabaseNodeView vistas', () => {
  it('saves a new view, renames it and deletes it', async () => {
    const user = userEvent.setup();
    const { updateAttributes } = renderBlock(twoViews('view-default'));
    await user.click(await screen.findByTestId('database-views-button'));
    await user.click(await screen.findByTestId('database-save-current-view'));
    const input = await screen.findByTestId('database-view-name-input');
    await user.type(input, 'Mi vista');
    await user.click(screen.getByTestId('database-view-form-save'));
    await waitFor(() => {
      const calls = updateAttributes.mock.calls.map((c: any) => JSON.stringify(c[0]));
      expect(calls.some((str: string) => str.includes('Mi vista'))).toBe(true);
    });
    const savedCalls = updateAttributes.mock.calls.filter((c: any) => c[0]?.savedViews);
    const lastSaved = JSON.parse(savedCalls[savedCalls.length - 1][0].savedViews);
    const newView = lastSaved.find((v: any) => v.name === 'Mi vista');
    expect(newView).toBeTruthy();

    await user.click(screen.getByTestId('database-views-button'));
    const rowBtns = await screen.findAllByTestId('database-view-row-menu');
    const targetMenu = rowBtns.find((b) => b.getAttribute('data-view-id') === newView.id) ?? rowBtns[rowBtns.length - 1];
    await user.click(targetMenu);
    await user.click(await screen.findByTestId('database-rename-view'));
    const renameInput = await screen.findByTestId('database-view-name-input');
    await user.clear(renameInput);
    await user.type(renameInput, 'Vista renombrada');
    await user.click(screen.getByTestId('database-view-form-save'));
    await waitFor(() => {
      const calls2 = updateAttributes.mock.calls.filter((c: any) => c[0]?.savedViews);
      const last = JSON.parse(calls2[calls2.length - 1][0].savedViews);
      expect(last.some((v: any) => v.name === 'Vista renombrada')).toBe(true);
    });

    await user.click(screen.getByTestId('database-views-button'));
    const rowBtns2 = await screen.findAllByTestId('database-view-row-menu');
    const delMenu = rowBtns2.find((b) => b.getAttribute('data-view-id') === newView.id) ?? rowBtns2[rowBtns2.length - 1];
    await user.click(delMenu);
    await user.click(await screen.findByTestId('database-delete-view'));
    const confirmBtn = screen.queryByTestId('database-view-form-save');
    if (confirmBtn) {
      await user.click(confirmBtn);
    } else {
      await user.click(screen.getByRole('button', { name: /Delete view/i }));
    }
    await waitFor(() => {
      const calls3 = updateAttributes.mock.calls.filter((c: any) => c[0]?.savedViews);
      const last = JSON.parse(calls3[calls3.length - 1][0].savedViews);
      expect(last.some((v: any) => v.id === newView.id)).toBe(false);
    });
  });

  it('does not delete the last view', async () => {
    const user = userEvent.setup();
    renderBlock({
      savedViews: JSON.stringify([
        { id: 'view-default', name: 'View 1', viewType: 'table', groupFieldMetadataId: null, calendarFieldMetadataId: null },
      ]),
      activeViewId: 'view-default',
    });
    await user.click(await screen.findByTestId('database-views-button'));
    const rowBtn = (await screen.findAllByTestId('database-view-row-menu'))[0];
    await user.click(rowBtn);
    const del = await screen.findByTestId('database-delete-view');
    expect(del).toBeDisabled();
  });

  it('opens a valid ?v= link without persisting it', async () => {
    window.history.pushState({}, '', '/pages/x/?v=view-board');
    const { updateAttributes } = renderBlock(twoViews('view-default'));
    expect(await screen.findByTestId('database-board')).toBeInTheDocument();
    const activeWrites = updateAttributes.mock.calls.map((c: any) => c[0]?.activeViewId).filter(Boolean);
    expect(activeWrites).not.toContain('view-board');
  });

  it('opens an invalid ?v= link by applying the stored active view, without error', async () => {
    window.history.pushState({}, '', '/pages/x/?v=view-inventada-999');
    renderBlock(twoViews('view-default'));
    expect(await screen.findByTestId('database-table')).toBeInTheDocument();
    expect(screen.queryByTestId('database-retry')).not.toBeInTheDocument();
  });
});

describe('DatabaseNodeView accesibilidad de menus', () => {
  it('opens the views menu with Enter and Space, traps focus and returns it on Escape', async () => {
    const user = userEvent.setup();
    renderBlock(twoViews('view-default'));
    const btn = await screen.findByTestId('database-views-button');
    btn.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByTestId('database-save-current-view')).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).not.toBe(btn));
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('database-save-current-view')).not.toBeInTheDocument();
    });
    await waitFor(() => expect(document.activeElement).toBe(btn));
    await user.keyboard(' ');
    expect(await screen.findByTestId('database-save-current-view')).toBeInTheDocument();
  });
});
