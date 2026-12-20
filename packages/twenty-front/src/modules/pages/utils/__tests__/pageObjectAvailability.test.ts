import {
  getMissingObjectNames,
  getPageObjectAvailability,
  PAGE_CORE_OBJECT_NAMES,
  PAGE_OPTIONAL_OBJECT_NAMES,
} from '@/pages/utils/pageObjectAvailability';

describe('pageObjectAvailability', () => {
  it('reports pageComment and pageVersion as optional missing objects', () => {
    const availability = getPageObjectAvailability([
      { nameSingular: 'page' },
      { nameSingular: 'block' },
    ]);

    expect(availability.missingCoreObjects).toEqual([]);
    expect(availability.missingOptionalObjects).toEqual([
      'pageComment',
      'pageVersion',
    ]);
  });

  it('reports page and block as missing core objects', () => {
    const availability = getPageObjectAvailability([]);

    expect(availability.missingCoreObjects).toEqual(['page', 'block']);
    expect(availability.missingOptionalObjects).toEqual([
      'pageComment',
      'pageVersion',
    ]);
  });

  it('reports no missing objects when all page objects exist', () => {
    const availability = getPageObjectAvailability([
      { nameSingular: 'page' },
      { nameSingular: 'block' },
      { nameSingular: 'pageComment' },
      { nameSingular: 'pageVersion' },
    ]);

    expect(availability.missingCoreObjects).toEqual([]);
    expect(availability.missingOptionalObjects).toEqual([]);
  });

  it('keeps the required object name lists stable', () => {
    expect(getMissingObjectNames(['page'], PAGE_CORE_OBJECT_NAMES)).toEqual([
      'block',
    ]);
    expect(
      getMissingObjectNames(['pageComment'], PAGE_OPTIONAL_OBJECT_NAMES),
    ).toEqual(['pageVersion']);
  });
});
