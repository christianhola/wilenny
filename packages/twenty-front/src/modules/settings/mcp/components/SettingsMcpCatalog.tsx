import { styled } from '@linaria/react';
import { useState } from 'react';

import {
  MCP_CATALOG,
  isMcpCatalogIdConnectable,
  isMcpCatalogIdRequiresConfiguration,
  type McpCatalogEntry,
  type McpCatalogFamily,
} from '@/settings/mcp/constants/McpCatalog';
import { McpCatalogLogo } from '@/settings/mcp/components/McpCatalogLogo';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  max-width: 960px;
`;

const StyledTitle = styled.h2`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.xl};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.02em;
  margin: 0;
`;

const StyledSubtitle = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.5;
  margin: ${themeCssVariables.spacing[2]} 0 ${themeCssVariables.spacing[6]};
`;

const StyledGroupLabel = styled.h3`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.01em;
  margin: 0 0 ${themeCssVariables.spacing[3]};
`;

const StyledEnabledRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[5]};
  margin-bottom: ${themeCssVariables.spacing[6]};
`;

const StyledEnabledItemWrapper = styled.div`
  position: relative;
`;

const StyledEnabledButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  gap: ${themeCssVariables.spacing[2]};
  padding: 0;
  width: 72px;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 4px;
    border-radius: ${themeCssVariables.border.radius.md};
  }
`;

const StyledEnabledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  width: 100%;
  white-space: nowrap;
`;

const StyledReadyBadge = styled.span`
  align-items: center;
  background: #2f9e5f;
  border: 2px solid ${themeCssVariables.background.primary};
  border-radius: 999px;
  color: #ffffff;
  display: flex;
  font-size: 10px;
  font-weight: 700;
  height: 20px;
  justify-content: center;
  line-height: 1;
  position: absolute;
  right: -6px;
  top: -6px;
  width: 20px;
  z-index: 1;
`;

const StyledSearch = styled.input`
  background: ${themeCssVariables.background.transparent.lighter};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  height: 36px;
  margin-bottom: ${themeCssVariables.spacing[6]};
  outline: none;
  padding: 0 ${themeCssVariables.spacing[3]};
  width: 100%;

  &::placeholder {
    color: ${themeCssVariables.font.color.tertiary};
  }

  &:focus-visible {
    border-color: ${themeCssVariables.font.color.primary};
  }
`;

const StyledCatalogGrid = styled.ul`
  display: grid;
  gap: 0 ${themeCssVariables.spacing[7]};
  grid-template-columns: repeat(2, minmax(0, 1fr));
  list-style: none;
  margin: 0;
  padding: 0;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: 1fr;
  }
`;

const StyledCardRow = styled.li`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[4]};
  min-height: 76px;
  padding: ${themeCssVariables.spacing[3]} 2px;
`;

const StyledOpenButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex: 1 1 auto;
  font-family: ${themeCssVariables.font.family};
  gap: ${themeCssVariables.spacing[4]};
  min-width: 0;
  padding: 0;
  text-align: left;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const StyledText = styled.span`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: 700;
  letter-spacing: -0.01em;
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: -webkit-box;
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.45;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

const StyledConnectButton = styled.button`
  background: ${themeCssVariables.font.color.primary};
  border: 1px solid ${themeCssVariables.font.color.primary};
  border-radius: 999px;
  color: ${themeCssVariables.background.primary};
  cursor: pointer;
  flex: none;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 34px;
  padding: 0 ${themeCssVariables.spacing[5]};

  &:hover {
    opacity: 0.88;
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const StyledConfigBadge = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: 0 ${themeCssVariables.spacing[2]};
`;

const StyledFilterRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[5]};
`;

const StyledFilterChip = styled.button<{ isActive: boolean }>`
  background: ${({ isActive }) =>
    isActive
      ? themeCssVariables.font.color.primary
      : themeCssVariables.background.transparent.lighter};
  border: 1px solid
    ${({ isActive }) =>
      isActive
        ? themeCssVariables.font.color.primary
        : themeCssVariables.border.color.medium};
  border-radius: 999px;
  color: ${({ isActive }) =>
    isActive
      ? themeCssVariables.background.primary
      : themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 32px;
  padding: 0 ${themeCssVariables.spacing[4]};

  &:hover {
    opacity: 0.88;
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const FAMILY_FILTERS: { id: McpCatalogFamily; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'google', label: 'Google' },
  { id: 'microsoft', label: 'Microsoft' },
  { id: 'resto', label: 'Resto' },
];

const StyledEmptyMessage = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  margin: 0;
`;

type SettingsMcpCatalogProps = {
  onOpenEntry: (entry: McpCatalogEntry) => void;
  connectedIds: string[];
  connectingId: string | null;
  onConnect: (entry: McpCatalogEntry) => void;
};

export const SettingsMcpCatalog = ({
  onOpenEntry,
  connectedIds,
  connectingId,
  onConnect,
}: SettingsMcpCatalogProps) => {
  const [search, setSearch] = useState('');
  const [familyFilter, setFamilyFilter] = useState<McpCatalogFamily>('todos');

  const connectableEntries = MCP_CATALOG.filter((entry) =>
    isMcpCatalogIdConnectable(entry.id),
  );

  const enabledEntries = connectableEntries.filter((entry) =>
    connectedIds.includes(entry.id),
  );

  const query = search.trim().toLowerCase();
  const availableEntries = connectableEntries.filter(
    (entry) =>
      !connectedIds.includes(entry.id) &&
      (familyFilter === 'todos' || entry.family === familyFilter),
  );
  const filtered = query
    ? availableEntries.filter((entry) =>
        `${entry.name} ${entry.tagline} ${entry.developer}`
          .toLowerCase()
          .includes(query),
      )
    : availableEntries;

  const requiresConfigEntries = MCP_CATALOG.filter((entry) =>
    isMcpCatalogIdRequiresConfiguration(entry.id),
  );

  return (
    <StyledContainer>
      <StyledTitle>MCP</StyledTitle>
      <StyledSubtitle>
        Conecta asistentes de IA con tu espacio de trabajo.
      </StyledSubtitle>

      {enabledEntries.length > 0 && (
        <>
          <StyledGroupLabel>Clientes habilitados</StyledGroupLabel>
          <StyledEnabledRow>
            {enabledEntries.map((entry) => (
              <StyledEnabledItemWrapper key={entry.id}>
                <StyledReadyBadge aria-hidden="true">✓</StyledReadyBadge>
                <StyledEnabledButton
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  aria-label={entry.name}
                >
                  <McpCatalogLogo entry={entry} size={56} />
                  <StyledEnabledName>{entry.name}</StyledEnabledName>
                </StyledEnabledButton>
              </StyledEnabledItemWrapper>
            ))}
          </StyledEnabledRow>
        </>
      )}

      <StyledSearch
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Buscar un cliente"
        aria-label="Buscar un cliente"
      />

      <StyledFilterRow role="group" aria-label="Filtrar por familia">
        {FAMILY_FILTERS.map((filter) => (
          <StyledFilterChip
            key={filter.id}
            type="button"
            isActive={familyFilter === filter.id}
            aria-pressed={familyFilter === filter.id}
            onClick={() => setFamilyFilter(filter.id)}
          >
            {filter.label}
          </StyledFilterChip>
        ))}
      </StyledFilterRow>

      <StyledGroupLabel>Clientes para usar con Wilenny MCP</StyledGroupLabel>
      {filtered.length > 0 ? (
        <StyledCatalogGrid>
          {filtered.map((entry) => (
            <StyledCardRow key={entry.id}>
              <StyledOpenButton
                type="button"
                onClick={() => onOpenEntry(entry)}
                aria-label={entry.name}
              >
                <McpCatalogLogo entry={entry} size={44} />
                <StyledText>
                  <StyledName>{entry.name}</StyledName>
                  <StyledDescription>{entry.tagline}</StyledDescription>
                </StyledText>
              </StyledOpenButton>
              <StyledConnectButton
                type="button"
                disabled={connectingId === entry.id}
                onClick={() => onConnect(entry)}
                aria-label={`Conectar ${entry.name}`}
              >
                {connectingId === entry.id ? 'Conectando…' : 'Conectar'}
              </StyledConnectButton>
            </StyledCardRow>
          ))}
        </StyledCatalogGrid>
      ) : (
        <StyledEmptyMessage>
          No queda ningún cliente para conectar.
        </StyledEmptyMessage>
      )}
      {requiresConfigEntries.length > 0 && (
        <>
          <StyledGroupLabel>Requiere configuración</StyledGroupLabel>
          <StyledCatalogGrid>
            {requiresConfigEntries.map((entry) => (
              <StyledCardRow key={entry.id}>
                <StyledOpenButton
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  aria-label={entry.name}
                >
                  <McpCatalogLogo entry={entry} size={44} />
                  <StyledText>
                    <StyledName>{entry.name}</StyledName>
                    <StyledDescription>{entry.tagline}</StyledDescription>
                  </StyledText>
                </StyledOpenButton>
                <StyledConfigBadge>Requiere configuración</StyledConfigBadge>
              </StyledCardRow>
            ))}
          </StyledCatalogGrid>
        </>
      )}
    </StyledContainer>
  );
};
