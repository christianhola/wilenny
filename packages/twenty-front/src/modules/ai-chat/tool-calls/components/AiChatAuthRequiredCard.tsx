import React from 'react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import { IconKey, IconLock } from 'twenty-ui/icon';
import { connectUserItem } from '@/catalog/utils/catalogApi';
import {
  type AuthRequiredOutput,
  isAuthRequiredOutput,
} from '@/ai-chat/tool-calls/utils/isAuthRequiredOutput';
import {
  SESSION_HEADERS,
  buildMcpConnectorsUrl,
} from '@/settings/mcp/utils/connectMcpCatalogEntry';

const StyledCard = styled.div`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  background: ${themeCssVariables.background.primary};
  padding: ${themeCssVariables.spacing[3]};
  margin: ${themeCssVariables.spacing[2]} 0;
  max-width: 520px;
`;

const StyledTitle = styled.div`
  display: flex;
  align-items: center;
  gap: ${themeCssVariables.spacing[2]};
  font-weight: 600;
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledText = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledRow = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  align-items: center;
  flex-wrap: wrap;
`;

const StyledInput = styled.input`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  min-width: 180px;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledButton = styled.button`
  background: ${themeCssVariables.color.blue};
  border: none;
  border-radius: 999px;
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: 600;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const StyledMessage = styled.div`
  font-size: ${themeCssVariables.font.size.sm};
  margin-top: ${themeCssVariables.spacing[2]};
`;

export { isAuthRequiredOutput };

export const AiChatAuthRequiredCard = ({
  output,
}: {
  output: AuthRequiredOutput;
}) => {
  const { t } = useLingui();
  const [apiKey, setApiKey] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const method = output.method ?? 'oauth';
  const pluginName = output.plugin ?? output.connectorAppId ?? 'plugin';

  const connect = async () => {
    setError(null);
    setMessage(null);
    if (method === 'api_key' && !apiKey.trim()) {
      setError(t`Escribe la API key.`);
      return;
    }
    setBusy(true);
    try {
      if (output.catalogItemId) {
        const result = await connectUserItem(
          output.catalogItemId,
          method,
          method === 'api_key' ? apiKey.trim() : undefined,
        );
        if (result.authorizationUrl) {
          window.location.href = result.authorizationUrl;
          return;
        }
        setApiKey('');
        setMessage(t`Conexión guardada. La acción pendiente se reintentará al volver a pedirla.`);
        return;
      }

      if (method === 'oauth' && output.connectorAppId) {
        const response = await fetch(
          buildMcpConnectorsUrl(
            `/${output.connectorAppId}/start?returnTo=${encodeURIComponent(window.location.origin)}`,
          ),
          { credentials: 'include', headers: SESSION_HEADERS },
        );
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as any;
          throw new Error(body.messages?.[0] ?? body.message ?? 'No se pudo iniciar la conexión.');
        }
        const body = (await response.json()) as { authorizationUrl?: string };
        if (!body.authorizationUrl) {
          throw new Error('El servidor no devolvió la dirección de autorización.');
        }
        window.location.href = body.authorizationUrl;
        return;
      }

      throw new Error(t`Este plugin no tiene un método de conexión disponible.`);
    } catch (e: any) {
      setError(e?.message ?? 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StyledCard>
      <StyledTitle>
        <IconLock size={16} />
        {t`Conexión necesaria`}
      </StyledTitle>
      <StyledText>
        {t`El plugin necesita conexión para usar`} <strong>{pluginName}</strong>.
      </StyledText>
      {method === 'api_key' ? (
        <StyledRow>
          <StyledInput
            type="password"
            placeholder={t`API key`}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            aria-label={t`API key`}
          />
          <StyledButton type="button" disabled={busy} onClick={() => void connect()}>
            <IconKey size={14} /> {busy ? t`Conectando…` : t`Conectar`}
          </StyledButton>
        </StyledRow>
      ) : (
        <StyledRow>
          <StyledButton type="button" disabled={busy} onClick={() => void connect()}>
            {busy ? t`Conectando…` : t`Conectar con OAuth`}
          </StyledButton>
        </StyledRow>
      )}
      {message && <StyledMessage>{message}</StyledMessage>}
      {error && <StyledMessage style={{ color: themeCssVariables.font.color.danger }}>{error}</StyledMessage>}
    </StyledCard>
  );
};
