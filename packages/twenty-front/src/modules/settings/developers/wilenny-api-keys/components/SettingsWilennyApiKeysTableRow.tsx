import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { format } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';
import { Status } from 'twenty-ui/primitives/data-display';
import { useTheme } from 'twenty-ui/theme';

import { getWilennyApiKeyLevelLabel } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeyLevel';
import { type WilennyApiKey } from '@/settings/developers/wilenny-api-keys/utils/wilennyApiKeysApi';

const StyledEllipsisLabel = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledKeyPrefix = styled.span`
  font-variant-numeric: tabular-nums;
`;

const formatDateTime = (value: string | null): string =>
  isDefined(value) ? format(new Date(value), 'd MMM yyyy, HH:mm') : '-';

type SettingsWilennyApiKeysTableRowProps = {
  apiKey: WilennyApiKey;
  actions: React.ReactNode;
};

export const SettingsWilennyApiKeysTableRow = ({
  apiKey,
  actions,
}: SettingsWilennyApiKeysTableRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const isRevoked = isDefined(apiKey.revokedAt);

  const nameColor = isRevoked
    ? theme.font.color.tertiary
    : theme.font.color.primary;

  return (
    <TableRow gridAutoColumns="minmax(110px, 2fr) minmax(80px, 1fr) 70px 130px 130px 90px minmax(170px, auto)">
      <TableCell
        color={nameColor}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        <StyledEllipsisLabel>{apiKey.name}</StyledEllipsisLabel>
      </TableCell>
      <TableCell color={theme.font.color.tertiary} whiteSpace="nowrap">
        <StyledKeyPrefix>{apiKey.keyPrefix}…</StyledKeyPrefix>
      </TableCell>
      <TableCell color={theme.font.color.tertiary} whiteSpace="nowrap">
        {t(getWilennyApiKeyLevelLabel(apiKey.permissionLevel))}
      </TableCell>
      <TableCell color={theme.font.color.tertiary} whiteSpace="nowrap">
        {formatDateTime(apiKey.createdAt)}
      </TableCell>
      <TableCell color={theme.font.color.tertiary} whiteSpace="nowrap">
        {formatDateTime(apiKey.lastUsedAt)}
      </TableCell>
      <TableCell whiteSpace="nowrap">
        {isRevoked ? (
          <Status color="red" weight="medium">
            {t`Revoked`}
          </Status>
        ) : (
          <Status color="green" weight="medium">
            {t`Active`}
          </Status>
        )}
      </TableCell>
      <TableCell align="right" whiteSpace="nowrap">
        {actions}
      </TableCell>
    </TableRow>
  );
};
