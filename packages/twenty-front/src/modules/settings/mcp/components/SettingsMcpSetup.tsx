import { styled } from '@linaria/react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { LightCopyIconButton } from '@/ui/input/components/LightCopyIconButton';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import ModelContextProtocolLogo from '@/settings/mcp/assets/model-context-protocol-logo.svg?react';
import { SettingsMcpSetupCard } from '@/settings/mcp/components/SettingsMcpSetupCard';
import { SettingsMcpCatalog } from '@/settings/mcp/components/SettingsMcpCatalog';
import { SettingsMcpCatalogEntryDetail } from '@/settings/mcp/components/SettingsMcpCatalogEntryDetail';
import {
  MCP_CATALOG,
  getInitiallyEnabledMcpIds,
  type McpCatalogEntry,
} from '@/settings/mcp/constants/McpCatalog';
import {
  connectMcpCatalogEntry,
  fetchMcpConnectorStates,
  McpConnectorStartError,
} from '@/settings/mcp/utils/connectMcpCatalogEntry';
import { buildMcpSetupCategories } from '@/settings/mcp/utils/buildMcpSetupCategories';
import {
  buildMcpConfig,
  buildMcpServerUrl,
  isHttpsUrl,
} from '@/settings/mcp/utils/mcpSetup';
import { Section } from 'twenty-ui/components/layout';
import { CodeEditor, CodeEditorHeader } from 'twenty-ui/components/code-editor';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { useLingui } from '@lingui/react/macro';

const StyledMcpEditorHeaderTitle = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledMcpIcon = styled(ModelContextProtocolLogo)`
  color: inherit;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.md} * 1px);
  width: calc(${themeCssVariables.icon.size.md} * 1px);
`;

const StyledMcpSetupContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
`;

const StyledCardsGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    grid-template-columns: 1fr;
  }
`;

const StyledConnectorNotice = styled.div`
  align-items: center;
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  line-height: 1.45;
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
`;

const StyledNoticeDismiss = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  margin-left: auto;
  padding: 0;
  flex-shrink: 0;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const StyledBackButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.secondary};
  cursor: pointer;
  display: inline-flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[5]};
  padding: 0;
  text-align: left;

  &:hover {
    color: ${themeCssVariables.font.color.primary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

export const SettingsMcpSetup = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const [selectedEntry, setSelectedEntry] = useState<McpCatalogEntry | null>(
    null,
  );
  const [connectedIds, setConnectedIds] = useState<string[]>(() =>
    getInitiallyEnabledMcpIds(),
  );
  const [connectorNotice, setConnectorNotice] = useState<string | null>(null);
  const connectorNoticeTimer = useRef<number | undefined>(undefined);

  const showConnectorNotice = (message: string) => {
    setConnectorNotice(message);
    window.clearTimeout(connectorNoticeTimer.current);
    connectorNoticeTimer.current = window.setTimeout(() => {
      setConnectorNotice(null);
    }, 8000);
  };

  // Real server state wins over the local seed once it loads: the catalog
  // reflects this user's actual connections. On failure we keep the local
  // seed so the page never breaks offline.
  useEffect(() => {
    let cancelled = false;

    const loadServerState = async () => {
      try {
        const connectors = await fetchMcpConnectorStates();

        if (cancelled) {
          return;
        }

        setConnectedIds((current) => {
          const localExtras = current.filter(
            (id) => !getInitiallyEnabledMcpIds().includes(id),
          );
          const next = [
            ...getInitiallyEnabledMcpIds(),
            ...connectors.map((connector) => connector.appId),
            ...localExtras,
          ];

          return [...new Set(next)];
        });
      } catch {
        // Server unreachable: keep the local seed, show nothing.
      }
    };

    void loadServerState();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleConnect = (entry: McpCatalogEntry) => {
    void connectMcpCatalogEntry(entry)
      .then((result) => {
        if (result.mode === 'local') {
          setConnectedIds((current) =>
            current.includes(entry.id) ? current : [...current, entry.id],
          );
        }
      })
      .catch((error: unknown) => {
        showConnectorNotice(
          error instanceof McpConnectorStartError
            ? error.message
            : 'No se pudo iniciar la conexión.',
        );
      });
  };
  const mcpServerUrl = buildMcpServerUrl(REACT_APP_SERVER_BASE_URL);
  const mcpConfig = buildMcpConfig(mcpServerUrl);
  const categories = buildMcpSetupCategories({
    isHttpsInstallLinkEnabled: isHttpsUrl(mcpServerUrl),
    mcpServerUrl,
    workspaceName: currentWorkspace?.displayName,
  });

  const handleTryInChat = (entry: McpCatalogEntry) => {
    const prompt = `Use ${entry.name} to help me with my workspace.`;
    const opener = window.open(
      `${window.location.origin}/chat?prompt=${encodeURIComponent(prompt)}`,
      '_blank',
      'noopener',
    );
    if (!opener) {
      window.location.href = `${window.location.origin}/chat?prompt=${encodeURIComponent(prompt)}`;
    }
  };

  if (selectedEntry) {
    return (
      <StyledMcpSetupContainer>
        <div>
          <StyledBackButton
            type="button"
            onClick={() => setSelectedEntry(null)}
            aria-label="Back to catalog"
          >
            <span aria-hidden="true">‹</span> Catálogo / {selectedEntry.name}
          </StyledBackButton>
          <SettingsMcpCatalogEntryDetail
            entry={selectedEntry}
            isConnected={connectedIds.includes(selectedEntry.id)}
            onTryInChat={handleTryInChat}
            onConnect={handleConnect}
          />
        </div>
      </StyledMcpSetupContainer>
    );
  }

  return (
    <StyledMcpSetupContainer>
      {connectorNotice && (
        <StyledConnectorNotice role="status">
          <span>{connectorNotice}</span>
          <StyledNoticeDismiss
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setConnectorNotice(null)}
          >
            ×
          </StyledNoticeDismiss>
        </StyledConnectorNotice>
      )}
      {categories.map((category) => (
        <Fragment key={category.title}>
          <Section.Root>
            <Section.Header
              title={category.title}
              description={category.description}
            />
            <StyledCardsGrid>
              {category.cards.map((card) => (
                <SettingsMcpSetupCard key={card.title} card={card} />
              ))}
            </StyledCardsGrid>
          </Section.Root>

          {category.showManualConfigurationAfter && (
            <Section.Root>
              <Section.Header
                title={t`Manual configuration`}
                description={t`Access your workspace data from your favorite MCP client like Claude, Codex or Cursor.`}
              />
              <CodeEditorHeader
                startElement={
                  <StyledMcpEditorHeaderTitle>
                    <StyledMcpIcon aria-hidden />
                    <span>{t`MCP client configuration`}</span>
                  </StyledMcpEditorHeaderTitle>
                }
                endElement={<LightCopyIconButton copyText={mcpConfig} />}
              />
              <CodeEditor
                value={mcpConfig}
                language="json"
                variant="with-header"
                contentPadding="comfortable"
                autoHeight
                options={{
                  readOnly: true,
                  domReadOnly: true,
                  lineNumbers: 'off',
                  lineNumbersMinChars: 0,
                  folding: false,
                  glyphMargin: false,
                  scrollBeyondLastLine: false,
                  renderLineHighlight: 'none',
                  wordWrap: 'on',
                }}
              />
            </Section.Root>
          )}
        </Fragment>
      ))}

      <Section.Root>
        <SettingsMcpCatalog
          onOpenEntry={setSelectedEntry}
          connectedIds={connectedIds}
          onConnect={handleConnect}
        />
      </Section.Root>
    </StyledMcpSetupContainer>
  );
};
