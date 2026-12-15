import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { Trans, useLingui } from '@lingui/react/macro';
import { IconLifebuoy } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';
import { EmptyState } from '@/ui/feedback/empty-state/components/EmptyState';
import { AnimatedPlaceholder } from '@/ui/feedback/empty-state/components/AnimatedPlaceholder/AnimatedPlaceholder';

export const HelpPage = () => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <>
      <PageTitle title={t`Help | Wilenny`} />
      <PageCardLayout
        header={
          <PageCardHeader
            icon={<IconLifebuoy size={theme.icon.size.md} />}
            title={t`Help`}
          />
        }
      >
        <EmptyState.Root>
          <AnimatedPlaceholder type="noWidgets" />
          <EmptyState.Content>
            <EmptyState.Title>
              <Trans>Help is coming soon</Trans>
            </EmptyState.Title>
            <EmptyState.Description>
              <Trans>Wilenny help will be available here soon.</Trans>
            </EmptyState.Description>
          </EmptyState.Content>
        </EmptyState.Root>
      </PageCardLayout>
    </>
  );
};
