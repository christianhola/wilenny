import { styled } from '@linaria/react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { LightCopyIconButton } from '@/ui/input/components/LightCopyIconButton';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import ModelContextProtocolLogo from '@/settings/mcp/assets/model-context-protocol-logo.svg?react';
import { SettingsMcpSetupCard } from '@/settings/mcp/components/SettingsMcpSetupCard';
import { SettingsMcpCatalog } from '@/settings/mcp/components/SettingsMcpCatalog';
import { SettingsMcpCatalogEntryDetail } from '@/settings/mcp/components/SettingsMcpCatalogEntryDetail';
import { type McpCatalogEntry } from '@/settings/mcp/constants/McpCatalog';
import {
  buildMcpConnectorsUrl,
  connectMcpCatalogEntry,
  fetchMcpConnectorStates,
  McpConnectorStartError,
  SESSION_HEADERS,
  type McpConnectorServerState,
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
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [connectorStates, setConnectorStates] = useState<McpConnectorServerState[]>([]);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [connectorNotice, setConnectorNotice] = useState<string | null>(null);
  const connectorNoticeTimer = useRef<number | undefined>(undefined);

  const showConnectorNotice = (message: string) => {
    setConnectorNotice(message);
    window.clearTimeout(connectorNoticeTimer.current);
    connectorNoticeTimer.current = window.setTimeout(() => {
      setConnectorNotice(null);
    }, 8000);
  };

  // The catalog shows only this user's real server connections. Until the
  // request answers, or when it fails, the enabled list stays empty.
  // After an OAuth round trip the server redirects back here with
  // ?mcpConnector=<id>&status=connected|error; refresh state from the
  // server so "connected" only reflects what the server actually stored.
  useEffect(() => {
    let cancelled = false;

    const loadServerState = async () => {
      try {
        const connectors = await fetchMcpConnectorStates();

        if (cancelled) {
          return;
        }

        setConnectedIds(connectors.map((connector) => connector.appId));
        setConnectorStates(connectors);
      } catch {
        // Server unreachable: leave the enabled list empty.
      }
    };

    void loadServerState();

    const params = new URLSearchParams(window.location.search);
    const callbackAppId = params.get('mcpConnector');
    const callbackStatus = params.get('status');
    if (callbackAppId && callbackStatus) {
      if (callbackStatus === 'connected') {
        showConnectorNotice(`Conectado: ${callbackAppId}`);
      } else {
        showConnectorNotice(`No se pudo conectar ${callbackAppId}.`);
      }
      // Drop the one-shot params from the URL without reloading.
      params.delete('mcpConnector');
      params.delete('status');
      const clean = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState(null, '', clean);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const handleConnect = (entry: McpCatalogEntry) => {
    setConnectingId(entry.id);
    const timeoutId = window.setTimeout(() => {
      setConnectingId((current) =>
        current === entry.id ? null : current,
      );
      showConnectorNotice(
        'La redirección de autorización no se completó. Revisa bloqueadores de popups o la configuración del servidor.',
      );
    }, 12000);

    void connectMcpCatalogEntry(entry)
      .then((result) => {
        window.clearTimeout(timeoutId);
        if (result.mode === 'local') {
          setConnectedIds((current) =>
            current.includes(entry.id) ? current : [...current, entry.id],
          );
          setConnectingId(null);
        }
        // oauth mode redirects the browser; keep the spinner until unload.
      })
      .catch((error: unknown) => {
        window.clearTimeout(timeoutId);
        setConnectingId(null);
        showConnectorNotice(
          error instanceof McpConnectorStartError
            ? error.message
            : 'No se pudo iniciar la conexión.',
        );
      });
  };
  const handleDisconnect = async (entry: McpCatalogEntry) => {
    try {
      const response = await fetch(buildMcpConnectorsUrl(`/${entry.id}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: SESSION_HEADERS,
      });
      if (!response.ok) {
        throw new Error('disconnect failed');
      }
      setConnectedIds((current) =>
        current.filter((id) => id !== entry.id),
      );
      setConnectorStates((current) =>
        current.filter((connector) => connector.appId !== entry.id),
      );
      showConnectorNotice(`Desconectado: ${entry.id}`);
    } catch {
      showConnectorNotice('No se pudo desconectar.');
    }
  };

  const mcpServerUrl = buildMcpServerUrl(REACT_APP_SERVER_BASE_URL);
  const mcpConfig = buildMcpConfig(mcpServerUrl);
  const categories = buildMcpSetupCategories({
    isHttpsInstallLinkEnabled: isHttpsUrl(mcpServerUrl),
    mcpServerUrl,
    workspaceName: currentWorkspace?.displayName,
  });

  const handleTryInChat = (entry: McpCatalogEntry) => {
    const prompt = `Prueba el conector ${entry.name} y confirma que funciona: lista mis datos recientes y resume lo que encuentres.`;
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
            isConnecting={connectingId === selectedEntry.id}
            connectorState={connectorStates.find(
              (connector) => connector.appId === selectedEntry.id,
            )}
            onTryInChat={handleTryInChat}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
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
          connectingId={connectingId}
          onConnect={handleConnect}
        />
      </Section.Root>
    </StyledMcpSetupContainer>
  );
};
