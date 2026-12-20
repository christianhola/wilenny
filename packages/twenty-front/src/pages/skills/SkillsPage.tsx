import React from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  IconApi,
  IconApps,
  IconBook,
  IconBuildingSkyscraper,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCloud,
  IconCode,
  IconCreditCard,
  IconDatabase,
  IconFile,
  IconLayout,
  IconMail,
  IconNotes,
  IconColorSwatch,
  IconRobot,
  IconRocket,
  IconSearch,
  IconSettings,
  IconShield,
  IconUsers,
  IconWorld,
  IconX,
} from 'twenty-ui/icon';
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
  getCatalogItem,
  getUserPreferences,
  patchUserPreferences,
  type CatalogItem,
  type CatalogCategory,
  type UserInstalledItem,
  type DoctorResult,
} from '@/catalog/utils/catalogApi';

const CATEGORY_ICONS: Record<string, React.ComponentType<any>> = {
  'Ingeniería': IconSettings,
  'Archivos y documentos': IconFile,
  'Código': IconCode,
  'API': IconApi,
  'Tickets y tareas': IconNotes,
  'Marketing': IconChartBar,
  'Bases de datos': IconDatabase,
  'Servidores y nube': IconCloud,
  'Diseño y multimedia': IconColorSwatch,
  'Sitios web': IconWorld,
  'Contactos y clientes potenciales': IconUsers,
  'Automatización y flujos de trabajo': IconRocket,
  'Finanzas': IconCreditCard,
  'Registros y errores': IconShield,
  'Modelos y agentes de IA': IconRobot,
  'Documentos de referencia': IconBook,
  'Correo electrónico y mensajes': IconMail,
  'Ventas': IconBuildingSkyscraper,
  'Servicios financieros': IconCreditCard,
};

const PROVIDERS = ['Anthropic', 'Vercel', 'Google', 'OpenAI', 'GitHub', 'Comunidad'];

const StyledWrap = styled.div`
  padding: ${themeCssVariables.spacing[4]};
  max-width: 980px;
  margin: 0 auto;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
`;

const StyledSearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledSearchBox = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[2]};
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  padding: 0 ${themeCssVariables.spacing[2]};
  height: 36px;
`;

const StyledSearchInput = styled.input`
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  &::placeholder {
    color: ${themeCssVariables.font.color.light};
  }
`;

const StyledLinkButton = styled.button`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: 0;
  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }
`;

const StyledTabs = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: ${themeCssVariables.background.secondary};
  border-radius: 999px;
  padding: 2px;
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledTab = styled.button<{ active: boolean }>`
  background: ${({ active }) =>
    active ? themeCssVariables.background.tertiary : 'transparent'};
  border: none;
  border-radius: 999px;
  color: ${({ active }) =>
    active
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${({ active }) => (active ? 600 : 400)};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledSection = styled.section`
  margin-bottom: ${themeCssVariables.spacing[5]};
`;

const StyledSectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledSectionTitle = styled.h2`
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: 600;
  margin: 0;
`;

const StyledCard = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[3]};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.primary};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledCardButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[3]};
  width: 100%;
  flex: 1;
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  font-family: inherit;
  padding: 0;
  text-align: left;
`;

const StyledLogo = styled.div`
  width: 48px;
  height: 48px;
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  font-weight: 600;
`;

const StyledLogoImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 6px;
  box-sizing: border-box;
`;

const StyledCardBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledNameRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[1]};
  font-weight: 600;
  font-size: ${themeCssVariables.font.size.md};
`;

const StyledClamp2 = styled.div`
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.35;
`;

const StyledDescription = styled(StyledClamp2)`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: 2px;
`;

const StyledMeta = styled.div`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  margin-top: ${themeCssVariables.spacing['0.5']};
`;

const StyledVerified = styled.span`
  color: ${themeCssVariables.color.blue};
  display: inline-flex;
  align-items: center;
`;

const StyledPillButton = styled.button<{ added?: boolean }>`
  background: ${({ added }) =>
    added ? 'transparent' : themeCssVariables.color.blue};
  border: 1px solid
    ${({ added }) =>
      added ? themeCssVariables.border.color.light : themeCssVariables.color.blue};
  border-radius: 999px;
  color: ${({ added }) =>
    added
      ? themeCssVariables.font.color.secondary
      : themeCssVariables.font.color.inverted};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
  white-space: nowrap;
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const StyledSmallButton = styled.button`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const StyledCategoryRow = styled.button`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[3]};
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[2]} 0;
  text-align: left;
  &:hover {
    background: ${themeCssVariables.background.tertiary};
  }
`;

const StyledCategoryName = styled.span`
  flex: 1;
`;

const StyledCategoryIcon = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: inline-flex;
  height: 28px;
  justify-content: center;
  width: 28px;
`;

const StyledSwitchRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[3]};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledSwitch = styled.button<{ checked: boolean }>`
  background: ${({ checked }) =>
    checked ? themeCssVariables.color.blue : themeCssVariables.background.tertiary};
  border: none;
  border-radius: 999px;
  cursor: pointer;
  height: 24px;
  padding: 2px;
  transition: background 120ms ease;
  width: 42px;
  display: flex;
  align-items: center;
  justify-content: ${({ checked }) => (checked ? 'flex-end' : 'flex-start')};
`;

const StyledSwitchKnob = styled.span`
  background: #fff;
  border-radius: 50%;
  display: block;
  height: 20px;
  width: 20px;
`;

const StyledBadge = styled.span`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  padding: 1px 8px;
`;

const StyledRetiring = styled.span`
  color: ${themeCssVariables.color.orange};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: 600;
`;

const StyledError = styled.div`
  background: ${themeCssVariables.background.danger};
  border: 1px solid ${themeCssVariables.border.color.danger};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.danger};
  font-size: ${themeCssVariables.font.size.sm};
  margin-bottom: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledEmpty = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  padding: ${themeCssVariables.spacing[4]} 0;
`;

const StyledSkeleton = styled.div`
  height: 74px;
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.secondary};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 20px;
`;

const StyledModal = styled.div`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  max-width: 680px;
  width: 100%;
  max-height: 85vh;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[4]};
  box-sizing: border-box;
`;

const StyledModalHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${themeCssVariables.spacing[3]};
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin: ${themeCssVariables.spacing[3]} 0;
`;

const StyledInput = styled.input`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  padding: ${themeCssVariables.spacing[2]};
  width: 100%;
  box-sizing: border-box;
`;

const StyledMarkdown = styled.div`
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.5;
  color: ${themeCssVariables.font.color.secondary};
  word-break: break-word;

  code {
    background: ${themeCssVariables.background.secondary};
    border-radius: 4px;
    padding: 1px 4px;
  }
  pre {
    background: ${themeCssVariables.background.secondary};
    border-radius: 6px;
    overflow-x: auto;
    padding: 12px;
  }
  a {
    color: ${themeCssVariables.color.blue};
  }
`;

const StyledCheckRow = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: ${themeCssVariables.font.size.sm};
  padding: 4px 0;
`;

const statusLabel = (status: string) => {
  if (status === 'connected' || status === 'not_required') return 'Listo';
  if (status === 'expired') return 'Expirado';
  if (status === 'error') return 'Error';
  return 'Sin conectar';
};

const typeLabel = (type: string) => {
  if (type === 'skill') return 'Skill';
  if (type === 'connector') return 'Conector';
  return 'Plugin';
};

const metaLabel = (item: CatalogItem) => {
  const type = typeLabel(item.type);
  const publisher = item.publisherName && item.publisherName !== 'Comunidad'
    ? `De ${item.publisherName}`
    : '';
  return publisher ? `${type} · ${publisher}` : type;
};

const renderMarkdown = (markdown?: string | null) => {
  if (!markdown) return '';
  const html = marked.parse(markdown, { async: false }) as string;
  return DOMPurify.sanitize(html);
};

const ItemRow = ({
  item,
  installed,
  busy,
  onAdd,
  onOpen,
  t,
}: {
  item: CatalogItem;
  installed?: UserInstalledItem;
  busy: boolean;
  onAdd: (item: CatalogItem) => void;
  onOpen: (item: CatalogItem) => void;
  t: any;
}) => (
  <StyledCard>
    <StyledCardButton type="button" onClick={() => onOpen(item)}>
      <StyledLogo>
        {item.iconUrl ? (
          <StyledLogoImage
            src={item.iconUrl}
            alt={item.name}
            onError={(event) => {
              (event.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          item.name.charAt(0).toUpperCase()
        )}
      </StyledLogo>
      <StyledCardBody>
        <StyledNameRow>
          <StyledClamp2>{item.name}</StyledClamp2>
          {item.verified && (
            <StyledVerified title={t`Verified`}>
              <IconCheck size={14} />
            </StyledVerified>
          )}
        </StyledNameRow>
        {item.status !== 'active' && (
          <StyledRetiring>
            [{item.status === 'deprecated' ? 'Deprecated' : 'Retiring'}]
          </StyledRetiring>
        )}
        {item.description && <StyledDescription>{item.description}</StyledDescription>}
        <StyledMeta>
          {metaLabel(item)}
          {item.authType === 'none' ? ` · ${t`Sin login`}` : ` · ${t`Requiere conexión al usar`}`}
        </StyledMeta>
      </StyledCardBody>
    </StyledCardButton>
    {installed ? (
      <StyledPillButton type="button" added onClick={() => onOpen(item)}>
        {t`Agregado`}
      </StyledPillButton>
    ) : (
      <StyledPillButton type="button" disabled={busy} onClick={() => onAdd(item)}>
        {busy ? t`Agregando…` : t`Agregar`}
      </StyledPillButton>
    )}
  </StyledCard>
);

export const SkillsStoreContent = () => {
  const { t } = useLingui();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [tab, setTab] = React.useState<'all' | 'connector' | 'skill'>('all');
  const [provider, setProvider] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [trending, setTrending] = React.useState<CatalogItem[]>([]);
  const [items, setItems] = React.useState<CatalogItem[]>([]);
  const [categories, setCategories] = React.useState<CatalogCategory[]>([]);
  const [installed, setInstalled] = React.useState<UserInstalledItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pendingAddId, setPendingAddId] = React.useState<string | null>(null);
  const [showAllTrending, setShowAllTrending] = React.useState(false);
  const [showAllCategories, setShowAllCategories] = React.useState(false);
  const [showAllInstalled, setShowAllInstalled] = React.useState(false);
  const [showDeviceSkills, setShowDeviceSkills] = React.useState(false);
  const [connectorSuggestions, setConnectorSuggestions] = React.useState(true);
  const [prefBusy, setPrefBusy] = React.useState(false);
  const [detailItem, setDetailItem] = React.useState<CatalogItem | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [apiKey, setApiKey] = React.useState('');
  const [connectBusy, setConnectBusy] = React.useState(false);
  const [doctor, setDoctor] = React.useState<DoctorResult | null>(null);
  const [doctorBusy, setDoctorBusy] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [importUrl, setImportUrl] = React.useState('');
  const [importBusy, setImportBusy] = React.useState(false);
  const [importError, setImportError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadInstalled = React.useCallback(async () => {
    const userItems = await listUserItems();
    setInstalled(userItems);
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const type = tab === 'connector' ? 'connector' : tab === 'skill' ? 'skill' : undefined;
      const [trendingRes, listRes, cats, userItems, prefs] = await Promise.all([
        listCatalogItems({
          type: type || 'all',
          provider: provider || undefined,
          trending: true,
          limit: 12,
        }),
        listCatalogItems({
          q: debouncedQuery || undefined,
          type: type || 'all',
          category: category || undefined,
          provider: provider || undefined,
          limit: 60,
        }),
        listCatalogCategories(),
        listUserItems(),
        getUserPreferences(),
      ]);
      setTrending(trendingRes.items);
      setItems(listRes.items);
      setCategories(cats);
      setInstalled(userItems);
      setConnectorSuggestions(Boolean(prefs.connectorSuggestions));
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, tab, provider, category]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const installedMap = React.useMemo(
    () => new Map<string, UserInstalledItem>(installed.map((i) => [i.catalogItemId, i])),
    [installed],
  );

  const installedSkills = installed.filter((i) => i.item?.type === 'skill');

  const isFiltering = Boolean(debouncedQuery || category || provider || tab === 'connector');

  const openDetail = async (item: CatalogItem) => {
    setDetailItem(item);
    setDetailError(null);
    setDoctor(null);
    setApiKey('');
    setDetailLoading(true);
    try {
      const full = await getCatalogItem(item.slug);
      if (full) setDetailItem(full);
    } catch (e: any) {
      setDetailError(e?.message || 'Error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleInstall = async (item: CatalogItem) => {
    setPendingAddId(item.id);
    setError(null);
    try {
      await installUserItem(item.id);
      await loadInstalled();
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setPendingAddId(null);
    }
  };

  const handleUninstall = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    try {
      await deleteUserItem(installedItem.id);
      await loadInstalled();
      setDetailItem(null);
    } catch (e: any) {
      setDetailError(e?.message || 'Error');
    }
  };

  const handleToggleEnabled = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    try {
      await patchUserItem(installedItem.id, { enabled: !installedItem.enabled });
      await loadInstalled();
    } catch (e: any) {
      setDetailError(e?.message || 'Error');
    }
  };

  const handleConnect = async (item: CatalogItem, method: 'oauth' | 'api_key') => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    if (method === 'api_key' && !apiKey.trim()) {
      setDetailError(t`Escribe la API key para conectar.`);
      return;
    }
    setConnectBusy(true);
    setDetailError(null);
    try {
      const result = await connectUserItem(
        installedItem.id,
        method,
        method === 'api_key' ? apiKey.trim() : undefined,
      );
      if (result.authorizationUrl) {
        window.location.href = result.authorizationUrl;
        return;
      }
      setApiKey('');
      await loadInstalled();
      setDoctor(null);
    } catch (e: any) {
      setDetailError(e?.message || 'Error');
    } finally {
      setConnectBusy(false);
    }
  };

  const handleDoctor = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    setDoctorBusy(true);
    try {
      const result = await doctorUserItem(installedItem.id);
      setDoctor(result);
      await loadInstalled();
    } catch (e: any) {
      setDetailError(e?.message || 'Error');
    } finally {
      setDoctorBusy(false);
    }
  };

  const handleImport = async () => {
    if (!importUrl.trim()) return;
    setImportBusy(true);
    setImportError(null);
    try {
      await importCatalogGithub(importUrl.trim());
      setImportUrl('');
      setImportOpen(false);
      await load();
    } catch (e: any) {
      setImportError(e?.message || 'Error');
    } finally {
      setImportBusy(false);
    }
  };

  const toggleSuggestions = async () => {
    setPrefBusy(true);
    try {
      const next = !connectorSuggestions;
      const result = await patchUserPreferences(next);
      setConnectorSuggestions(Boolean(result.connectorSuggestions));
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setPrefBusy(false);
    }
  };

  const detailInstalled = detailItem ? installedMap.get(detailItem.id) : undefined;

  return (
    <StyledWrap>
      <StyledSearchRow>
        <StyledSearchBox>
          <IconSearch size={16} />
          <StyledSearchInput
            placeholder={t`Buscar plugins`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t`Buscar plugins`}
          />
          {query && (
            <StyledLinkButton type="button" onClick={() => setQuery('')}>
              <IconX size={14} />
            </StyledLinkButton>
          )}
        </StyledSearchBox>
        <StyledLinkButton
          type="button"
          onClick={() => {
            setQuery('');
            setCategory('');
            setProvider('');
          }}
        >
          {t`Cancelar`}
        </StyledLinkButton>
      </StyledSearchRow>

      <StyledTabs role="tablist">
        {(['all', 'connector', 'skill'] as const).map((key) => (
          <StyledTab
            key={key}
            role="tab"
            aria-selected={tab === key}
            active={tab === key}
            type="button"
            onClick={() => setTab(key)}
          >
            {key === 'all' ? t`Todos` : key === 'connector' ? t`Conectores` : t`Skills`}
          </StyledTab>
        ))}
      </StyledTabs>

      {error && <StyledError>{error}</StyledError>}

      {tab === 'skill' && !isFiltering && (
        <>
          <StyledSection>
            <StyledCard>
              <StyledCardButton type="button" onClick={() => setShowDeviceSkills((v) => !v)}>
                <StyledLogo>
                  <IconLayout size={22} />
                </StyledLogo>
                <StyledCardBody>
                  <StyledNameRow>{t`En este dispositivo`}</StyledNameRow>
                  <StyledMeta>
                    {installedSkills.length} {t`skills instaladas`}
                  </StyledMeta>
                </StyledCardBody>
                {showDeviceSkills ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
              </StyledCardButton>
            </StyledCard>
            {showDeviceSkills && (
              installedSkills.length === 0 ? (
                <StyledEmpty>{t`No hay skills instaladas en este dispositivo.`}</StyledEmpty>
              ) : (
                installedSkills.map((i) => (
                  <StyledCard key={i.id}>
                    <StyledCardButton
                      type="button"
                      onClick={() => i.item && void openDetail(i.item)}
                    >
                      <StyledLogo>
                        {i.item?.iconUrl ? (
                          <StyledLogoImage src={i.item.iconUrl} alt={i.item.name} />
                        ) : (
                          (i.item?.name ?? 'S').charAt(0).toUpperCase()
                        )}
                      </StyledLogo>
                      <StyledCardBody>
                        <StyledNameRow>
                          <StyledClamp2>{i.item?.name ?? i.catalogItemId}</StyledClamp2>
                          {i.item?.verified && (
                            <StyledVerified>
                              <IconCheck size={14} />
                            </StyledVerified>
                          )}
                        </StyledNameRow>
                        <StyledMeta>{i.item ? metaLabel(i.item) : ''}</StyledMeta>
                      </StyledCardBody>
                      <IconChevronRight size={16} />
                    </StyledCardButton>
                  </StyledCard>
                ))
              )
            )}
          </StyledSection>

          <StyledSection>
            <StyledSectionTitle>{t`Sugerencias de conectores`}</StyledSectionTitle>
            <StyledSwitchRow>
              <StyledCardBody>
                <div style={{ fontWeight: 600 }}>{t`Mostrar sugerencias de conectores`}</div>
                <StyledMeta>
                  {t`Cuando una skill necesita un conector, se muestra un aviso para conectarlo.`}
                </StyledMeta>
              </StyledCardBody>
              <StyledSwitch
                type="button"
                role="switch"
                aria-checked={connectorSuggestions}
                aria-label={t`Sugerencias de conectores`}
                checked={connectorSuggestions}
                disabled={prefBusy}
                onClick={() => void toggleSuggestions()}
              >
                <StyledSwitchKnob />
              </StyledSwitch>
            </StyledSwitchRow>
          </StyledSection>

          <StyledSection>
            <StyledSectionHeader>
              <StyledSectionTitle>{t`Tus plugins`}</StyledSectionTitle>
              {installed.length > 0 && (
                <StyledLinkButton
                  type="button"
                  onClick={() => setShowAllInstalled((v) => !v)}
                >
                  {showAllInstalled ? t`Ver menos` : t`Ver todo >`}
                </StyledLinkButton>
              )}
            </StyledSectionHeader>
            {installed.length === 0 && <StyledEmpty>{t`Sin instalados.`}</StyledEmpty>}
            {(showAllInstalled ? installed : installed.slice(0, 5)).map((i) => (
              <StyledCard key={i.id}>
                <StyledCardButton
                  type="button"
                  onClick={() => i.item && void openDetail(i.item)}
                >
                  <StyledLogo>
                    {i.item?.iconUrl ? (
                      <StyledLogoImage src={i.item.iconUrl} alt={i.item.name} />
                    ) : (
                      (i.item?.name ?? 'P').charAt(0).toUpperCase()
                    )}
                  </StyledLogo>
                  <StyledCardBody>
                    <StyledNameRow>
                      <StyledClamp2>{i.item?.name ?? i.catalogItemId}</StyledClamp2>
                      {i.item?.verified && (
                        <StyledVerified>
                          <IconCheck size={14} />
                        </StyledVerified>
                      )}
                    </StyledNameRow>
                    <StyledMeta>
                      {i.item ? metaLabel(i.item) : ''} · {statusLabel(i.connectionStatus)}
                    </StyledMeta>
                  </StyledCardBody>
                  <IconChevronRight size={16} />
                </StyledCardButton>
              </StyledCard>
            ))}
          </StyledSection>
        </>
      )}

      {!isFiltering && tab === 'all' && (
        <>
          <StyledSection>
            <StyledSectionHeader>
              <StyledSectionTitle>{t`En tendencia`}</StyledSectionTitle>
              <StyledLinkButton
                type="button"
                onClick={() => setShowAllTrending((v) => !v)}
              >
                {showAllTrending ? t`Ver menos` : t`Ver todo >`}
              </StyledLinkButton>
            </StyledSectionHeader>
            {loading && (
              <>
                <StyledSkeleton />
                <StyledSkeleton />
                <StyledSkeleton />
              </>
            )}
            {!loading && trending.length === 0 && (
              <StyledEmpty>{t`Sin resultados.`}</StyledEmpty>
            )}
            {(showAllTrending ? trending : trending.slice(0, 4)).map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                installed={installedMap.get(item.id)}
                busy={pendingAddId === item.id}
                onAdd={(v) => void handleInstall(v)}
                onOpen={(v) => void openDetail(v)}
                t={t}
              />
            ))}
          </StyledSection>

          <StyledSection>
            <StyledSectionHeader>
              <StyledSectionTitle>{t`Categorías`}</StyledSectionTitle>
              <StyledLinkButton
                type="button"
                onClick={() => setShowAllCategories((v) => !v)}
              >
                {showAllCategories ? t`Ver menos` : t`Ver todo >`}
              </StyledLinkButton>
            </StyledSectionHeader>
            {(showAllCategories ? categories : categories.slice(0, 8)).map((c) => {
              const Icon = CATEGORY_ICONS[c.name] ?? IconApps;
              return (
                <StyledCategoryRow
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.name)}
                >
                  <StyledCategoryIcon>
                    <Icon size={16} />
                  </StyledCategoryIcon>
                  <StyledCategoryName>{c.name}</StyledCategoryName>
                  <StyledBadge>{c.count}</StyledBadge>
                  <IconChevronRight size={16} />
                </StyledCategoryRow>
              );
            })}
          </StyledSection>

          {installed.length > 0 && (
            <StyledSection>
              <StyledSectionHeader>
                <StyledSectionTitle>{t`Tus plugins`}</StyledSectionTitle>
                <StyledLinkButton
                  type="button"
                  onClick={() => setShowAllInstalled((v) => !v)}
                >
                  {showAllInstalled ? t`Ver menos` : t`Ver todo >`}
                </StyledLinkButton>
              </StyledSectionHeader>
              {(showAllInstalled ? installed : installed.slice(0, 5)).map((i) => (
                <StyledCard key={i.id}>
                  <StyledCardButton
                    type="button"
                    onClick={() => i.item && void openDetail(i.item)}
                  >
                    <StyledLogo>
                      {i.item?.iconUrl ? (
                        <StyledLogoImage src={i.item.iconUrl} alt={i.item.name} />
                      ) : (
                        (i.item?.name ?? 'P').charAt(0).toUpperCase()
                      )}
                    </StyledLogo>
                    <StyledCardBody>
                      <StyledNameRow>
                        <StyledClamp2>{i.item?.name ?? i.catalogItemId}</StyledClamp2>
                        {i.item?.verified && (
                          <StyledVerified>
                            <IconCheck size={14} />
                          </StyledVerified>
                        )}
                      </StyledNameRow>
                      <StyledMeta>
                        {i.item ? metaLabel(i.item) : ''} · {statusLabel(i.connectionStatus)}
                      </StyledMeta>
                    </StyledCardBody>
                    <IconChevronRight size={16} />
                  </StyledCardButton>
                </StyledCard>
              ))}
            </StyledSection>
          )}
        </>
      )}

      {isFiltering && (
        <StyledSection>
          <StyledSectionHeader>
            <StyledSectionTitle>
              {category
                ? category
                : debouncedQuery
                  ? `${t`Resultados`}: “${debouncedQuery}”`
                  : tab === 'connector'
                    ? t`Conectores`
                    : t`Resultados`}
            </StyledSectionTitle>
            <StyledLinkButton
              type="button"
              onClick={() => {
                setCategory('');
                setProvider('');
                setQuery('');
              }}
            >
              {t`Limpiar`}
            </StyledLinkButton>
          </StyledSectionHeader>
          {tab !== 'connector' && (
            <StyledActions>
              {PROVIDERS.map((p) => (
                <StyledSmallButton
                  key={p}
                  type="button"
                  onClick={() => setProvider(provider === p ? '' : p)}
                >
                  {provider === p ? `✓ ${p}` : p}
                </StyledSmallButton>
              ))}
            </StyledActions>
          )}
          {loading && (
            <>
              <StyledSkeleton />
              <StyledSkeleton />
              <StyledSkeleton />
            </>
          )}
          {!loading && items.length === 0 && <StyledEmpty>{t`Sin resultados.`}</StyledEmpty>}
          {!loading &&
            items.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                installed={installedMap.get(item.id)}
                busy={pendingAddId === item.id}
                onAdd={(v) => void handleInstall(v)}
                onOpen={(v) => void openDetail(v)}
                t={t}
              />
            ))}
        </StyledSection>
      )}

      <div style={{ marginTop: 24, display: 'flex', gap: 8 }}>
        <StyledSmallButton type="button" onClick={() => setImportOpen(true)}>
          {t`Importar desde GitHub`}
        </StyledSmallButton>
      </div>

      {detailItem && (
        <StyledOverlay onClick={() => setDetailItem(null)}>
          <StyledModal onClick={(e) => e.stopPropagation()}>
            <StyledModalHeader>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <StyledLogo>
                  {detailItem.iconUrl ? (
                    <StyledLogoImage src={detailItem.iconUrl} alt={detailItem.name} />
                  ) : (
                    detailItem.name.charAt(0).toUpperCase()
                  )}
                </StyledLogo>
                <div>
                  <StyledNameRow>
                    {detailItem.name}
                    {detailItem.verified && (
                      <StyledVerified>
                        <IconCheck size={14} />
                      </StyledVerified>
                    )}
                  </StyledNameRow>
                  <StyledMeta>{metaLabel(detailItem)}</StyledMeta>
                </div>
              </div>
              <StyledLinkButton type="button" onClick={() => setDetailItem(null)}>
                <IconX size={16} />
              </StyledLinkButton>
            </StyledModalHeader>
            {detailLoading && <StyledEmpty>{t`Cargando…`}</StyledEmpty>}
            {detailError && <StyledError>{detailError}</StyledError>}
            {detailItem.description && <p>{detailItem.description}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StyledBadge>{typeLabel(detailItem.type)}</StyledBadge>
              <StyledBadge>
                {detailItem.authType === 'none' ? t`Sin login` : t`Requiere conexión al usar`}
              </StyledBadge>
              {detailItem.category && <StyledBadge>{detailItem.category}</StyledBadge>}
              {detailItem.status !== 'active' && (
                <StyledRetiring>[{detailItem.status}]</StyledRetiring>
              )}
            </div>

            {detailItem.installCommand && (
              <StyledMeta style={{ marginTop: 12 }}>
                {detailItem.installCommand}
              </StyledMeta>
            )}

            <StyledActions>
              {!detailInstalled ? (
                <StyledPillButton
                  type="button"
                  disabled={pendingAddId === detailItem.id}
                  onClick={() => void handleInstall(detailItem)}
                >
                  {pendingAddId === detailItem.id ? t`Agregando…` : t`Agregar`}
                </StyledPillButton>
              ) : (
                <>
                  <StyledPillButton type="button" added>
                    {t`Agregado`}
                  </StyledPillButton>
                  <StyledSmallButton
                    type="button"
                    onClick={() => void handleToggleEnabled(detailItem)}
                  >
                    {detailInstalled.enabled ? t`Desactivar` : t`Activar`}
                  </StyledSmallButton>
                  <StyledSmallButton
                    type="button"
                    onClick={() => void handleDoctor(detailItem)}
                    disabled={doctorBusy}
                  >
                    {doctorBusy ? t`Comprobando…` : t`Doctor`}
                  </StyledSmallButton>
                  <StyledSmallButton
                    type="button"
                    onClick={() => void handleUninstall(detailItem)}
                  >
                    {t`Desinstalar`}
                  </StyledSmallButton>
                </>
              )}
            </StyledActions>

            {detailInstalled && detailItem.authType !== 'none' && (
              <StyledSection>
                <StyledSectionTitle>{t`Conexión`}</StyledSectionTitle>
                <StyledMeta>
                  {t`Estado`}: {statusLabel(detailInstalled.connectionStatus)}
                </StyledMeta>
                {detailInstalled.connectionStatus !== 'connected' && (
                  <>
                    {detailItem.authType === 'oauth' ? (
                      <StyledPillButton
                        type="button"
                        disabled={connectBusy}
                        onClick={() => void handleConnect(detailItem, 'oauth')}
                        style={{ marginTop: 8 }}
                      >
                        {connectBusy ? t`Conectando…` : t`Conectar con OAuth`}
                      </StyledPillButton>
                    ) : (
                      <div style={{ marginTop: 8 }}>
                        <StyledInput
                          type="password"
                          placeholder={t`API key`}
                          value={apiKey}
                          onChange={(e) => setApiKey(e.target.value)}
                        />
                        <StyledPillButton
                          type="button"
                          disabled={connectBusy || !apiKey.trim()}
                          onClick={() => void handleConnect(detailItem, 'api_key')}
                          style={{ marginTop: 8 }}
                        >
                          {connectBusy ? t`Conectando…` : t`Conectar`}
                        </StyledPillButton>
                      </div>
                    )}
                  </>
                )}
              </StyledSection>
            )}

            {detailInstalled &&
              detailItem.commitSha &&
              detailInstalled.installedCommitSha &&
              detailInstalled.installedCommitSha !== detailItem.commitSha && (
                <StyledError>
                  {t`Hay una versión nueva disponible.`}{' '}
                  <StyledLinkButton
                    type="button"
                    onClick={() => void handleInstall(detailItem)}
                  >
                    {t`Actualizar`}
                  </StyledLinkButton>
                </StyledError>
              )}

            {doctor && (
              <StyledSection>
                <StyledSectionTitle>{t`Diagnóstico`}</StyledSectionTitle>
                {doctor.checks.map((check) => (
                  <StyledCheckRow key={check.name}>
                    <span>{check.name}</span>
                    <span>
                      {check.ok ? '✓' : '✗'} {check.detail ?? ''}
                    </span>
                  </StyledCheckRow>
                ))}
              </StyledSection>
            )}

            {detailItem.rawMarkdown && (
              <StyledMarkdown
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(detailItem.rawMarkdown),
                }}
              />
            )}
          </StyledModal>
        </StyledOverlay>
      )}

      {importOpen && (
        <StyledOverlay onClick={() => setImportOpen(false)}>
          <StyledModal onClick={(e) => e.stopPropagation()}>
            <StyledModalHeader>
              <StyledSectionTitle>{t`Importar desde GitHub`}</StyledSectionTitle>
              <StyledLinkButton type="button" onClick={() => setImportOpen(false)}>
                <IconX size={16} />
              </StyledLinkButton>
            </StyledModalHeader>
            {importError && <StyledError>{importError}</StyledError>}
            <StyledInput
              placeholder="https://github.com/owner/repo"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
            />
            <StyledActions>
              <StyledPillButton
                type="button"
                disabled={importBusy || !importUrl.trim()}
                onClick={() => void handleImport()}
              >
                {importBusy ? t`Importando…` : t`Importar`}
              </StyledPillButton>
              <StyledSmallButton type="button" onClick={() => setImportOpen(false)}>
                {t`Cerrar`}
              </StyledSmallButton>
            </StyledActions>
          </StyledModal>
        </StyledOverlay>
      )}
    </StyledWrap>
  );
};

export const SkillsPage = () => {
  const { t } = useLingui();
  return (
    <PageContainer>
      <PageTitle title={t`Skills & Plugins`} />
      <SkillsStoreContent />
    </PageContainer>
  );
};
