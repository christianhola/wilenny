import { CatalogService } from 'src/modules/catalog/services/catalog.service';

describe('CatalogService.resolveConnectorAppId', () => {
  const service = Object.create(CatalogService.prototype) as CatalogService;

  it('resolves supported connector slugs', () => {
    expect(
      service.resolveConnectorAppId({
        slug: 'connector-linear',
        type: 'connector',
        manifestJson: null,
      } as any),
    ).toBe('linear');
  });

  it('resolves supported connector manifest app ids', () => {
    expect(
      service.resolveConnectorAppId({
        slug: 'anything',
        type: 'plugin',
        manifestJson: { appId: 'notion' },
      } as any),
    ).toBe('notion');
  });

  it('returns undefined for unsupported connectors', () => {
    expect(
      service.resolveConnectorAppId({
        slug: 'connector-unknown',
        type: 'connector',
        manifestJson: { appId: 'unknown' },
      } as any),
    ).toBeUndefined();
  });
});
