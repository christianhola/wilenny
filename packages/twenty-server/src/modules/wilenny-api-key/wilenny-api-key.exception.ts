import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export const WilennyApiKeyExceptionCode = {
  KEY_NOT_FOUND: 'WILENNY_API_KEY_NOT_FOUND',
  KEY_REVOKED: 'WILENNY_API_KEY_REVOKED',
  KEY_INVALID: 'WILENNY_API_KEY_INVALID',
  KEY_LEVEL_ESCALATION_FORBIDDEN: 'WILENNY_API_KEY_LEVEL_ESCALATION_FORBIDDEN',
  KEY_LEVEL_INVALID: 'WILENNY_API_KEY_LEVEL_INVALID',
  OWNER_NOT_FOUND: 'WILENNY_API_KEY_OWNER_NOT_FOUND',
} as const;

export type WilennyApiKeyExceptionCodeType =
  (typeof WilennyApiKeyExceptionCode)[keyof typeof WilennyApiKeyExceptionCode];

const getUserFriendlyMessage = (
  code: WilennyApiKeyExceptionCodeType,
): MessageDescriptor => {
  switch (code) {
    case WilennyApiKeyExceptionCode.KEY_NOT_FOUND:
      return msg`Wilenny API key not found.`;
    case WilennyApiKeyExceptionCode.KEY_REVOKED:
      return msg`This Wilenny API key has been revoked and can no longer be used.`;
    case WilennyApiKeyExceptionCode.KEY_INVALID:
      return msg`This Wilenny API key is not valid.`;
    case WilennyApiKeyExceptionCode.KEY_LEVEL_ESCALATION_FORBIDDEN:
      return msg`A Wilenny API key cannot raise its own permission level.`;
    case WilennyApiKeyExceptionCode.KEY_LEVEL_INVALID:
      return msg`Permission level must be 1, 2 or 3.`;
    case WilennyApiKeyExceptionCode.OWNER_NOT_FOUND:
      return msg`The owner of this Wilenny API key was not found.`;
    default:
      assertUnreachable(code);
  }
};

const getStatusCode = (code: WilennyApiKeyExceptionCodeType): number => {
  switch (code) {
    case WilennyApiKeyExceptionCode.KEY_NOT_FOUND:
      return 404;
    case WilennyApiKeyExceptionCode.KEY_REVOKED:
    case WilennyApiKeyExceptionCode.KEY_INVALID:
      return 401;
    case WilennyApiKeyExceptionCode.KEY_LEVEL_ESCALATION_FORBIDDEN:
      return 403;
    case WilennyApiKeyExceptionCode.KEY_LEVEL_INVALID:
      return 400;
    case WilennyApiKeyExceptionCode.OWNER_NOT_FOUND:
      return 404;
    default:
      assertUnreachable(code);
  }
};

export class WilennyApiKeyException extends CustomException<string> {
  constructor(message: string, code: WilennyApiKeyExceptionCodeType) {
    super(message, code, {
      userFriendlyMessage: getUserFriendlyMessage(code),
      statusCode: getStatusCode(code),
    });
  }
}
