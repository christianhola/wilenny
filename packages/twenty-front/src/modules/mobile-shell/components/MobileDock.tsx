import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import {
  IconArrowUpRight,
  IconHome,
  IconInbox,
  IconTable,
  IconUser,
  type IconComponent,
} from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { MOBILE_NAVIGATION_BAR_PADDING } from '@/navigation/constants/MobileNavigationBarPadding';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';

type MobileDockPanelRow = {
  label: string;
  Icon: IconComponent;
  onClick: () => void;
};

type MobileDockItem = {
  id: string;
  label: string;
  Icon: IconComponent;
  rows: MobileDockPanelRow[];
};

const DOCK_PANEL_SPRING = {
  type: 'spring' as const,
  duration: 0.25,
  bounce: 0.12,
};

const StyledDockContainer = styled.div`
  align-items: center;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  left: 0;
  padding: ${MOBILE_NAVIGATION_BAR_PADDING};
  padding-bottom: calc(
    ${MOBILE_NAVIGATION_BAR_PADDING} + env(safe-area-inset-bottom, 0px)
  );
  pointer-events: none;
  position: absolute;
  right: 0;
  z-index: ${RootStackingContextZIndices.MobileNavigationBar};

  @media print {
    display: none;
  }
`;

const StyledBackdrop = styled.div`
  background: transparent;
  inset: 0;
  pointer-events: auto;
  position: fixed;
  z-index: ${RootStackingContextZIndices.MobileNavigationBar - 1};
`;

const StyledPanel = styled(motion.div)`
  max-width: min(380px, 100%);
  overflow: hidden;
  width: 100%;
`;

const StyledPanelCard = styled.div`
  backdrop-filter: ${themeCssVariables.blur.strong};
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.lg};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledPanelTitle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  letter-spacing: 0.08em;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-transform: uppercase;
`;

const StyledPanelRow = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[2]};
  text-align: left;
  width: 100%;

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: -2px;
  }
`;

const StyledPanelRowLabel = styled.span`
  flex: 1;
`;

const StyledDockCard = styled.nav`
  align-items: center;
  backdrop-filter: ${themeCssVariables.blur.strong};
  background: ${themeCssVariables.background.transparent.primary};
  border: 1px solid ${themeCssVariables.border.color.transparentStrong};
  border-radius: ${themeCssVariables.border.radius.pill};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[1]};
  pointer-events: auto;
  width: max-content;
`;

const dockButtonClassName = css`
  block-size: ${themeCssVariables.spacing[10]};
  inline-size: ${themeCssVariables.spacing[10]};

  &[data-active='true'] {
    background: ${themeCssVariables.background.transparent.medium};
    color: ${themeCssVariables.font.color.primary};
  }
`;

export const MobileDock = () => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { alphaSortedActiveNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [panelContentHeight, setPanelContentHeight] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const panelContentRef = useRef<HTMLDivElement>(null);

  const closePanel = useCallback(() => setActiveItemId(null), []);

  useEffect(() => {
    if (activeItemId === null) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePanel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeItemId, closePanel]);

  useLayoutEffect(() => {
    const panelContent = panelContentRef.current;

    if (!panelContent) {
      setPanelContentHeight(0);
      return;
    }

    const updateHeight = () => setPanelContentHeight(panelContent.offsetHeight);

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);

    resizeObserver.observe(panelContent);

    return () => resizeObserver.disconnect();
  }, [activeItemId]);

  const recordsRows: MobileDockPanelRow[] =
    alphaSortedActiveNonSystemObjectMetadataItems
      .slice(0, 3)
      .map((objectMetadataItem) => ({
        label: objectMetadataItem.labelPlural,
        Icon: IconTable,
        onClick: () => navigate(`/objects/${objectMetadataItem.namePlural}`),
      }));

  const dockItems: MobileDockItem[] = [
    {
      id: 'home',
      label: 'Home',
      Icon: IconHome,
      rows: [
        {
          label: 'Home',
          Icon: IconHome,
          onClick: () => navigate(AppPath.Home),
        },
        {
          label: 'Getting started',
          Icon: IconArrowUpRight,
          onClick: () => navigate(AppPath.GettingStarted),
        },
      ],
    },
    {
      id: 'inbox',
      label: 'Inbox',
      Icon: IconInbox,
      rows: [
        {
          label: 'Inbox',
          Icon: IconInbox,
          onClick: () => navigate(AppPath.AiChatInbox.replace(':threadId?', '')),
        },
        {
          label: 'Settings',
          Icon: IconUser,
          onClick: () =>
            navigate(getSettingsPath(SettingsPath.ProfilePage)),
        },
      ],
    },
    {
      id: 'records',
      label: 'Records',
      Icon: IconTable,
      rows:
        recordsRows.length > 0
          ? recordsRows
          : [
              {
                label: 'Home',
                Icon: IconHome,
                onClick: () => navigate(AppPath.Home),
              },
            ],
    },
    {
      id: 'profile',
      label: 'Profile',
      Icon: IconUser,
      rows: [
        {
          label: 'My profile',
          Icon: IconUser,
          onClick: () => navigate(getSettingsPath(SettingsPath.ProfilePage)),
        },
        {
          label: 'Settings',
          Icon: IconUser,
          onClick: () => navigate(`/${AppPath.Settings}`),
        },
      ],
    },
  ];

  const activeItem = dockItems.find((item) => item.id === activeItemId);

  const handleDockItemClick = (itemId: string) => {
    setActiveItemId((currentItemId) =>
      currentItemId === itemId ? null : itemId,
    );
  };

  const panelTransition = prefersReducedMotion
    ? { duration: 0 }
    : DOCK_PANEL_SPRING;

  return (
    <StyledDockContainer ref={containerRef}>
      {activeItem && (
        <StyledBackdrop aria-hidden="true" onClick={closePanel} />
      )}
      <StyledPanel
        animate={activeItem ? 'open' : 'closed'}
        initial={false}
        variants={{
          open: { height: panelContentHeight, opacity: 1 },
          closed: { height: 0, opacity: 0 },
        }}
        transition={panelTransition}
        aria-hidden={activeItem ? undefined : true}
        inert={activeItem ? undefined : true}
      >
        <StyledPanelCard>
          <div ref={panelContentRef}>
            {activeItem && (
              <>
                <StyledPanelTitle>{activeItem.label}</StyledPanelTitle>
                {activeItem.rows.map((row) => (
                  <StyledPanelRow
                    key={`${activeItem.id}-${row.label}`}
                    type="button"
                    onClick={() => {
                      closePanel();
                      row.onClick();
                    }}
                  >
                    <row.Icon size={16} aria-hidden />
                    <StyledPanelRowLabel>{row.label}</StyledPanelRowLabel>
                  </StyledPanelRow>
                ))}
              </>
            )}
          </div>
        </StyledPanelCard>
      </StyledPanel>
      <StyledDockCard aria-label="Mobile dock">
        {dockItems.map((item) => (
          <IconButton
            key={item.id}
            className={dockButtonClassName}
            variant="ghost"
            shape="round"
            aria-label={item.label}
            aria-expanded={activeItemId === item.id}
            data-active={activeItemId === item.id}
            onClick={() => handleDockItemClick(item.id)}
          >
            <item.Icon size={20} aria-hidden />
          </IconButton>
        ))}
      </StyledDockCard>
    </StyledDockContainer>
  );
};
