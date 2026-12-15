import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';

type SettingsAdminVersionDisplayProps = {
  version: string | undefined | null;
  loading: boolean;
  noVersionMessage: string;
};

export const SettingsAdminVersionDisplay = ({
  version,
  loading,
  noVersionMessage,
}: SettingsAdminVersionDisplayProps) => {
  const { t } = useLingui();

  if (loading) {
    return <>{t`Loading...`}</>;
  }

  if (!isNonEmptyString(version)) {
    return <>{noVersionMessage}</>;
  }

  // The version is shown as plain text: the upstream Docker repository is
  // no longer the source for Wilenny builds, so there is nothing to link to.
  return <>{version}</>;
};
