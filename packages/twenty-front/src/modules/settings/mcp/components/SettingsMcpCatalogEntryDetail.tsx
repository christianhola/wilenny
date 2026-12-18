import { styled } from '@linaria/react';

import { type McpCatalogEntry } from '@/settings/mcp/constants/McpCatalog';
import { McpCatalogLogo } from '@/settings/mcp/components/McpCatalogLogo';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  max-width: 720px;
`;

const StyledMainGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[8]};
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: 1fr;
  }
`;

const StyledName = styled.h2`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.xl};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.02em;
  margin: ${themeCssVariables.spacing[4]} 0 ${themeCssVariables.spacing[1]};
`;

const StyledDeveloper = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  margin: 0 0 ${themeCssVariables.spacing[3]};
`;

const StyledDescription = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.6;
  margin: 0 0 ${themeCssVariables.spacing[5]};
`;

const StyledUnverified = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  margin: 0 0 ${themeCssVariables.spacing[4]};
`;

const StyledPrimaryButton = styled.button`
  background: ${themeCssVariables.font.color.primary};
  border: 1px solid ${themeCssVariables.font.color.primary};
  border-radius: 999px;
  color: ${themeCssVariables.background.primary};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 40px;
  padding: 0 ${themeCssVariables.spacing[6]};

  &:hover {
    opacity: 0.88;
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    bottom: ${themeCssVariables.spacing[4]};
    left: ${themeCssVariables.spacing[4]};
    position: fixed;
    right: ${themeCssVariables.spacing[4]};
    width: auto;
    z-index: 20;
  }
`;

const StyledSecondaryButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 40px;
  margin-left: ${themeCssVariables.spacing[3]};
  padding: 0 ${themeCssVariables.spacing[6]};

  &:hover {
    background: ${themeCssVariables.background.transparent.lighter};
  }

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    display: none;
  }
`;

const StyledDisconnectButton = styled.button`
  align-items: center;
  background: transparent;
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 40px;
  margin-left: ${themeCssVariables.spacing[3]};
  padding: 0 ${themeCssVariables.spacing[6]};

  &:hover {
    background: ${themeCssVariables.background.transparent.lighter};
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const StyledSectionTitle = styled.h3`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.015em;
  margin: ${themeCssVariables.spacing[7]} 0 ${themeCssVariables.spacing[3]};
`;

const StyledInfoList = styled.dl`
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  margin: 0;
`;

const StyledInfoRow = styled.div`
  align-items: baseline;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[5]};
  padding: ${themeCssVariables.spacing[3]} 2px;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    flex-direction: column;
    gap: ${themeCssVariables.spacing[1]};
  }
`;

const StyledInfoTerm = styled.dt`
  color: ${themeCssVariables.font.color.tertiary};
  flex: 0 0 150px;
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledInfoValue = styled.dd`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.55;
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
  text-align: right;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    text-align: left;
  }
`;

const StyledInfoLink = styled.a`
  color: #4f8ff7;
  text-decoration: none;
  word-break: break-all;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

const StyledMobileBottomSpacer = styled.div`
  height: 0;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    height: 88px;
  }
`;

type SettingsMcpCatalogEntryDetailProps = {
  entry: McpCatalogEntry;
  isConnected: boolean;
  isConnecting: boolean;
  onTryInChat: (entry: McpCatalogEntry) => void;
  onConnect: (entry: McpCatalogEntry) => void;
  onDisconnect: (entry: McpCatalogEntry) => void;
  onOpenSettings: (entry: McpCatalogEntry) => void;
  isDisconnecting: boolean;
};

export const SettingsMcpCatalogEntryDetail = ({
  entry,
  isConnected,
  isConnecting,
  onTryInChat,
  onConnect,
  onDisconnect,
  onOpenSettings,
  isDisconnecting,
}: SettingsMcpCatalogEntryDetailProps) => {
  const infoRows: { label: string; value: React.ReactNode }[] = [
    { label: 'Funciones', value: entry.functions },
    { label: 'Desarrollador', value: entry.developer },
    { label: 'Versión', value: entry.version },
    {
      label: 'Sitio web',
      value: (
        <StyledInfoLink
          href={entry.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {entry.websiteLabel}
        </StyledInfoLink>
      ),
    },
    {
      label: 'Política de privacidad',
      value: (
        <StyledInfoLink
          href={entry.privacyUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {entry.privacyUrl.replace(/^https?:\/\//, '')}
        </StyledInfoLink>
      ),
    },
    {
      label: 'Términos de servicio',
      value: (
        <StyledInfoLink
          href={entry.termsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {entry.termsUrl.replace(/^https?:\/\//, '')}
        </StyledInfoLink>
      ),
    },
  ];

  return (
    <StyledContainer>
      <StyledMainGrid>
        <div>
          <McpCatalogLogo entry={entry} size={88} />
          <StyledName>{entry.name}</StyledName>
          <StyledDeveloper>Desarrollado por {entry.developer}</StyledDeveloper>
          <StyledDescription>{entry.description}</StyledDescription>
          {!entry.isVerified && (
            <StyledUnverified>
              Not verified yet. Data to be confirmed.
            </StyledUnverified>
          )}
          <div>
            {isConnected ? (
              <StyledPrimaryButton
                type="button"
                onClick={() => onTryInChat(entry)}
              >
                Probar en el chat
              </StyledPrimaryButton>
            ) : (
              <StyledPrimaryButton
                type="button"
                disabled={isConnecting}
                onClick={() => onConnect(entry)}
              >
                {isConnecting ? 'Conectando…' : 'Conectar'}
              </StyledPrimaryButton>
            )}
            {isConnected && (
              <StyledDisconnectButton
                type="button"
                disabled={isDisconnecting}
                onClick={() => onDisconnect(entry)}
              >
                {isDisconnecting ? 'Desconectando…' : 'Desconectar'}
              </StyledDisconnectButton>
            )}
            <StyledSecondaryButton
              type="button"
              onClick={() => onOpenSettings(entry)}
            >
              Ajustes
            </StyledSecondaryButton>
          </div>
        </div>

        <div>
          <StyledSectionTitle>Información</StyledSectionTitle>
          <StyledInfoList>
            {infoRows.map((row) => (
              <StyledInfoRow key={row.label}>
                <StyledInfoTerm>{row.label}</StyledInfoTerm>
                <StyledInfoValue>{row.value}</StyledInfoValue>
              </StyledInfoRow>
            ))}
          </StyledInfoList>
        </div>
      </StyledMainGrid>
      <StyledMobileBottomSpacer aria-hidden="true" />
    </StyledContainer>
  );
};
