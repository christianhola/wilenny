export type AuthRequiredOutput = {
  status: 'AUTH_REQUIRED';
  plugin?: string;
  method?: 'oauth' | 'api_key';
  connectorAppId?: string;
  catalogItemId?: string;
  toolName?: string;
  message?: string;
};

export const isAuthRequiredOutput = (
  output: unknown,
): output is AuthRequiredOutput =>
  typeof output === 'object' &&
  output !== null &&
  (output as { status?: string }).status === 'AUTH_REQUIRED';
