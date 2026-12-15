import { msg } from '@lingui/core/macro';
import { type MessageDescriptor } from '@lingui/core';

export const WILENNY_API_KEY_LEVELS = [1, 2, 3] as const;

export type WilennyApiKeyLevel = (typeof WILENNY_API_KEY_LEVELS)[number];

export const getWilennyApiKeyLevelLabel = (
  level: number,
): MessageDescriptor => {
  switch (level) {
    case 2:
      return msg`Level 2`;
    case 3:
      return msg`Level 3`;
    default:
      return msg`Level 1`;
  }
};

export const getWilennyApiKeyLevelDescription = (
  level: number,
): MessageDescriptor => {
  switch (level) {
    case 2:
      return msg`Can read and write data, but cannot change settings.`;
    case 3:
      return msg`Can read and write data and change sensitive settings. Use with care.`;
    default:
      return msg`Read only. The key can read data but cannot change anything.`;
  }
};
