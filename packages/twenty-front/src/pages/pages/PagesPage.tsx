import { PageEditor } from '@/pages/components/PageEditor';
import { PagesNavigationDrawerSection } from '@/pages/components/PagesNavigationDrawerSection';
import { usePages } from '@/pages/hooks/usePages';
import { PageObjectsErrorState } from '@/pages/components/PageObjectsErrorState';
import { getMissingObjectNames, PAGE_CORE_OBJECT_NAMES } from '@/pages/utils/pageObjectAvailability';
import { isMinimalMetadataReadyState } from '@/metadata-store/states/isMinimalMetadataReadyState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconArrowLeft } from 'twenty-ui/icon';
import { LightIconButton } from 'twenty-ui/components/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';
import { PageContainer } from '@/ui/layout/page/components/PageContainer';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';

const StyledMobileTree = styled.div`
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[4]};
  width: 100%;
`;

const StyledMobileHeader = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledMessage = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[8]};
  text-align: center;
`;

const PagesPageContent = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const isMobile = useIsMobile();
  const { pageId } = useParams<{ pageId: string }>();
  const { pages, isLoadingPages, pagesError, refetchPages } = usePages();
  const [isMobileTreeOpen, setIsMobileTreeOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) {
      setIsMobileTreeOpen(false);
    }
  }, [isMobile]);

  useEffect(() => {
    if (isMobile && !isDefined(pageId)) {
      setIsMobileTreeOpen(true);
    }
  }, [isMobile, pageId]);

  const activePage = pages.find((page) => page.id === pageId);

  if (isMobile && isMobileTreeOpen) {
    return (
      <>
        <PageTitle title={t`Pages`} />
        <StyledMobileTree>
          <PagesNavigationDrawerSection
            onNavigate={() => setIsMobileTreeOpen(false)}
          />
        </StyledMobileTree>
      </>
    );
  }

  if (isDefined(pagesError)) {
    return (
      <>
        <PageTitle title={t`Pages`} />
        <StyledMessage role="alert" data-testid="pages-error">
          {pagesError.message || t`Could not load pages.`}
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => void refetchPages()}
              style={{
                background: 'transparent',
                border: '1px solid currentColor',
                borderRadius: 4,
                color: 'inherit',
                cursor: 'pointer',
                font: 'inherit',
                padding: '4px 10px',
              }}
            >
              {t`Retry`}
            </button>
          </div>
        </StyledMessage>
      </>
    );
  }

  if (!isDefined(pageId)) {
    return (
      <>
        <PageTitle title={t`Pages`} />
        <StyledMessage>
          {isLoadingPages ? t`Loading pages…` : t`Create a page to get started`}
        </StyledMessage>
      </>
    );
  }

  if (!isLoadingPages && !isDefined(activePage)) {
    return (
      <>
        <PageTitle title={t`Page not found`} />
        <StyledMessage>{t`This page does not exist.`}</StyledMessage>
      </>
    );
  }

  return (
    <>
      <PageTitle
        title={
          activePage?.title?.trim()
            ? activePage.title
            : t`Untitled`
        }
      />
      <PageContainer>
        {isMobile && (
          <StyledMobileHeader>
            <LightIconButton
              size="sm"
              emphasis="subtle"
              aria-label={t`Back to pages`}
              onClick={() => setIsMobileTreeOpen(true)}
            >
              <IconArrowLeft size={theme.icon.size.md} />
            </LightIconButton>
          </StyledMobileHeader>
        )}
        {isDefined(activePage) ? (
          <PageEditor key={activePage.id} page={activePage} />
        ) : (
          <StyledMessage>{t`Loading page…`}</StyledMessage>
        )}
      </PageContainer>
    </>
  );
};

export const PagesPage = () => {
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();
  const isMetadataReady = useAtomStateValue(isMinimalMetadataReadyState);
  const availableSingularNames = useMemo(
    () => objectMetadataItems.map((objectMetadataItem) => objectMetadataItem.nameSingular),
    [objectMetadataItems],
  );
  const missingCoreObjects = useMemo(
    () => getMissingObjectNames(availableSingularNames, PAGE_CORE_OBJECT_NAMES),
    [availableSingularNames],
  );

  if (!isMetadataReady) {
    return (
      <>
        <PageTitle title={t`Pages`} />
        <StyledMessage>{t`Loading pages…`}</StyledMessage>
      </>
    );
  }

  if (missingCoreObjects.length > 0) {
    return (
      <>
        <PageTitle title={t`Pages`} />
        <PageObjectsErrorState missingObjects={missingCoreObjects} />
      </>
    );
  }

  return <PagesPageContent />;
};
