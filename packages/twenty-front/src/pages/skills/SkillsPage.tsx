import React from 'react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import { LightButton, LightIconButton } from 'twenty-ui/components/input';
import { Tag } from 'twenty-ui/primitives/data-display';
import { IconPlus } from 'twenty-ui/icon';
import { PageContainer } from '@/ui/layout/page/components/PageContainer';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import {
  listCatalogItems,
  listCatalogCategories,
  listUserItems,
  installUserItem,
  deleteUserItem,
  patchUserItem,
  connectUserItem,
  doctorUserItem,
  importCatalogGithub,
  type CatalogItem,
  type CatalogCategory,
  type UserInstalledItem,
} from '@/catalog/utils/catalogApi';

const StyledWrap = styled.div`
  padding: ${themeCssVariables.spacing[4]};
  max-width: 1200px;
  margin: 0 auto;
`;

const StyledSearch = styled.input`
  width: 100%;
  padding: ${themeCssVariables.spacing[2]};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.primary};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
`;

const StyledTabs = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin: ${themeCssVariables.spacing[3]} 0;
`;

const StyledGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledCard = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  }
`;

const StyledCardHeader = styled.div`
  height: 88px;
  background: linear-gradient(135deg, ${themeCssVariables.background.secondary}, ${themeCssVariables.background.tertiary});
  display: flex;
  align-items: center;
  justify-content: center;
`;

const StyledLogoCircle = styled.div`
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: ${themeCssVariables.background.primary};
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
`;

const StyledCardBody = styled.div`
  padding: ${themeCssVariables.spacing[3]};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledIcon = styled.div`
  width: 44px;
  height: 44px;
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.secondary};
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
`;

const StyledMonogram = styled.div`
  font-weight: bold;
  color: ${themeCssVariables.font.color.secondary};
`;

const statusLabel = (s: UserInstalledItem) => {
  if (s.connectionStatus === 'connected' || s.connectionStatus === 'not_required') return 'Listo';
  if (s.connectionStatus === 'expired') return 'Expirado';
  return 'Sin conectar';
};

export const SkillsPage = () => {
  const { t } = useLingui();
  const [query, setQuery] = React.useState('');
  const [tab, setTab] = React.useState<'all' | 'connector' | 'skill'>('all');
  const [provider, setProvider] = React.useState('');
  const [items, setItems] = React.useState<CatalogItem[]>([]);
  const [categories, setCategories] = React.useState<CatalogCategory[]>([]);
  const [installed, setInstalled] = React.useState<UserInstalledItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [importUrl, setImportUrl] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const type = tab === 'connector' ? 'connector' : tab === 'skill' ? 'skill' : undefined;
      const [itemsRes, cats, userItems] = await Promise.all([
        listCatalogItems({ q: query, type: type || 'all', provider: provider || undefined, limit: 60 }),
        listCatalogCategories(),
        listUserItems(),
      ]);
      setItems(itemsRes.items);
      setCategories(cats);
      setInstalled(userItems);
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, [query, tab, provider]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const installedMap = new Map<string, UserInstalledItem>(
    installed.map((i) => [i.catalogItemId, i]),
  );

  const handleInstall = async (item: CatalogItem) => {
    try {
      await installUserItem(item.id);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Error');
    }
  };

  const handleUninstall = async (installedItem: UserInstalledItem) => {
    try {
      await deleteUserItem(installedItem.id);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Error');
    }
  };

  const handleImport = async () => {
    try {
      await importCatalogGithub(importUrl);
      setImportOpen(false);
      setImportUrl('');
      await load();
    } catch (e: any) {
      setError(e?.message || 'Error');
    }
  };

  const providers = ['Anthropic', 'Vercel', 'Google', 'OpenAI', 'GitHub', 'Comunidad'];

  return (
    <PageContainer>
      <PageTitle title={t`Skills & Plugins`} />
      <StyledWrap>
        <h1>{t`Skills & Plugins`}</h1>
        <StyledSearch
          placeholder={t`Buscar plugins`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t`Search plugins`}
        />
        <StyledTabs>
          {(['all', 'connector', 'skill'] as const).map((k) => (
            <LightButton key={k} title={k} onClick={() => setTab(k)}>
              {k === 'all' ? t`Todos` : k === 'connector' ? t`Conectores` : t`Skills`}
            </LightButton>
          ))}
          <LightButton title={t`Import GitHub`} onClick={() => setImportOpen(true)}>
            {t`Importar desde GitHub`}
          </LightButton>
        </StyledTabs>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {providers.map((p) => (
            <LightButton
              key={p}
              title={p}
              onClick={() => setProvider(provider === p ? '' : p)}
            >
              {p}
            </LightButton>
          ))}
        </div>
        {error && <div style={{ color: 'red' }}>{error}</div>}
        {loading && (
          <StyledGrid>
            {Array.from({ length: 6 }).map((_, i) => (
              <StyledCard key={i}>
                <StyledCardHeader />
                <StyledCardBody>
                  <div style={{ height: 16, width: '60%', background: themeCssVariables.background.secondary, borderRadius: 4 }} />
                  <div style={{ height: 12, width: '40%', background: themeCssVariables.background.secondary, borderRadius: 4 }} />
                  <div style={{ height: 12, width: '80%', background: themeCssVariables.background.secondary, borderRadius: 4 }} />
                </StyledCardBody>
              </StyledCard>
            ))}
          </StyledGrid>
        )}
        {!loading && items.length === 0 && <div>{t`Sin resultados.`}</div>}
        <StyledGrid>
          {items.map((item) => {
            const inst = installedMap.get(item.id);
            return (
              <StyledCard key={item.id}>
                <StyledCardHeader>
                  <StyledLogoCircle>
                    {item.iconUrl ? (
                      <img
                        src={item.iconUrl}
                        alt={item.name}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <StyledMonogram>{item.name.charAt(0).toUpperCase()}</StyledMonogram>
                    )}
                  </StyledLogoCircle>
                </StyledCardHeader>
                <StyledCardBody>
                  <div style={{ fontWeight: 600, display: 'flex', gap: 4, alignItems: 'center' }}>
                    {item.name}
                    {item.verified && <Tag color="green">✓</Tag>}
                  </div>
                  <div style={{ fontSize: 12, color: themeCssVariables.font.color.secondary }}>
                    {item.type} · {item.publisherName}
                  </div>
                  {item.description && (
                    <div style={{ fontSize: 13, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.description}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: themeCssVariables.font.color.secondary }}>
                    {item.authType === 'none' ? t`Sin login` : t`Requiere conexión al usar`}
                  </div>
                  {inst ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Tag>{statusLabel(inst)}</Tag>
                      <LightButton title={t`Desinstalar`} onClick={() => void handleUninstall(inst)}>
                        {t`Agregado`}
                      </LightButton>
                      {inst.connectionStatus !== 'connected' && inst.connectionStatus !== 'not_required' && (
                        <LightButton
                          title={t`Conectar`}
                          onClick={() => void connectUserItem(inst.id, inst.authType === 'oauth' ? 'oauth' : 'api_key').then(() => load())}
                        >
                          {t`Conectar`}
                        </LightButton>
                      )}
                    </div>
                  ) : (
                    <LightButton title={t`Agregar`} onClick={() => void handleInstall(item)}>
                      <IconPlus size={14} /> {t`Agregar`}
                    </LightButton>
                  )}
                </StyledCardBody>
              </StyledCard>
            );
          })}
        </StyledGrid>

        <h2 style={{ marginTop: 24 }}>{t`Categorías`}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
          {categories.map((c) => (
            <LightButton key={c.id} title={c.name} onClick={() => setQuery('')}>
              {c.name} ({c.count})
            </LightButton>
          ))}
        </div>

        <h2 style={{ marginTop: 24 }}>{t`Tus plugins`}</h2>
        {installed.length === 0 && <div>{t`Sin instalados.`}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {installed.map((i) => (
            <div key={i.id} style={{ border: '1px solid', padding: 8, borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{i.item?.name || i.catalogItemId}</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Tag>{statusLabel(i)}</Tag>
                {i.connectionStatus !== 'not_required' && i.connectionStatus !== 'connected' && (
                  <LightButton
                    title={t`Conectar`}
                    onClick={() => void connectUserItem(i.id, i.authType === 'oauth' ? 'oauth' : 'api_key').then(() => load())}
                  >
                    {t`Conectar`}
                  </LightButton>
                )}
                {i.connectionStatus === 'connected' && i.authType !== 'none' && (
                  <LightButton
                    title={t`Desconectar`}
                    onClick={() => void patchUserItem(i.id, { enabled: false }).then(() => load())}
                  >
                    {t`Desconectar`}
                  </LightButton>
                )}
                <LightButton
                  title={t`Doctor`}
                  onClick={() => void doctorUserItem(i.id).then((r) => alert(JSON.stringify(r)))}
                >
                  {t`Doctor`}
                </LightButton>
              </div>
            </div>
          ))}
        </div>

        {importOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: 'white', padding: 16, borderRadius: 8, width: 400 }}>
              <h3>{t`Importar desde GitHub`}</h3>
              <StyledSearch value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="https://github.com/owner/repo" />
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <LightButton title={t`Importar`} onClick={() => void handleImport()}>{t`Importar`}</LightButton>
                <LightButton title={t`Cerrar`} onClick={() => setImportOpen(false)}>{t`Cerrar`}</LightButton>
              </div>
            </div>
          </div>
        )}
      </StyledWrap>
    </PageContainer>
  );
};
