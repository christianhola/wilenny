import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export const McpConnectorExceptionCode = {
  APP_NOT_CONNECTABLE: 'APP_NOT_CONNECTABLE',
  MISSING_CONFIGURATION: 'MISSING_CONFIGURATION',
  CONNECTOR_NOT_CONFIGURED: 'CONNECTOR_NOT_CONFIGURED',
  CONNECTOR_NOT_CONNECTED: 'CONNECTOR_NOT_CONNECTED',
  INVALID_OAUTH_STATE: 'INVALID_OAUTH_STATE',
  OAUTH_TOKEN_EXCHANGE_FAILED: 'OAUTH_TOKEN_EXCHANGE_FAILED',
  OAUTH_REFRESH_FAILED: 'OAUTH_REFRESH_FAILED',
} as const;

const getUserFriendlyMessage = (
  code: (typeof McpConnectorExceptionCode)[keyof typeof McpConnectorExceptionCode],
): MessageDescriptor => {
  switch (code) {
    case McpConnectorExceptionCode.APP_NOT_CONNECTABLE:
      return msg`This app cannot be connected yet.`;
    case McpConnectorExceptionCode.MISSING_CONFIGURATION:
      return msg`This connection is missing server configuration.`;
    case McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED:
      return msg`This connection is not configured on the server yet.`;
    case McpConnectorExceptionCode.CONNECTOR_NOT_CONNECTED:
      return msg`This app is not connected for your account.`;
    case McpConnectorExceptionCode.INVALID_OAUTH_STATE:
      return msg`The connection request expired or is invalid. Please try again.`;
    case McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED:
    case McpConnectorExceptionCode.OAUTH_REFRESH_FAILED:
      return msg`The provider rejected the connection. Please try again.`;
    default:
      assertUnreachable(code);
  }
};

const getStatusCode = (
  code: (typeof McpConnectorExceptionCode)[keyof typeof McpConnectorExceptionCode],
): number => {
  switch (code) {
    case McpConnectorExceptionCode.APP_NOT_CONNECTABLE:
    case McpConnectorExceptionCode.CONNECTOR_NOT_CONNECTED:
      return 404;
    case McpConnectorExceptionCode.MISSING_CONFIGURATION:
      return 503;
    case McpConnectorExceptionCode.CONNECTOR_NOT_CONFIGURED:
      return 503;
    case McpConnectorExceptionCode.INVALID_OAUTH_STATE:
      return 400;
    case McpConnectorExceptionCode.OAUTH_TOKEN_EXCHANGE_FAILED:
    case McpConnectorExceptionCode.OAUTH_REFRESH_FAILED:
      return 502;
    default:
      assertUnreachable(code);
  }
};

export class McpConnectorException extends CustomException<string> {
  constructor(
    message: string,
    code: (typeof McpConnectorExceptionCode)[keyof typeof McpConnectorExceptionCode],
  ) {
    super(message, code, {
      userFriendlyMessage: getUserFriendlyMessage(code),
      statusCode: getStatusCode(code),
    });
  }
}
