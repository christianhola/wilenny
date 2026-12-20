import { GettingStartedOpenedSection } from '@/getting-started/components/GettingStartedOpenedSection';
import { PagesNavigationDrawerSection } from '@/pages/components/PagesNavigationDrawerSection';
import { MainNavigationDrawerEmptyState } from '@/navigation/components/MainNavigationDrawerEmptyState';
import { useMainNavigationDrawerEmptyState } from '@/navigation/hooks/useMainNavigationDrawerEmptyState';
import { NavigationDrawerOpenedSection } from '@/navigation-menu-item/display/sections/components/NavigationDrawerOpenedSection';
import { NAVIGATION_DRAWER_SECTIONS_GAP } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerSectionsGap';
import { NavigationDrawerWorkspaceSectionSkeletonLoader } from '@/object-metadata/components/NavigationDrawerWorkspaceSectionSkeletonLoader';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';
import { NavigationDrawerSectionTitle } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSectionTitle';
import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';

import { styled } from '@linaria/react';
import { lazy, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';

const NavigationMenuTabContent = lazy(() =>
  import('@/navigation-menu-item/display/containers/components/NavigationMenuTabContent').then(
    (module) => ({
      default: module.NavigationMenuTabContent,
    }),
  ),
);

const StyledScrollableItemsContainer = styled.div<{ isFullHeight: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${NAVIGATION_DRAWER_SECTIONS_GAP};
  height: ${({ isFullHeight }) => (isFullHeight ? '100%' : 'auto')};
`;

export const MainNavigationDrawerScrollableItems = () => {
  const { t } = useLingui();
  const location = useLocation();
  const { activeNavigationMenuTab, emptyStateReason, isEditingEmptyTab } =
    useMainNavigationDrawerEmptyState();
  const skillsPath = getAppPath(AppPath.Skills);
  const isSkillsActive =
    location.pathname === skillsPath || location.pathname.startsWith(`${skillsPath}/`);
  const isNavigationContentShown = !isDefined(emptyStateReason);
  const isEmptyStateShown = !isNavigationContentShown || isEditingEmptyTab;

  const emptyState = isEmptyStateShown && (
    <MainNavigationDrawerEmptyState
      reason={emptyStateReason ?? 'empty-tab'}
      containerId={activeNavigationMenuTab?.id ?? null}
    />
  );

  if (isDefined(activeNavigationMenuTab)) {
    return (
      <StyledScrollableItemsContainer isFullHeight={isEmptyStateShown}>
        <NavigationDrawerOpenedSection />
        <GettingStartedOpenedSection />
        <PagesNavigationDrawerSection />
        <NavigationDrawerSection>
          <NavigationDrawerSectionTitle label={t`Tienda`} />
          <NavigationDrawerItem
            label={t`Skills & Plugins`}
            Icon={IconApps}
            to={skillsPath}
            active={isSkillsActive}
          />
        </NavigationDrawerSection>
        {isNavigationContentShown && (
          <Suspense
            fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}
          >
            <NavigationMenuTabContent
              key={activeNavigationMenuTab.id}
              containerId={activeNavigationMenuTab.id}
            />
          </Suspense>
        )}
        {emptyState}
      </StyledScrollableItemsContainer>
    );
  }

  return (
    <StyledScrollableItemsContainer isFullHeight={isEmptyStateShown}>
      <NavigationDrawerOpenedSection />
      <GettingStartedOpenedSection />
      <PagesNavigationDrawerSection />
      <NavigationDrawerSection>
        <NavigationDrawerSectionTitle label={t`Tienda`} />
        <NavigationDrawerItem
          label={t`Skills & Plugins`}
          Icon={IconApps}
          to={skillsPath}
          active={isSkillsActive}
        />
      </NavigationDrawerSection>
      {isNavigationContentShown && (
        <Suspense fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}>
          <NavigationMenuTabContent containerId={null} />
        </Suspense>
      )}
      {emptyState}
    </StyledScrollableItemsContainer>
  );
};
