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
  IconColorSwatch,
  IconCreditCard,
  IconDatabase,
  IconFile,
  IconLayout,
  IconMail,
  IconNotes,
  IconPlus,
  IconRobot,
  IconRocket,
  IconSearch,
  IconSettings,
  IconShield,
  IconStar,
  IconUsers,
  IconWorld,
  IconX,
} from 'twenty-ui/icon';
import { PageContainer } from '@/ui/layout/page/components/PageContainer';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import {
  listCatalogItems,
  listCatalogCategories,
  listCatalogProviders,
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
  type CatalogProvider,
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

type TabKey = 'all' | 'skill' | 'plugin' | 'connector';
type SortKey = 'popular' | 'recent' | 'name';

const PAGE_SIZE = 24;

const StyledWrap = styled.div`
  padding: ${themeCssVariables.spacing[4]};
  max-width: 1040px;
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
  border-radius: 999px;
  padding: 0 ${themeCssVariables.spacing[3]};
  height: 40px;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.secondary};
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
  display: inline-flex;
  align-items: center;
  gap: 4px;
  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }
`;

const StyledHeaderRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledTabs = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: ${themeCssVariables.background.secondary};
  border-radius: 999px;
  padding: 3px;
`;

const StyledTab = styled.button<{ active: boolean }>`
  background: ${({ active }) =>
    active ? themeCssVariables.background.tertiary : 'transparent'};
  border: 1px solid
    ${({ active }) =>
      active ? themeCssVariables.border.color.light : 'transparent'};
  border-radius: 999px;
  color: ${({ active }) =>
    active
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${({ active }) => (active ? 600 : 400)};
  padding: 5px 14px;
`;

const StyledSelect = styled.select`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  height: 32px;
  padding: 0 12px;
`;

const StyledSection = styled.section`
  margin-bottom: ${themeCssVariables.spacing[5]};
`;

const StyledSectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledSectionTitle = styled.h2`
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: 600;
  margin: 0;
`;

const StyledListCard = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  background: ${themeCssVariables.background.secondary};
  overflow: hidden;
`;

const StyledListItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[3]};
  padding: 12px 14px;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  &:last-child {
    border-bottom: none;
  }
`;

const StyledCardButton = styled.button`
  display: flex;
  align-items: flex-start;
  gap: ${themeCssVariables.spacing[3]};
  width: 100%;
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  font-family: inherit;
  padding: 0;
  text-align: left;
`;

const StyledLogo = styled.div`
  width: 44px;
  height: 44px;
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.tertiary};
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
  padding: 5px;
  box-sizing: border-box;
`;

const StyledCardBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledNameRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-weight: 600;
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.3;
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
  margin-top: 4px;
  word-break: break-word;
`;

const StyledSourceLink = styled.a`
  color: ${themeCssVariables.color.blue};
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
`;

const StyledVerified = styled.span`
  color: ${themeCssVariables.color.blue};
  display: inline-flex;
  align-items: center;
`;

const StyledCardBadge = styled.span<{ accent?: boolean }>`
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${({ accent }) =>
    accent ? themeCssVariables.color.orange : themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: 500;
  padding: 1px 7px;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 3px;
`;

const StyledAddPill = styled.button`
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 500;
  padding: 6px 14px;
  white-space: nowrap;
  &:hover {
    border-color: ${themeCssVariables.border.color.medium};
  }
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const StyledIconAction = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 50%;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  width: 32px;
  &:hover {
    background: ${themeCssVariables.background.tertiary};
  }
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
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
  padding: 6px 14px;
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
  padding: 5px 10px;
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const StyledChip = styled.button<{ active: boolean }>`
  background: ${({ active }) =>
    active ? themeCssVariables.background.tertiary : 'transparent'};
  border: 1px solid
    ${({ active }) =>
      active ? themeCssVariables.color.blue : themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${({ active }) =>
    active
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.secondary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  padding: 4px 10px;
`;

const StyledChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 10px;
`;

const StyledGridCard = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 14px;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  background: ${themeCssVariables.background.secondary};
  min-width: 0;
  &:hover {
    border-color: ${themeCssVariables.border.color.medium};
  }
`;

const StyledLoadMore = styled.button`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: block;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 500;
  margin: ${themeCssVariables.spacing[3]} auto 0;
  padding: 8px 18px;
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
  padding: 10px 14px;
  text-align: left;
  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: ${themeCssVariables.background.tertiary};
  }
`;

const StyledCategoryName = styled.span`
  flex: 1;
`;

const StyledCategoryIcon = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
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
  height: 86px;
  border-radius: ${themeCssVariables.border.radius.lg};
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

const tabLabel = (tab: TabKey) => {
  if (tab === 'skill') return 'Skills';
  if (tab === 'plugin') return 'Plugins';
  if (tab === 'connector') return 'Conectores';
  return 'Todos';
};

const compact = (value: number) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return String(value);
};

const metaLabel = (item: CatalogItem) => {
  const type = typeLabel(item.type);
  const publisher =
    item.publisherName && item.publisherName !== 'Comunidad'
      ? `De ${item.publisherName}`
      : '';
  return publisher ? `${type} · ${publisher}` : type;
};

const renderMarkdown = (markdown?: string | null) => {
  if (!markdown) return '';
  const html = marked.parse(markdown, { async: false }) as string;
  return DOMPurify.sanitize(html);
};

const ItemLogo = ({ item }: { item: CatalogItem }) => (
  <StyledLogo>
    {item.iconUrl ? (
      <StyledLogoImage
        src={item.iconUrl}
        alt={item.name}
        loading="lazy"
        onError={(event) => {
          (event.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
    ) : (
      item.name.charAt(0).toUpperCase()
    )}
  </StyledLogo>
);

const ItemRow = ({
  item,
  installed,
  busy,
  rank,
  onAdd,
  onOpen,
  t,
}: {
  item: CatalogItem;
  installed?: UserInstalledItem;
  busy: boolean;
  rank?: number;
  onAdd: (item: CatalogItem) => void;
  onOpen: (item: CatalogItem) => void;
  t: any;
}) => {
  const starsBadge =
    item.type !== 'connector' && item.starsCount > 0 ? (
      <StyledCardBadge>
        <IconStar size={10} /> {compact(item.starsCount)}
      </StyledCardBadge>
    ) : null;
  return (
    <StyledListItem>
      <StyledCardButton type="button" onClick={() => onOpen(item)}>
        <ItemLogo item={item} />
        <StyledCardBody>
          <StyledNameRow>
            <StyledClamp2>{item.name}</StyledClamp2>
            {item.verified && (
              <StyledVerified title={t`Verified`}>
                <IconCheck size={14} />
              </StyledVerified>
            )}
            {rank !== undefined && rank < 3 && (
              <StyledCardBadge accent>#{rank + 1} popular</StyledCardBadge>
            )}
            {starsBadge}
          </StyledNameRow>
          {item.status !== 'active' && (
            <StyledRetiring>
              [{item.status === 'deprecated' ? 'Deprecated' : 'Retiring'}]
            </StyledRetiring>
          )}
          {item.description && (
            <StyledDescription>{item.description}</StyledDescription>
          )}
          <StyledMeta>{metaLabel(item)}</StyledMeta>
        </StyledCardBody>
      </StyledCardButton>
      {installed ? (
        <StyledIconAction
          type="button"
          aria-label={t`Configurar`}
          title={t`Configurar`}
          onClick={() => onOpen(item)}
        >
          <IconSettings size={15} />
        </StyledIconAction>
      ) : (
        <StyledAddPill type="button" disabled={busy} onClick={() => onAdd(item)}>
          {busy ? t`Agregando…` : t`Agregar`}
        </StyledAddPill>
      )}
    </StyledListItem>
  );
};

const GridItemCard = ({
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
  <StyledGridCard>
    <StyledCardButton type="button" onClick={() => onOpen(item)}>
      <ItemLogo item={item} />
      <StyledCardBody>
        <StyledNameRow>
          <span>{item.name}</span>
          {item.verified && (
            <StyledVerified title={t`Verified`}>
              <IconCheck size={14} />
            </StyledVerified>
          )}
          {item.type !== 'connector' && item.starsCount > 0 && (
            <StyledCardBadge>
              <IconStar size={10} /> {compact(item.starsCount)}
            </StyledCardBadge>
          )}
        </StyledNameRow>
        {item.status !== 'active' && (
          <StyledRetiring>
            [{item.status === 'deprecated' ? 'Deprecated' : 'Retiring'}]
          </StyledRetiring>
        )}
        {item.description && (
          <StyledDescription>{item.description}</StyledDescription>
        )}
        <StyledMeta>{metaLabel(item)}</StyledMeta>
      </StyledCardBody>
    </StyledCardButton>
    {installed ? (
      <StyledIconAction
        type="button"
        aria-label={t`Configurar`}
        title={t`Configurar`}
        onClick={() => onOpen(item)}
      >
        <IconSettings size={15} />
      </StyledIconAction>
    ) : (
      <StyledIconAction
        type="button"
        aria-label={t`Agregar`}
        title={t`Agregar`}
        disabled={busy}
        onClick={() => onAdd(item)}
      >
        {busy ? <span style={{ fontSize: 11 }}>…</span> : <IconPlus size={16} />}
      </StyledIconAction>
    )}
  </StyledGridCard>
);

export const SkillsStoreContent = () => {
  const { t } = useLingui();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [tab, setTab] = React.useState<TabKey>('all');
  const [sort, setSort] = React.useState<SortKey>('popular');
  const [provider, setProvider] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [trending, setTrending] = React.useState<CatalogItem[]>([]);
  const [items, setItems] = React.useState<CatalogItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [providers, setProviders] = React.useState<CatalogProvider[]>([]);
  const [categories, setCategories] = React.useState<CatalogCategory[]>([]);
  const [installed, setInstalled] = React.useState<UserInstalledItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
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

  const listParams = React.useCallback(
    (targetPage: number): Record<string, string | number | boolean> => ({
      ...(debouncedQuery ? { q: debouncedQuery } : {}),
      type: tab === 'all' ? 'all' : tab,
      ...(category ? { category } : {}),
      ...(provider ? { provider } : {}),
      sort,
      page: targetPage,
      limit: PAGE_SIZE,
    }),
    [debouncedQuery, tab, category, provider, sort],
  );

  const loadInstalled = React.useCallback(async () => {
    const userItems = await listUserItems();
    setInstalled(userItems);
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [trendingRes, listRes, cats, userItems, prefs, providerRows] =
        await Promise.all([
          listCatalogItems({
            type: tab === 'all' ? 'all' : tab,
            ...(provider ? { provider } : {}),
            trending: true,
            limit: 12,
          }),
          listCatalogItems(listParams(1)),
          listCatalogCategories(),
          listUserItems(),
          getUserPreferences(),
          listCatalogProviders(),
        ]);
      setTrending(trendingRes.items);
      setItems(listRes.items);
      setTotal(listRes.total);
      setPage(1);
      setCategories(cats);
      setInstalled(userItems);
      setProviders(providerRows);
      setConnectorSuggestions(Boolean(prefs.connectorSuggestions));
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setLoading(false);
    }
  }, [tab, provider, listParams]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const loadMore = async () => {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    setError(null);
    try {
      const nextPage = page + 1;
      const res = await listCatalogItems(listParams(nextPage));
      setItems((previous) => {
        const seen = new Set(previous.map((entry) => entry.id));
        return [...previous, ...res.items.filter((entry) => !seen.has(entry.id))];
      });
      setPage(nextPage);
      setTotal(res.total);
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setLoadingMore(false);
    }
  };

  const installedMap = React.useMemo(
    () => new Map<string, UserInstalledItem>(installed.map((i) => [i.catalogItemId, i])),
    [installed],
  );

  const installedSkills = installed.filter((i) => i.item?.type === 'skill');

  const isFiltering = Boolean(
    debouncedQuery || category || provider || tab === 'connector',
  );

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

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setProvider('');
  };

  const exploreTitle = category
    ? category
    : debouncedQuery
      ? `${t`Resultados`}: “${debouncedQuery}”`
      : tab === 'all'
        ? t`Explorar el catálogo`
        : tab === 'connector'
          ? t`Conectores`
          : tab === 'skill'
            ? t`Skills`
            : t`Plugins`;

  const visibleProviders = provider
    ? [
        ...providers.filter((p) => p.provider === provider),
        ...providers.filter((p) => p.provider !== provider).slice(0, 11),
      ]
    : providers.slice(0, 12);

  return (
    <StyledWrap>
      <StyledSearchRow>
        <StyledSearchBox>
          <IconSearch size={16} />
          <StyledSearchInput
            placeholder={t`Buscar plugins, skills o conectores`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t`Buscar plugins, skills o conectores`}
          />
          {query && (
            <StyledLinkButton type="button" onClick={() => setQuery('')}>
              <IconX size={14} />
            </StyledLinkButton>
          )}
        </StyledSearchBox>
        <StyledLinkButton type="button" onClick={clearFilters}>
          {t`Cancelar`}
        </StyledLinkButton>
      </StyledSearchRow>

      <StyledHeaderRow>
        <StyledTabs role="tablist">
          {(['all', 'skill', 'plugin', 'connector'] as const).map((key) => (
            <StyledTab
              key={key}
              role="tab"
              aria-selected={tab === key}
              active={tab === key}
              type="button"
              onClick={() => setTab(key)}
            >
              {tabLabel(key)}
            </StyledTab>
          ))}
        </StyledTabs>
        {tab !== 'connector' && (
          <StyledSelect
            aria-label={t`Ordenar por`}
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            style={{ marginLeft: 'auto' }}
          >
            <option value="popular">{t`Más populares`}</option>
            <option value="recent">{t`Recientes`}</option>
            <option value="name">{t`Nombre`}</option>
          </StyledSelect>
        )}
      </StyledHeaderRow>

      {error && <StyledError>{error}</StyledError>}

      {tab === 'skill' && !isFiltering && (
        <>
          <StyledSection>
            <StyledListCard>
              <StyledListItem>
                <StyledCardButton
                  type="button"
                  onClick={() => setShowDeviceSkills((v) => !v)}
                >
                  <StyledLogo>
                    <IconLayout size={22} />
                  </StyledLogo>
                  <StyledCardBody>
                    <StyledNameRow>{t`En este dispositivo`}</StyledNameRow>
                    <StyledMeta>
                      {installedSkills.length} {t`skills instaladas`}
                    </StyledMeta>
                  </StyledCardBody>
                  {showDeviceSkills ? (
                    <IconChevronDown size={16} />
                  ) : (
                    <IconChevronRight size={16} />
                  )}
                </StyledCardButton>
              </StyledListItem>
              {showDeviceSkills && (
                <StyledListItem>
                  {installedSkills.length === 0 ? (
                    <StyledEmpty>
                      {t`No hay skills instaladas en este dispositivo.`}
                    </StyledEmpty>
                  ) : (
                    <div style={{ width: '100%' }}>
                      {installedSkills.map((i) => (
                        <div key={i.id} style={{ marginBottom: 6 }}>
                          <StyledLinkButton
                            type="button"
                            onClick={() => i.item && void openDetail(i.item)}
                          >
                            {i.item?.name ?? i.catalogItemId}
                          </StyledLinkButton>
                        </div>
                      ))}
                    </div>
                  )}
                </StyledListItem>
              )}
            </StyledListCard>
          </StyledSection>

          <StyledSection>
            <StyledSectionTitle>{t`Sugerencias de conectores`}</StyledSectionTitle>
            <StyledSwitchRow>
              <StyledCardBody>
                <div style={{ fontWeight: 600 }}>
                  {t`Mostrar sugerencias de conectores`}
                </div>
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
            {installed.length === 0 ? (
              <StyledEmpty>{t`Sin instalados.`}</StyledEmpty>
            ) : (
              <StyledListCard>
                {(showAllInstalled ? installed : installed.slice(0, 5)).map((i) => (
                  <StyledListItem key={i.id}>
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
                  </StyledListItem>
                ))}
              </StyledListCard>
            )}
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
            {!loading && trending.length > 0 && (
              <StyledListCard>
                {(showAllTrending ? trending : trending.slice(0, 4)).map((item, index) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    installed={installedMap.get(item.id)}
                    busy={pendingAddId === item.id}
                    rank={index}
                    onAdd={(v) => void handleInstall(v)}
                    onOpen={(v) => void openDetail(v)}
                    t={t}
                  />
                ))}
              </StyledListCard>
            )}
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
            <StyledListCard>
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
            </StyledListCard>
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
              <StyledListCard>
                {(showAllInstalled ? installed : installed.slice(0, 5)).map((i) => (
                  <StyledListItem key={i.id}>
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
                  </StyledListItem>
                ))}
              </StyledListCard>
            </StyledSection>
          )}
        </>
      )}

      <StyledSection>
        <StyledSectionHeader>
          <div>
            <StyledSectionTitle>{exploreTitle}</StyledSectionTitle>
            {!loading && (
              <StyledMeta>
                {items.length} {t`de`} {total} {t`resultados`}
              </StyledMeta>
            )}
          </div>
          {(category || debouncedQuery || provider) && (
            <StyledLinkButton type="button" onClick={clearFilters}>
              {t`Limpiar`}
            </StyledLinkButton>
          )}
        </StyledSectionHeader>

        {tab !== 'connector' && visibleProviders.length > 0 && (
          <StyledChips>
            {visibleProviders.map((row) => (
              <StyledChip
                key={row.provider}
                type="button"
                active={provider === row.provider}
                onClick={() =>
                  setProvider(provider === row.provider ? '' : row.provider)
                }
              >
                {row.provider}
                {row.count > 0 ? ` · ${row.count}` : ''}
              </StyledChip>
            ))}
          </StyledChips>
        )}

        {loading && (
          <>
            <StyledSkeleton />
            <StyledSkeleton />
            <StyledSkeleton />
          </>
        )}
        {!loading && items.length === 0 && (
          <StyledEmpty>{t`Sin resultados.`}</StyledEmpty>
        )}
        {!loading && items.length > 0 && (
          <StyledGrid>
            {items.map((item) => (
              <GridItemCard
                key={item.id}
                item={item}
                installed={installedMap.get(item.id)}
                busy={pendingAddId === item.id}
                onAdd={(v) => void handleInstall(v)}
                onOpen={(v) => void openDetail(v)}
                t={t}
              />
            ))}
          </StyledGrid>
        )}
        {!loading && items.length < total && (
          <StyledLoadMore
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMore()}
          >
            {loadingMore ? t`Cargando…` : `${t`Cargar más`} (${total - items.length})`}
          </StyledLoadMore>
        )}
      </StyledSection>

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
                <ItemLogo item={detailItem} />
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
                {detailItem.authType === 'none'
                  ? t`Sin login`
                  : t`Requiere conexión al usar`}
              </StyledBadge>
              {detailItem.category && <StyledBadge>{detailItem.category}</StyledBadge>}
              {detailItem.manifestJson?.directory && (
                <StyledBadge>
                  {detailItem.manifestJson.directory === 'skillforagents'
                    ? 'SkillForAgents'
                    : 'SkillsLLM'}
                </StyledBadge>
              )}
              {detailItem.manifestJson?.securityStatus && (
                <StyledBadge>
                  Security {detailItem.manifestJson.securityStatus}
                </StyledBadge>
              )}
              {detailItem.starsCount > 0 && (
                <StyledBadge>
                  <IconStar size={10} /> {compact(detailItem.starsCount)}
                </StyledBadge>
              )}
              {detailItem.status !== 'active' && (
                <StyledRetiring>[{detailItem.status}]</StyledRetiring>
              )}
            </div>

            {detailItem.sourceRepo && (
              <StyledMeta style={{ marginTop: 12 }}>
                <StyledSourceLink
                  href={`https://github.com/${detailItem.sourceRepo}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  github.com/{detailItem.sourceRepo}
                </StyledSourceLink>
                {detailItem.sourcePath ? ` · ${detailItem.sourcePath}` : ''}
              </StyledMeta>
            )}

            {Array.isArray(detailItem.manifestJson?.directoryListings) &&
              detailItem.manifestJson.directoryListings.map((listing: any) => (
                <StyledMeta key={listing.directoryUrl}>
                  {listing.name} MCP ·{' '}
                  <StyledSourceLink
                    href={listing.directoryUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {listing.installCommand || listing.repository}
                  </StyledSourceLink>
                </StyledMeta>
              ))}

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
