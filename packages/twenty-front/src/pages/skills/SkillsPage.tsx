import React from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';
import { MOBILE_NAVIGATION_BAR_CLEARANCE } from '@/navigation/constants/MobileNavigationBarClearance';
import { PageContainer } from '@/ui/layout/page/components/PageContainer';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import {
  CatalogApiError,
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
import {
  KeylineBarChartIcon,
  KeylineBinIcon,
  KeylineBookmarkIcon,
  KeylineChevronDownIcon,
  KeylineChevronRightIcon,
  KeylineCircleCheckIcon,
  KeylineCircleXIcon,
  KeylineCodeIcon,
  KeylineCreditCardIcon,
  KeylineDatabaseIcon,
  KeylineFileTextIcon,
  KeylineGitBranchIcon,
  KeylineGlobeIcon,
  KeylineHandbagIcon,
  KeylineImageIcon,
  KeylineListCheckIcon,
  KeylineListSortIcon,
  KeylineLockIcon,
  KeylineMailIcon,
  KeylineMessageIcon,
  KeylinePlusIcon,
  KeylineRefreshCwIcon,
  KeylineRouteIcon,
  KeylineSearchIcon,
  KeylineServerIcon,
  KeylineSettingsIcon,
  KeylineShapesIcon,
  KeylineSquareArrowUpRightIcon,
  KeylineStarIcon,
  KeylineTriangleAlertIcon,
  KeylineUserIcon,
  KeylineUsersIcon,
  KeylineXIcon,
} from '@/ui/icon/components/keyline/KeylineIcons';

const CATEGORY_ICONS: Record<
  string,
  React.ComponentType<{ size?: number }>
> = {
  'Ingeniería': KeylineSettingsIcon,
  'Archivos y documentos': KeylineFileTextIcon,
  'Código': KeylineCodeIcon,
  'API': KeylineGlobeIcon,
  'Tickets y tareas': KeylineListCheckIcon,
  'Marketing': KeylineBarChartIcon,
  'Bases de datos': KeylineDatabaseIcon,
  'Servidores y nube': KeylineServerIcon,
  'Diseño y multimedia': KeylineImageIcon,
  'Sitios web': KeylineGlobeIcon,
  'Contactos y clientes potenciales': KeylineUsersIcon,
  'Automatización y flujos de trabajo': KeylineRouteIcon,
  'Finanzas': KeylineCreditCardIcon,
  'Registros y errores': KeylineTriangleAlertIcon,
  'Modelos y agentes de IA': KeylineMessageIcon,
  'Documentos de referencia': KeylineBookmarkIcon,
  'Correo electrónico y mensajes': KeylineMailIcon,
  'Ventas': KeylineHandbagIcon,
  'Servicios financieros': KeylineCreditCardIcon,
};

type TabKey = 'all' | 'skill' | 'plugin' | 'connector';
type SortKey = 'popular' | 'recent' | 'name';

const PAGE_SIZE = 24;

const cleanText = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\uFFFD/g, '').trim();
  if (!text || text === 'undefined' || text === 'null') return '';
  return text;
};

const humanizeSlug = (value: string): string =>
  value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const humanizeIdentifier = (value: unknown): string => {
  const text = cleanText(value);
  if (!text) return 'Comprobación';
  return humanizeSlug(text.replace(/\./g, ' '));
};

const itemName = (item: CatalogItem): string =>
  cleanText(item.name) ||
  humanizeSlug(cleanText(item.slug)) ||
  'Elemento del catálogo';

const installedName = (entry: UserInstalledItem): string =>
  entry.item ? itemName(entry.item) : 'Elemento instalado';

const itemDescription = (item: CatalogItem): string =>
  cleanText(item.description);

const isAuthError = (error: unknown): boolean =>
  error instanceof CatalogApiError &&
  (error.status === 401 || error.status === 403);

const friendlyError = (error: unknown, fallback: string): string => {
  if (error instanceof CatalogApiError) {
    if (error.status === 401 || error.status === 403) {
      return 'Inicia sesión para continuar.';
    }
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }
    if (error.status === 404) {
      return 'No se encontró este elemento en el catálogo.';
    }
    if (error.status >= 500) {
      return 'El servidor tuvo un problema. Inténtalo de nuevo en un momento.';
    }
  }
  return fallback;
};

const statusLabel = (status: string) => {
  if (status === 'connected' || status === 'not_required') return 'Listo';
  if (status === 'expired') return 'Expirado';
  if (status === 'error') return 'Error';
  return 'Sin conectar';
};

const typeLabel = (type: string) => {
  if (type === 'skill') return 'Skill';
  if (type === 'connector') return 'Conector';
  if (type === 'plugin') return 'Plugin';
  return 'Elemento';
};

const availabilityLabel = (status: string) => {
  if (status === 'deprecated') return 'En desuso';
  if (status === 'retiring') return 'Se retirará pronto';
  return '';
};

const securityLabel = (value: unknown) => {
  const text = cleanText(value).toLowerCase();
  if (!text) return '';
  if (
    text === 'passed' ||
    text === 'verified' ||
    text === 'safe' ||
    text === 'clean'
  ) {
    return 'Seguridad aprobada';
  }
  if (text === 'failed' || text === 'error') {
    return 'Con observaciones de seguridad';
  }
  if (text === 'reviewed') return 'Revisado';
  return 'Analizado';
};

const doctorCheckLabel = (name: unknown) => {
  const raw = cleanText(name).toLowerCase();
  const labels: Record<string, string> = {
    installed: 'Instalado',
    active: 'Activo',
    enabled: 'Activo',
    auth_type: 'Tipo de conexión',
    connection_status: 'Estado de la conexión',
    mcp_responds: 'El servidor MCP responde',
    credential_valid: 'Credenciales válidas',
    provider_configured: 'Proveedor configurado',
  };
  return labels[raw] ?? humanizeIdentifier(name);
};

const tabLabel = (tab: TabKey) => {
  if (tab === 'skill') return 'Skills';
  if (tab === 'plugin') return 'Plugins';
  if (tab === 'connector') return 'Conectores';
  return 'Todos';
};

const compact = (value: number) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  }
  return String(value);
};

const metaLabel = (item: CatalogItem) => {
  const type = typeLabel(item.type);
  const publisher = cleanText(item.publisherName);
  return publisher && publisher !== 'Comunidad'
    ? `${type} · De ${publisher}`
    : type;
};

const renderMarkdown = (markdown?: string | null) => {
  if (!markdown) return '';
  const html = marked.parse(markdown, { async: false }) as string;
  return DOMPurify.sanitize(html);
};

const StyledWrap = styled.div`
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  margin: 0 auto;
  max-width: 1080px;
  padding: ${themeCssVariables.spacing[5]} ${themeCssVariables.spacing[4]}
    ${themeCssVariables.spacing[8]};
  width: 100%;

  @media (max-width: 640px) {
    padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[3]}
      ${themeCssVariables.spacing[6]};
  }

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    padding-bottom: calc(
      ${MOBILE_NAVIGATION_BAR_CLEARANCE} + ${themeCssVariables.spacing[4]}
    );
  }
`;

const StyledSearchRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledSearchBox = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex: 1 1 280px;
  gap: ${themeCssVariables.spacing[2]};
  height: 42px;
  min-width: 0;
  padding: 0 ${themeCssVariables.spacing[4]};
  transition:
    border-color 140ms ease,
    box-shadow 140ms ease;

  &:focus-within {
    border-color: ${themeCssVariables.color.blue};
    box-shadow: 0 0 0 3px ${themeCssVariables.background.tertiary};
  }
`;

const StyledSearchInput = styled.input`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.4;
  min-width: 0;
  outline: none;

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
    opacity: 1;
  }
`;

const StyledLinkButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: 6px;
  line-height: 1.2;
  padding: 6px 8px;
  white-space: nowrap;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledIconGhostButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 28px;
  justify-content: center;
  padding: 0;
  width: 28px;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledHeaderRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledTabs = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  display: inline-flex;
  gap: 2px;
  padding: 3px;
`;

const StyledTab = styled.button<{ active: boolean }>`
  align-items: center;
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
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${({ active }) => (active ? 600 : 500)};
  height: 32px;
  line-height: 1;
  padding: 0 14px;
  transition:
    background 120ms ease,
    color 120ms ease;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledSelectWrap = styled.div`
  align-items: center;
  display: inline-flex;
  margin-left: auto;
  position: relative;
`;

const StyledSelectIcon = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  left: 11px;
  pointer-events: none;
  position: absolute;
`;

const StyledSelectChevron = styled.span`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  pointer-events: none;
  position: absolute;
  right: 10px;
`;

const StyledSelect = styled.select`
  appearance: none;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  height: 34px;
  line-height: 1.2;
  padding: 0 32px 0 34px;

  &:hover {
    border-color: ${themeCssVariables.border.color.medium};
  }

  &:focus-visible {
    border-color: ${themeCssVariables.color.blue};
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledAuthBanner = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[3]};
  justify-content: space-between;
  line-height: 1.45;
  margin-bottom: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
`;

const StyledAuthBannerContent = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex: 1 1 240px;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;

  svg {
    color: ${themeCssVariables.font.color.secondary};
    flex-shrink: 0;
  }
`;

const StyledAuthLink = styled.a`
  align-items: center;
  background: ${themeCssVariables.color.blue};
  border: 1px solid ${themeCssVariables.color.blue};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.inverted};
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  gap: 6px;
  line-height: 1;
  padding: 9px 14px;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    opacity: 0.92;
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledError = styled.div`
  align-items: flex-start;
  background: ${themeCssVariables.background.danger};
  border: 1px solid ${themeCssVariables.border.color.danger};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.danger};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  line-height: 1.45;
  margin-bottom: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};

  svg {
    flex-shrink: 0;
    margin-top: 1px;
  }
`;

const StyledSection = styled.section`
  margin-bottom: ${themeCssVariables.spacing[6]};
`;

const StyledSectionHeader = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledSectionTitle = styled.h2`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: 600;
  line-height: 1.3;
  margin: 0;
`;

const StyledListCard = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  overflow: hidden;
`;

const StyledListItem = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[4]};

  &:last-child {
    border-bottom: none;
  }

  @media (max-width: 640px) {
    align-items: flex-start;
    flex-wrap: wrap;
  }
`;

const StyledCardButton = styled.button`
  align-items: flex-start;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: inherit;
  cursor: pointer;
  display: flex;
  flex: 1 1 auto;
  font-family: inherit;
  gap: ${themeCssVariables.spacing[3]};
  min-width: 0;
  padding: 0;
  text-align: left;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 4px;
  }
`;

const StyledLogo = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: 700;
  height: 48px;
  justify-content: center;
  overflow: hidden;
  width: 48px;
`;

const StyledLogoImage = styled.img`
  box-sizing: border-box;
  display: block;
  height: 100%;
  object-fit: contain;
  padding: 6px;
  width: 100%;
`;

const StyledCardBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledNameRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: 600;
  gap: 6px;
  line-height: 1.4;
  min-width: 0;
`;

const StyledTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-weight: 600;
  overflow-wrap: anywhere;
`;

const StyledDescription = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.5;
  margin: 4px 0 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
`;

const StyledMeta = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.xs};
  gap: 4px;
  line-height: 1.45;
  margin-top: 6px;
  overflow-wrap: anywhere;
`;

const StyledSourceLink = styled.a`
  align-items: center;
  color: ${themeCssVariables.color.blue};
  display: inline-flex;
  gap: 4px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    border-radius: 4px;
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledVerified = styled.span`
  align-items: center;
  color: ${themeCssVariables.color.blue};
  display: inline-flex;
  flex-shrink: 0;
`;

const StyledCardBadge = styled.span<{ accent?: boolean }>`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${({ accent }) =>
    accent
      ? themeCssVariables.color.orange
      : themeCssVariables.font.color.secondary};
  display: inline-flex;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: 500;
  gap: 4px;
  line-height: 1.4;
  padding: 2px 8px;
  white-space: nowrap;
`;

const StyledRetiring = styled.span`
  color: ${themeCssVariables.color.orange};
  display: block;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: 600;
  line-height: 1.4;
  margin-top: 4px;
`;

const StyledAddPill = styled.button`
  align-items: center;
  background: ${themeCssVariables.color.blue};
  border: 1px solid ${themeCssVariables.color.blue};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  gap: 6px;
  height: 34px;
  justify-content: center;
  line-height: 1;
  padding: 0 14px;
  transition:
    opacity 120ms ease,
    transform 80ms ease;
  white-space: nowrap;

  &:hover {
    opacity: 0.9;
  }

  &:active {
    transform: translateY(1px);
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledRemoveButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 500;
  gap: 6px;
  height: 34px;
  justify-content: center;
  line-height: 1;
  padding: 0 12px;
  white-space: nowrap;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.medium};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledInstalledPill = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  display: inline-flex;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  gap: 6px;
  height: 34px;
  line-height: 1;
  padding: 0 12px;
  white-space: nowrap;

  svg {
    color: ${themeCssVariables.color.blue};
    flex-shrink: 0;
  }
`;

const StyledRowActions = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  margin-left: auto;

  @media (max-width: 640px) {
    padding-left: 60px;
  }
`;

const StyledChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledChip = styled.button<{ active: boolean }>`
  align-items: center;
  background: ${({ active }) =>
    active ? themeCssVariables.background.tertiary : 'transparent'};
  border: 1px solid
    ${({ active }) =>
      active
        ? themeCssVariables.color.blue
        : themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${({ active }) =>
    active
      ? themeCssVariables.font.color.primary
      : themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${({ active }) => (active ? 600 : 500)};
  height: 28px;
  line-height: 1;
  padding: 0 11px;
  white-space: nowrap;

  &:hover {
    border-color: ${({ active }) =>
      active
        ? themeCssVariables.color.blue
        : themeCssVariables.border.color.medium};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledSmallButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 500;
  gap: 6px;
  height: 34px;
  justify-content: center;
  line-height: 1;
  padding: 0 12px;
  white-space: nowrap;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.medium};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledGrid = styled.div`
  align-items: stretch;
  display: grid;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));

  @media (max-width: 420px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const StyledGridCard = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  height: 100%;
  min-width: 0;
  padding: ${themeCssVariables.spacing[4]};
  transition: border-color 140ms ease;

  &:hover {
    border-color: ${themeCssVariables.border.color.medium};
  }

  &:focus-within {
    border-color: ${themeCssVariables.border.color.medium};
  }
`;

const StyledGridCardActions = styled.div`
  align-items: center;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  margin-top: auto;
  padding-top: ${themeCssVariables.spacing[3]};
`;

const StyledLoadMore = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 500;
  height: 38px;
  justify-content: center;
  margin: ${themeCssVariables.spacing[4]} auto 0;
  padding: 0 18px;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    border-color: ${themeCssVariables.border.color.medium};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledCategoryRow = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[3]};
  line-height: 1.4;
  min-height: 52px;
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
  text-align: left;
  transition: background 120ms ease;
  width: 100%;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: ${themeCssVariables.background.tertiary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: -2px;
  }
`;

const StyledCategoryName = styled.span`
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledCategoryIcon = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  width: 32px;
`;

const StyledSwitchRow = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[4]};
  margin-bottom: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[4]};
`;

const StyledSwitchLabel = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  line-height: 1.4;
`;

const StyledSwitch = styled.button<{ checked: boolean }>`
  align-items: center;
  background: ${({ checked }) =>
    checked
      ? themeCssVariables.color.blue
      : themeCssVariables.background.tertiary};
  border: 1px solid
    ${({ checked }) =>
      checked
        ? themeCssVariables.color.blue
        : themeCssVariables.border.color.medium};
  border-radius: 999px;
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 24px;
  justify-content: ${({ checked }) => (checked ? 'flex-end' : 'flex-start')};
  padding: 2px;
  transition: background 120ms ease;
  width: 42px;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledSwitchKnob = styled.span`
  background: #fff;
  border-radius: 50%;
  display: block;
  height: 18px;
  width: 18px;
`;

const StyledBadge = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.secondary};
  display: inline-flex;
  font-size: ${themeCssVariables.font.size.xs};
  line-height: 1.4;
  padding: 2px 8px;
  white-space: nowrap;
`;

const StyledEmpty = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.5;
  padding: ${themeCssVariables.spacing[5]} ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledSkeleton = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  height: 92px;
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledDeviceRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]} 0;
`;

const StyledOverlay = styled.div`
  align-items: center;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: ${themeCssVariables.spacing[4]};
  position: fixed;
  z-index: 10000;
`;

const StyledModal = styled.div`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.lg};
  box-sizing: border-box;
  max-height: 88vh;
  max-width: 720px;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[6]};
  width: 100%;

  @media (max-width: 640px) {
    padding: ${themeCssVariables.spacing[4]};
  }
`;

const StyledModalHeader = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  justify-content: space-between;
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledModalHeaderMain = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  min-width: 0;
`;

const StyledModalTitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const StyledIconButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: 50%;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  padding: 0;
  width: 32px;

  &:hover {
    background: ${themeCssVariables.background.tertiary};
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledModalDescription = styled.p`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.55;
  margin: 0 0 ${themeCssVariables.spacing[3]};
  overflow-wrap: anywhere;
  white-space: pre-wrap;
`;

const StyledBadgeRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin: ${themeCssVariables.spacing[3]} 0;
`;

const StyledSourceMeta = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  line-height: 1.5;
  margin: ${themeCssVariables.spacing[3]} 0;
  overflow-wrap: anywhere;
`;

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin: ${themeCssVariables.spacing[4]} 0;
`;

const StyledInput = styled.input`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  height: 38px;
  padding: 0 ${themeCssVariables.spacing[3]};
  width: 100%;

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
    opacity: 1;
  }

  &:focus-visible {
    border-color: ${themeCssVariables.color.blue};
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 1px;
  }
`;

const StyledCommand = styled.code`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  display: block;
  font-family: monospace;
  font-size: ${themeCssVariables.font.size.xs};
  line-height: 1.5;
  margin-top: ${themeCssVariables.spacing[3]};
  overflow-x: auto;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  white-space: pre-wrap;
  word-break: break-word;
`;

const StyledMarkdown = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.6;
  margin-top: ${themeCssVariables.spacing[4]};
  overflow-wrap: anywhere;
  word-break: break-word;

  h1,
  h2,
  h3,
  h4 {
    color: ${themeCssVariables.font.color.primary};
    line-height: 1.35;
    margin: ${themeCssVariables.spacing[4]} 0 ${themeCssVariables.spacing[2]};
  }

  p {
    margin: 0 0 ${themeCssVariables.spacing[3]};
  }

  ul,
  ol {
    margin: 0 0 ${themeCssVariables.spacing[3]};
    padding-left: 22px;
  }

  code {
    background: ${themeCssVariables.background.secondary};
    border-radius: 4px;
    padding: 1px 5px;
  }

  pre {
    background: ${themeCssVariables.background.secondary};
    border: 1px solid ${themeCssVariables.border.color.light};
    border-radius: ${themeCssVariables.border.radius.sm};
    overflow-x: auto;
    padding: ${themeCssVariables.spacing[3]};
  }

  pre code {
    background: transparent;
    padding: 0;
  }

  a {
    color: ${themeCssVariables.color.blue};
  }

  table {
    border-collapse: collapse;
    margin-bottom: ${themeCssVariables.spacing[3]};
    width: 100%;
  }

  th,
  td {
    border: 1px solid ${themeCssVariables.border.color.light};
    padding: 6px 8px;
    text-align: left;
  }
`;

const StyledDoctorList = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  margin-top: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

const StyledCheckRow = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  line-height: 1.45;
  padding: ${themeCssVariables.spacing[2]} 0;

  &:last-child {
    border-bottom: none;
  }

  span:last-child {
    align-items: center;
    display: inline-flex;
    flex-shrink: 0;
    gap: 4px;
  }
`;

const StyledFooterRow = styled.div`
  align-items: center;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[6]};
  padding-top: ${themeCssVariables.spacing[4]};
`;

const StyledHint = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.xs};
  line-height: 1.5;
  margin: ${themeCssVariables.spacing[2]} 0 0;
`;

const ItemLogo = ({ item }: { item: CatalogItem }) => {
  const [failed, setFailed] = React.useState(false);
  const name = itemName(item);

  React.useEffect(() => {
    setFailed(false);
  }, [item.iconUrl]);

  return (
    <StyledLogo>
      {item.iconUrl && !failed ? (
        <StyledLogoImage
          src={item.iconUrl}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </StyledLogo>
  );
};

const ItemRow = ({
  item,
  installed,
  busy,
  rank,
  onAdd,
  onRemove,
  onOpen,
}: {
  item: CatalogItem;
  installed?: UserInstalledItem;
  busy: boolean;
  rank?: number;
  onAdd: (item: CatalogItem) => void;
  onRemove: (item: CatalogItem) => void;
  onOpen: (item: CatalogItem) => void;
}) => {
  const { t } = useLingui();
  const name = itemName(item);
  const description = itemDescription(item);
  const availability = availabilityLabel(item.status);

  return (
    <StyledListItem>
      <StyledCardButton
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${t`View details for`} ${name}`}
      >
        <ItemLogo item={item} />
        <StyledCardBody>
          <StyledNameRow>
            <StyledTitle>{name}</StyledTitle>
            {item.verified && (
              <StyledVerified title={t`Verified`}>
                <KeylineCircleCheckIcon size={15} />
              </StyledVerified>
            )}
            {rank !== undefined && rank < 3 && (
              <StyledCardBadge accent>{`#${rank + 1} en tendencia`}</StyledCardBadge>
            )}
            {item.type !== 'connector' && item.starsCount > 0 && (
              <StyledCardBadge>
                <KeylineStarIcon size={12} /> {compact(item.starsCount)}
              </StyledCardBadge>
            )}
          </StyledNameRow>
          {availability && <StyledRetiring>{availability}</StyledRetiring>}
          {description && <StyledDescription>{description}</StyledDescription>}
          <StyledMeta>{metaLabel(item)} · {item.manifestJson?.runtime === 'local' ? 'Solo Local' : 'Web / Nube'}</StyledMeta>
        </StyledCardBody>
      </StyledCardButton>
      <StyledRowActions>
        {installed ? (
          <>
            <StyledInstalledPill>
              <KeylineCircleCheckIcon size={15} />
              {t`Added`}
            </StyledInstalledPill>
            <StyledRemoveButton
              type="button"
              disabled={busy}
              onClick={() => onRemove(item)}
              aria-label={`${t`Remove from account`} ${name}`}
            >
              <KeylineBinIcon size={15} />
              {t`Remove from account`}
            </StyledRemoveButton>
          </>
        ) : item.manifestJson?.runtime === 'local' ? (
          <StyledAddPill
            type="button"
            disabled={busy}
            onClick={() => onOpen(item)}
            aria-label={`Ver instalación: ${name}`}
          >
            <KeylinePlusIcon size={16} />
            Ver instalación
          </StyledAddPill>
        ) : (
          <StyledAddPill
            type="button"
            disabled={busy}
            onClick={() => onAdd(item)}
            aria-label={`Agregar: ${name}`}
          >
            {busy ? (
              <>
                <KeylineRefreshCwIcon size={15} />
                {t`Adding…`}
              </>
            ) : (
              <>
                <KeylinePlusIcon size={16} />
                Agregar
              </>
            )}
          </StyledAddPill>
        )}
      </StyledRowActions>
    </StyledListItem>
  );
};

const GridItemCard = ({
  item,
  installed,
  busy,
  onAdd,
  onRemove,
  onOpen,
}: {
  item: CatalogItem;
  installed?: UserInstalledItem;
  busy: boolean;
  onAdd: (item: CatalogItem) => void;
  onRemove: (item: CatalogItem) => void;
  onOpen: (item: CatalogItem) => void;
}) => {
  const { t } = useLingui();
  const name = itemName(item);
  const description = itemDescription(item);
  const availability = availabilityLabel(item.status);

  return (
    <StyledGridCard>
      <StyledCardButton
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${t`View details for`} ${name}`}
      >
        <ItemLogo item={item} />
        <StyledCardBody>
          <StyledNameRow>
            <StyledTitle>{name}</StyledTitle>
            {item.verified && (
              <StyledVerified title={t`Verified`}>
                <KeylineCircleCheckIcon size={15} />
              </StyledVerified>
            )}
            {item.type !== 'connector' && item.starsCount > 0 && (
              <StyledCardBadge>
                <KeylineStarIcon size={12} /> {compact(item.starsCount)}
              </StyledCardBadge>
            )}
          </StyledNameRow>
          {availability && <StyledRetiring>{availability}</StyledRetiring>}
          {description && <StyledDescription>{description}</StyledDescription>}
          <StyledMeta>{metaLabel(item)} · {item.manifestJson?.runtime === 'local' ? 'Solo Local' : 'Web / Nube'}</StyledMeta>
        </StyledCardBody>
      </StyledCardButton>
      <StyledGridCardActions>
        {installed ? (
          <>
            <StyledInstalledPill>
              <KeylineCircleCheckIcon size={15} />
              {t`Added`}
            </StyledInstalledPill>
            <StyledRemoveButton
              type="button"
              disabled={busy}
              onClick={() => onRemove(item)}
              aria-label={`${t`Remove from account`} ${name}`}
            >
              <KeylineBinIcon size={15} />
              {t`Remove from account`}
            </StyledRemoveButton>
          </>
        ) : item.manifestJson?.runtime === 'local' ? (
          <StyledAddPill
            type="button"
            disabled={busy}
            onClick={() => onOpen(item)}
            aria-label={`Ver instalación: ${name}`}
          >
            <KeylinePlusIcon size={16} />
            Ver instalación
          </StyledAddPill>
        ) : (
          <StyledAddPill
            type="button"
            disabled={busy}
            onClick={() => onAdd(item)}
            aria-label={`Agregar: ${name}`}
          >
            {busy ? (
              <>
                <KeylineRefreshCwIcon size={15} />
                {t`Adding…`}
              </>
            ) : (
              <>
                <KeylinePlusIcon size={16} />
                Agregar
              </>
            )}
          </StyledAddPill>
        )}
      </StyledGridCardActions>
    </StyledGridCard>
  );
};

export const SkillsStoreContent = () => {
  const { t } = useLingui();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [tab, setTab] = React.useState<TabKey>('all');
  const [runtimeFilter, setRuntimeFilter] = React.useState<
    'all' | 'web' | 'local'
  >('all');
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
  const [authNotice, setAuthNotice] = React.useState<string | null>(null);
  const [isGuest, setIsGuest] = React.useState(false);
  const [pendingAddId, setPendingAddId] = React.useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = React.useState<string | null>(
    null,
  );
  const [showAllTrending, setShowAllTrending] = React.useState(false);
  const [showAllCategories, setShowAllCategories] = React.useState(false);
  const [showAllInstalled, setShowAllInstalled] = React.useState(false);
  const [showDeviceSkills, setShowDeviceSkills] = React.useState(false);
  const [connectorSuggestions, setConnectorSuggestions] =
    React.useState(true);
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
    const timer = window.setTimeout(
      () => setDebouncedQuery(query.trim()),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  const listParams = React.useCallback(
    (targetPage: number): Record<string, string | number | boolean> => ({
      ...(debouncedQuery ? { q: debouncedQuery } : {}),
      type: tab === 'all' ? 'all' : tab,
      ...(category ? { category } : {}),
      ...(provider ? { provider } : {}),
      ...(runtimeFilter !== 'all' ? { runtime: runtimeFilter } : {}),
      sort,
      page: targetPage,
      limit: PAGE_SIZE,
    }),
    [debouncedQuery, tab, category, provider, runtimeFilter, sort],
  );

  const loadInstalled = React.useCallback(async () => {
    try {
      const userItems = await listUserItems();
      setInstalled(userItems);
      setIsGuest(false);
      return true;
    } catch (caught) {
      if (isAuthError(caught)) {
        setInstalled([]);
        setIsGuest(true);
        return false;
      }
      throw caught;
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [trendingRes, listRes, cats, providerRows] = await Promise.all([
        listCatalogItems({
          type: tab === 'all' ? 'all' : tab,
          ...(provider ? { provider } : {}),
          ...(runtimeFilter !== 'all' ? { runtime: runtimeFilter } : {}),
          trending: true,
          limit: 12,
        }),
        listCatalogItems(listParams(1)),
        listCatalogCategories(),
        listCatalogProviders(),
      ]);
      setTrending(trendingRes.items);
      setItems(listRes.items);
      setTotal(listRes.total);
      setPage(1);
      setCategories(cats);
      setProviders(providerRows);

      const [userItemsResult, preferencesResult] = await Promise.allSettled([
        listUserItems(),
        getUserPreferences(),
      ]);

      if (userItemsResult.status === 'fulfilled') {
        setInstalled(userItemsResult.value);
        setIsGuest(false);
      } else if (isAuthError(userItemsResult.reason)) {
        setInstalled([]);
        setIsGuest(true);
      } else {
        setError(
          friendlyError(
            userItemsResult.reason,
            'No se pudieron cargar tus skills instaladas.',
          ),
        );
      }

      if (preferencesResult.status === 'fulfilled') {
        setConnectorSuggestions(
          Boolean(preferencesResult.value.connectorSuggestions),
        );
      }
    } catch (caught) {
      setError(friendlyError(caught, 'No se pudo cargar el catálogo.'));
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
        return [
          ...previous,
          ...res.items.filter((entry) => !seen.has(entry.id)),
        ];
      });
      setPage(nextPage);
      setTotal(res.total);
    } catch (caught) {
      setError(
        friendlyError(caught, 'No se pudieron cargar más resultados.'),
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const installedMap = React.useMemo(
    () =>
      new Map<string, UserInstalledItem>(
        installed.map((entry) => [entry.catalogItemId, entry]),
      ),
    [installed],
  );

  const installedSkills = installed.filter(
    (entry) => entry.item?.type === 'skill',
  );

  const isFiltering = Boolean(
    debouncedQuery || category || provider || tab === 'connector',
  );

  const showSignInNotice = (message: string) => {
    setIsGuest(true);
    setAuthNotice(message);
    setError(null);
    if (detailItem) setDetailError(message);
  };

  const openDetail = async (item: CatalogItem) => {
    setDetailItem(item);
    setDetailError(null);
    setDoctor(null);
    setApiKey('');
    setDetailLoading(true);
    try {
      const full = await getCatalogItem(item.slug);
      if (full) setDetailItem(full);
    } catch (caught) {
      setDetailError(
        friendlyError(caught, 'No se pudo cargar el detalle de este elemento.'),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleInstall = async (item: CatalogItem) => {
    if (isGuest) {
      showSignInNotice(
        'Inicia sesión para agregar esta skill a tu cuenta.',
      );
      return;
    }
    setPendingAddId(item.id);
    setError(null);
    setDetailError(null);
    try {
      await installUserItem(item.slug);
      await loadInstalled();
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice(
          'Tu sesión terminó. Inicia sesión para agregar skills.',
        );
      } else {
        const message = friendlyError(
          caught,
          'No se pudo agregar al catálogo de tu cuenta. Inténtalo de nuevo.',
        );
        setError(message);
        if (detailItem) setDetailError(message);
      }
    } finally {
      setPendingAddId(null);
    }
  };

  const handleUninstall = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    setPendingRemoveId(item.id);
    setError(null);
    setDetailError(null);
    try {
      await deleteUserItem(installedItem.id);
      await loadInstalled();
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice('Inicia sesión para quitar skills de tu cuenta.');
      } else {
        const message = friendlyError(
          caught,
          'No se pudo quitar. Inténtalo de nuevo.',
        );
        setError(message);
        if (detailItem) setDetailError(message);
      }
    } finally {
      setPendingRemoveId(null);
    }
  };

  const handleToggleEnabled = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    setDetailError(null);
    try {
      await patchUserItem(installedItem.id, {
        enabled: !installedItem.enabled,
      });
      await loadInstalled();
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice('Inicia sesión para cambiar este elemento.');
      } else {
        setDetailError(
          friendlyError(
            caught,
            'No se pudo cambiar el estado. Inténtalo de nuevo.',
          ),
        );
      }
    }
  };

  const handleConnect = async (
    item: CatalogItem,
    method: 'oauth' | 'api_key',
  ) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    if (method === 'api_key' && !apiKey.trim()) {
      setDetailError('Escribe la clave de API para conectar.');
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
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice('Inicia sesión para conectar este elemento.');
      } else {
        setDetailError(
          friendlyError(
            caught,
            'No se pudo conectar. Revisa los datos e inténtalo de nuevo.',
          ),
        );
      }
    } finally {
      setConnectBusy(false);
    }
  };

  const handleDoctor = async (item: CatalogItem) => {
    const installedItem = installedMap.get(item.id);
    if (!installedItem) return;
    setDoctorBusy(true);
    setDetailError(null);
    try {
      const result = await doctorUserItem(installedItem.id);
      setDoctor(result);
      await loadInstalled();
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice('Inicia sesión para comprobar este elemento.');
      } else {
        setDetailError(
          friendlyError(
            caught,
            'No se pudo comprobar el estado. Inténtalo de nuevo.',
          ),
        );
      }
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
    } catch (caught) {
      setImportError(
        friendlyError(
          caught,
          'No se pudo importar. Revisa la dirección del repositorio.',
        ),
      );
    } finally {
      setImportBusy(false);
    }
  };

  const toggleSuggestions = async () => {
    if (isGuest) {
      showSignInNotice('Inicia sesión para guardar tus preferencias.');
      return;
    }
    setPrefBusy(true);
    try {
      const next = !connectorSuggestions;
      const result = await patchUserPreferences(next);
      setConnectorSuggestions(Boolean(result.connectorSuggestions));
    } catch (caught) {
      if (isAuthError(caught)) {
        showSignInNotice('Inicia sesión para guardar tus preferencias.');
      } else {
        setError(
          friendlyError(
            caught,
            'No se pudo guardar la preferencia. Inténtalo de nuevo.',
          ),
        );
      }
    } finally {
      setPrefBusy(false);
    }
  };

  const detailInstalled = detailItem
    ? installedMap.get(detailItem.id)
    : undefined;

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setProvider('');
  };

  const exploreTitle = category
    ? category
    : debouncedQuery
      ? `${t`Results`}: “${debouncedQuery}”`
      : tab === 'all'
        ? t`Explore the catalog`
        : tabLabel(tab);

  const visibleProviders = provider
    ? [
        ...providers.filter((entry) => entry.provider === provider),
        ...providers
          .filter((entry) => entry.provider !== provider)
          .slice(0, 11),
      ]
    : providers.slice(0, 12);

  const installedList = showAllInstalled
    ? installed
    : installed.slice(0, 5);

  return (
    <StyledWrap>
      <StyledSearchRow>
        <StyledSearchBox>
          <KeylineSearchIcon size={17} />
          <StyledSearchInput
            placeholder={t`Search plugins or skills`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t`Search plugins or skills`}
          />
          {query && (
            <StyledIconGhostButton
              type="button"
              onClick={() => setQuery('')}
              aria-label={t`Clear search`}
              title={t`Clear search`}
            >
              <KeylineXIcon size={15} />
            </StyledIconGhostButton>
          )}
        </StyledSearchBox>
        <StyledLinkButton type="button" onClick={clearFilters}>
          {t`Clear all filters`}
        </StyledLinkButton>
      </StyledSearchRow>

      <StyledHeaderRow>
        <StyledTabs role="tablist" aria-label={t`Item type`}>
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
          <StyledSelectWrap>
            <StyledSelectIcon>
              <KeylineListSortIcon size={16} />
            </StyledSelectIcon>
            <StyledSelect
              aria-label={t`Sort by`}
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as SortKey)
              }
            >
              <option value="popular">{t`Most popular`}</option>
              <option value="recent">{t`Most recent`}</option>
              <option value="name">{t`Name`}</option>
            </StyledSelect>
            <StyledSelectChevron>
              <KeylineChevronDownIcon size={15} />
            </StyledSelectChevron>
          </StyledSelectWrap>
        )}
      </StyledHeaderRow>

      <StyledSearchRow>
        {(['all', 'web', 'local'] as const).map((key) => (
          <StyledLinkButton
            key={key}
            type="button"
            onClick={() => setRuntimeFilter(key)}
            style={
              runtimeFilter === key
                ? { fontWeight: 600, textDecoration: 'underline' }
                : undefined
            }
          >
            {key === 'all'
              ? t`Todos`
              : key === 'web'
                ? t`Compatibles con Web`
                : t`Solo Local`}
          </StyledLinkButton>
        ))}
      </StyledSearchRow>

      {(isGuest || authNotice) && (
        <StyledAuthBanner role="status">
          <StyledAuthBannerContent>
            <KeylineLockIcon size={18} />
            <span>
              {authNotice ??
                t`Sign in to add and save skills in your account.`}
            </span>
          </StyledAuthBannerContent>
          <StyledAuthLink href="/welcome">
            <KeylineUserIcon size={16} />
            {t`Sign in`}
          </StyledAuthLink>
        </StyledAuthBanner>
      )}

      {error && (
        <StyledError role="alert">
          <KeylineCircleXIcon size={17} />
          <span>{error}</span>
        </StyledError>
      )}

      {tab === 'skill' && !isFiltering && (
        <>
          <StyledSection>
            <StyledListCard>
              <StyledListItem>
                <StyledCardButton
                  type="button"
                  onClick={() => setShowDeviceSkills((value) => !value)}
                  aria-expanded={showDeviceSkills}
                >
                  <StyledLogo>
                    <KeylineBookmarkIcon size={22} />
                  </StyledLogo>
                  <StyledCardBody>
                    <StyledNameRow>{t`Your installed skills`}</StyledNameRow>
                    <StyledMeta>
                      {installedSkills.length}{' '}
                      {installedSkills.length === 1
                        ? t`installed skill`
                        : t`installed skills`}
                    </StyledMeta>
                  </StyledCardBody>
                  {showDeviceSkills ? (
                    <KeylineChevronDownIcon size={17} />
                  ) : (
                    <KeylineChevronRightIcon size={17} />
                  )}
                </StyledCardButton>
              </StyledListItem>
              {showDeviceSkills && (
                <StyledListItem>
                  {installedSkills.length === 0 ? (
                    <StyledEmpty>
                      {t`You have not installed any skills yet. Add one from the catalog.`}
                    </StyledEmpty>
                  ) : (
                    <div style={{ width: '100%' }}>
                      {installedSkills.map((entry) => (
                        <StyledDeviceRow key={entry.id}>
                          <StyledLinkButton
                            type="button"
                            onClick={() =>
                              entry.item && void openDetail(entry.item)
                            }
                          >
                            {installedName(entry)}
                          </StyledLinkButton>
                          {entry.item && (
                            <StyledRemoveButton
                              type="button"
                              disabled={pendingRemoveId === entry.item.id}
                              onClick={() => void handleUninstall(entry.item!)}
                              aria-label={`${t`Remove from account`} ${installedName(entry)}`}
                            >
                              <KeylineBinIcon size={15} />
                              {t`Remove from account`}
                            </StyledRemoveButton>
                          )}
                        </StyledDeviceRow>
                      ))}
                    </div>
                  )}
                </StyledListItem>
              )}
            </StyledListCard>
          </StyledSection>

          <StyledSection>
            <StyledSectionTitle>{t`Connector suggestions`}</StyledSectionTitle>
            <StyledHint>
              {t`When a skill needs a connector, a notice is shown to connect it.`}
            </StyledHint>
            <StyledSwitchRow>
              <StyledCardBody>
                <StyledSwitchLabel>
                  {t`Show connector suggestions`}
                </StyledSwitchLabel>
              </StyledCardBody>
              <StyledSwitch
                type="button"
                role="switch"
                aria-checked={connectorSuggestions}
                aria-label={t`Connector suggestions`}
                checked={connectorSuggestions}
                disabled={prefBusy}
                onClick={() => void toggleSuggestions()}
              >
                <StyledSwitchKnob />
              </StyledSwitch>
            </StyledSwitchRow>
          </StyledSection>
        </>
      )}

      {!isFiltering && tab === 'all' && (
        <>
          <StyledSection>
            <StyledSectionHeader>
              <StyledSectionTitle>{t`Trending`}</StyledSectionTitle>
              <StyledLinkButton
                type="button"
                onClick={() => setShowAllTrending((value) => !value)}
              >
                {showAllTrending ? t`See less` : t`See all`}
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
              <StyledEmpty>{t`No results.`}</StyledEmpty>
            )}
            {!loading && trending.length > 0 && (
              <StyledListCard>
                {(showAllTrending ? trending : trending.slice(0, 4)).map(
                  (item, index) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      installed={installedMap.get(item.id)}
                      busy={
                        pendingAddId === item.id ||
                        pendingRemoveId === item.id
                      }
                      rank={index}
                      onAdd={(value) => void handleInstall(value)}
                      onRemove={(value) => void handleUninstall(value)}
                      onOpen={(value) => void openDetail(value)}
                    />
                  ),
                )}
              </StyledListCard>
            )}
          </StyledSection>

          <StyledSection>
            <StyledSectionHeader>
              <StyledSectionTitle>{t`Categories`}</StyledSectionTitle>
              <StyledLinkButton
                type="button"
                onClick={() => setShowAllCategories((value) => !value)}
              >
                {showAllCategories ? t`See less` : t`See all`}
              </StyledLinkButton>
            </StyledSectionHeader>
            <StyledListCard>
              {(showAllCategories
                ? categories
                : categories.slice(0, 8)
              ).map((entry) => {
                const Icon =
                  CATEGORY_ICONS[cleanText(entry.name)] ??
                  KeylineShapesIcon;
                const categoryName =
                  cleanText(entry.name) || 'Categoría';
                return (
                  <StyledCategoryRow
                    key={entry.id}
                    type="button"
                    onClick={() => setCategory(categoryName)}
                  >
                    <StyledCategoryIcon>
                      <Icon size={17} />
                    </StyledCategoryIcon>
                    <StyledCategoryName>{categoryName}</StyledCategoryName>
                    <StyledBadge>{entry.count}</StyledBadge>
                    <KeylineChevronRightIcon size={17} />
                  </StyledCategoryRow>
                );
              })}
            </StyledListCard>
          </StyledSection>
        </>
      )}

      {installedList.length > 0 && (
        <StyledSection>
          <StyledSectionHeader>
            <StyledSectionTitle>{t`Installed items`}</StyledSectionTitle>
            {installed.length > 5 && (
              <StyledLinkButton
                type="button"
                onClick={() => setShowAllInstalled((value) => !value)}
              >
                {showAllInstalled ? t`See less` : t`See all`}
              </StyledLinkButton>
            )}
          </StyledSectionHeader>
          <StyledListCard>
            {installedList.map((entry) => (
              <StyledListItem key={entry.id}>
                <StyledCardButton
                  type="button"
                  onClick={() =>
                    entry.item && void openDetail(entry.item)
                  }
                  aria-label={`${t`View details for`} ${installedName(entry)}`}
                >
                  <StyledLogo>
                    {entry.item?.iconUrl ? (
                      <StyledLogoImage
                        src={entry.item.iconUrl}
                        alt={installedName(entry)}
                        loading="lazy"
                        onError={(event) => {
                          (event.currentTarget as HTMLImageElement).style.display =
                            'none';
                        }}
                      />
                    ) : (
                      installedName(entry).charAt(0).toUpperCase()
                    )}
                  </StyledLogo>
                  <StyledCardBody>
                    <StyledNameRow>
                      <StyledTitle>{installedName(entry)}</StyledTitle>
                      {entry.item?.verified && (
                        <StyledVerified title={t`Verified`}>
                          <KeylineCircleCheckIcon size={15} />
                        </StyledVerified>
                      )}
                    </StyledNameRow>
                    <StyledMeta>
                      {entry.item ? metaLabel(entry.item) : ''} ·{' '}
                      {statusLabel(entry.connectionStatus)}
                    </StyledMeta>
                  </StyledCardBody>
                </StyledCardButton>
                <StyledRowActions>
                  <StyledInstalledPill>
                    <KeylineCircleCheckIcon size={15} />
                    {t`Added`}
                  </StyledInstalledPill>
                  {entry.item && (
                    <StyledRemoveButton
                      type="button"
                      disabled={pendingRemoveId === entry.item.id}
                      onClick={() => void handleUninstall(entry.item!)}
                      aria-label={`${t`Remove from account`} ${installedName(entry)}`}
                    >
                      <KeylineBinIcon size={15} />
                      {t`Remove from account`}
                    </StyledRemoveButton>
                  )}
                </StyledRowActions>
              </StyledListItem>
            ))}
          </StyledListCard>
        </StyledSection>
      )}

      <StyledSection>
        <StyledSectionHeader>
          <div>
            <StyledSectionTitle>{exploreTitle}</StyledSectionTitle>
            {!loading && (
              <StyledMeta>
                {items.length} {t`of`} {total} {t`results`}
              </StyledMeta>
            )}
          </div>
          {(category || debouncedQuery || provider) && (
            <StyledLinkButton type="button" onClick={clearFilters}>
              {t`Clear`}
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
                  setProvider(
                    provider === row.provider ? '' : row.provider,
                  )
                }
              >
                {cleanText(row.provider)}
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
          <StyledEmpty>{t`No results.`}</StyledEmpty>
        )}
        {!loading && items.length > 0 && (
          <StyledGrid>
            {items.map((item) => (
              <GridItemCard
                key={item.id}
                item={item}
                installed={installedMap.get(item.id)}
                busy={
                  pendingAddId === item.id ||
                  pendingRemoveId === item.id
                }
                onAdd={(value) => void handleInstall(value)}
                onRemove={(value) => void handleUninstall(value)}
                onOpen={(value) => void openDetail(value)}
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
            {loadingMore
              ? t`Loading…`
              : `${t`Load more`} (${total - items.length})`}
          </StyledLoadMore>
        )}
      </StyledSection>

      <StyledFooterRow>
        <StyledSmallButton
          type="button"
          onClick={() => setImportOpen(true)}
        >
          <KeylineGitBranchIcon size={16} />
          {t`Import from GitHub`}
        </StyledSmallButton>
      </StyledFooterRow>

      {detailItem && (
        <StyledOverlay
          role="presentation"
          onClick={() => setDetailItem(null)}
        >
          <StyledModal
            role="dialog"
            aria-modal="true"
            aria-label={itemName(detailItem)}
            onClick={(event) => event.stopPropagation()}
          >
            <StyledModalHeader>
              <StyledModalHeaderMain>
                <ItemLogo item={detailItem} />
                <StyledModalTitleBlock>
                  <StyledNameRow>
                    <StyledTitle>{itemName(detailItem)}</StyledTitle>
                    {detailItem.verified && (
                      <StyledVerified title={t`Verified`}>
                        <KeylineCircleCheckIcon size={15} />
                      </StyledVerified>
                    )}
                  </StyledNameRow>
                  <StyledMeta>{metaLabel(detailItem)}</StyledMeta>
                </StyledModalTitleBlock>
              </StyledModalHeaderMain>
              <StyledIconButton
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label={t`Close`}
                title={t`Close`}
              >
                <KeylineXIcon size={17} />
              </StyledIconButton>
            </StyledModalHeader>

            {detailLoading && <StyledEmpty>{t`Loading…`}</StyledEmpty>}
            {detailError && (
              <StyledError role="alert">
                <KeylineCircleXIcon size={17} />
                <span>{detailError}</span>
              </StyledError>
            )}

            {itemDescription(detailItem) && (
              <StyledModalDescription>
                {itemDescription(detailItem)}
              </StyledModalDescription>
            )}

            <StyledBadgeRow>
              <StyledBadge>{typeLabel(detailItem.type)}</StyledBadge>
              <StyledBadge>
                {detailItem.authType === 'none'
                  ? t`No login`
                  : t`Requires connection to use`}
              </StyledBadge>
              {cleanText(detailItem.category) && (
                <StyledBadge>
                  {cleanText(detailItem.category)}
                </StyledBadge>
              )}
              {cleanText(detailItem.manifestJson?.directory) && (
                <StyledBadge>
                  {detailItem.manifestJson.directory === 'skillforagents'
                    ? 'SkillForAgents'
                    : 'SkillsLLM'}
                </StyledBadge>
              )}
              {securityLabel(detailItem.manifestJson?.securityStatus) && (
                <StyledBadge>
                  {securityLabel(detailItem.manifestJson?.securityStatus)}
                </StyledBadge>
              )}
              {detailItem.starsCount > 0 && (
                <StyledBadge>
                  <KeylineStarIcon size={12} />{' '}
                  {compact(detailItem.starsCount)}
                </StyledBadge>
              )}
              {availabilityLabel(detailItem.status) && (
                <StyledRetiring>
                  {availabilityLabel(detailItem.status)}
                </StyledRetiring>
              )}
            </StyledBadgeRow>

            {cleanText(detailItem.sourceRepo) && (
              <StyledSourceMeta>
                <StyledSourceLink
                  href={`https://github.com/${detailItem.sourceRepo}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {detailItem.sourceRepo}
                  <KeylineSquareArrowUpRightIcon size={13} />
                </StyledSourceLink>
              </StyledSourceMeta>
            )}

            {Array.isArray(detailItem.manifestJson?.directoryListings) &&
              detailItem.manifestJson.directoryListings.map(
                (listing: any, index: number) => (
                  <StyledMeta key={`${listing.directoryUrl}-${index}`}>
                    {cleanText(listing.name) || 'Conector MCP'} ·{' '}
                    <StyledSourceLink
                      href={listing.directoryUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {listing.installCommand || listing.repository}
                      <KeylineSquareArrowUpRightIcon size={13} />
                    </StyledSourceLink>
                  </StyledMeta>
                ),
              )}

            {cleanText(detailItem.installCommand) && (
              <StyledCommand>{detailItem.installCommand}</StyledCommand>
            )}

            <StyledActions>
              {!detailInstalled ? (
                <StyledAddPill
                  type="button"
                  disabled={pendingAddId === detailItem.id}
                  onClick={() => void handleInstall(detailItem)}
                >
                  {pendingAddId === detailItem.id ? (
                    <>
                      <KeylineRefreshCwIcon size={15} />
                      {t`Adding…`}
                    </>
                  ) : (
                    <>
                      <KeylinePlusIcon size={16} />
                      Agregar
                    </>
                  )}
                </StyledAddPill>
              ) : (
                <>
                  <StyledInstalledPill>
                    <KeylineCircleCheckIcon size={15} />
                    {t`Added`}
                  </StyledInstalledPill>
                  <StyledRemoveButton
                    type="button"
                    disabled={pendingRemoveId === detailItem.id}
                    onClick={() => void handleUninstall(detailItem)}
                  >
                    <KeylineBinIcon size={15} />
                    {t`Remove from account`}
                  </StyledRemoveButton>
                  <StyledSmallButton
                    type="button"
                    onClick={() => void handleToggleEnabled(detailItem)}
                  >
                    {detailInstalled.enabled
                      ? t`Deactivate`
                      : t`Activate`}
                  </StyledSmallButton>
                  <StyledSmallButton
                    type="button"
                    onClick={() => void handleDoctor(detailItem)}
                    disabled={doctorBusy}
                  >
                    {doctorBusy
                      ? t`Checking…`
                      : t`Check status`}
                  </StyledSmallButton>
                </>
              )}
            </StyledActions>

            {detailInstalled &&
              detailItem.commitSha &&
              detailInstalled.installedCommitSha &&
              detailInstalled.installedCommitSha !==
                detailItem.commitSha && (
                <StyledError role="status">
                  <KeylineRefreshCwIcon size={17} />
                  <span>
                    {t`A new version is available.`}{' '}
                    <StyledLinkButton
                      type="button"
                      onClick={() => void handleInstall(detailItem)}
                    >
                      {t`Update`}
                    </StyledLinkButton>
                  </span>
                </StyledError>
              )}

            {doctor && (
              <StyledDoctorList>
                {doctor.checks.map((check, index) => (
                  <StyledCheckRow key={`${check.name}-${index}`}>
                    <span>{doctorCheckLabel(check.name)}</span>
                    <span>
                      {check.ok ? (
                        <>
                          <KeylineCircleCheckIcon size={15} />
                          {t`Succeeded`}
                        </>
                      ) : (
                        <>
                          <KeylineCircleXIcon size={15} />
                          {t`With error`}
                        </>
                      )}
                    </span>
                  </StyledCheckRow>
                ))}
              </StyledDoctorList>
            )}

            {detailInstalled && detailItem.authType !== 'none' && (
              <StyledSection style={{ marginTop: 20, marginBottom: 0 }}>
                <StyledSectionTitle>{t`Connection`}</StyledSectionTitle>
                <StyledMeta>
                  {t`Status`}:{' '}
                  {statusLabel(detailInstalled.connectionStatus)}
                </StyledMeta>
                {detailInstalled.connectionStatus !== 'connected' && (
                  <>
                    {detailItem.authType === 'oauth' ? (
                      <StyledActions>
                        <StyledAddPill
                          type="button"
                          disabled={connectBusy}
                          onClick={() =>
                            void handleConnect(detailItem, 'oauth')
                          }
                        >
                          {connectBusy
                            ? t`Connecting…`
                            : t`Connect with OAuth`}
                        </StyledAddPill>
                      </StyledActions>
                    ) : (
                      <div style={{ marginTop: 12 }}>
                        <StyledInput
                          type="password"
                          placeholder={t`Paste your API key`}
                          aria-label={t`API key`}
                          value={apiKey}
                          onChange={(event) =>
                            setApiKey(event.target.value)
                          }
                        />
                        <StyledActions>
                          <StyledAddPill
                            type="button"
                            disabled={connectBusy || !apiKey.trim()}
                            onClick={() =>
                              void handleConnect(detailItem, 'api_key')
                            }
                          >
                            {connectBusy
                              ? t`Connecting…`
                              : t`Connect`}
                          </StyledAddPill>
                        </StyledActions>
                      </div>
                    )}
                  </>
                )}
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
        <StyledOverlay
          role="presentation"
          onClick={() => setImportOpen(false)}
        >
          <StyledModal
            role="dialog"
            aria-modal="true"
            aria-label={t`Import from GitHub`}
            style={{ maxWidth: 520 }}
            onClick={(event) => event.stopPropagation()}
          >
            <StyledModalHeader>
              <StyledSectionTitle>{t`Import from GitHub`}</StyledSectionTitle>
              <StyledIconButton
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label={t`Close`}
                title={t`Close`}
              >
                <KeylineXIcon size={17} />
              </StyledIconButton>
            </StyledModalHeader>
            <StyledHint>
              {t`Paste the address of a public GitHub repository with skills or plugins.`}
            </StyledHint>
            {importError && (
              <StyledError
                role="alert"
                style={{ marginTop: 12 }}
              >
                <KeylineCircleXIcon size={17} />
                <span>{importError}</span>
              </StyledError>
            )}
            <StyledInput
              style={{ marginTop: 12 }}
              placeholder="https://github.com/owner/repo"
              aria-label={t`Repository address`}
              value={importUrl}
              onChange={(event) => setImportUrl(event.target.value)}
            />
            <StyledActions>
              <StyledAddPill
                type="button"
                disabled={importBusy || !importUrl.trim()}
                onClick={() => void handleImport()}
              >
                {importBusy ? t`Importing…` : t`Import`}
              </StyledAddPill>
              <StyledSmallButton
                type="button"
                onClick={() => setImportOpen(false)}
              >
                {t`Close`}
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
      <PageTitle title={t`Skills and plugins`} />
      <SkillsStoreContent />
    </PageContainer>
  );
};
