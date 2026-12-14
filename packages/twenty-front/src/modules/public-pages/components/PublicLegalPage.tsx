import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { AppPath } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';

import {
  FaqAccordion,
  GradientHeading,
  HighlightedText,
  RandomizedText,
  SectionAccordion,
  Signature,
  WordMarquee,
} from '@/public-pages/components/LegalPageEffects';

const StyledPage = styled.div`
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  font-family: ${themeCssVariables.font.family};
  height: calc(100dvh / var(--t-zoom, 1));
  overflow-y: auto;
  position: relative;
  width: 100%;
`;

const StyledNav = styled.header`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  justify-content: space-between;
  margin: 0 auto;
  max-width: 860px;
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[6]};
  width: 100%;

  @media (max-width: 640px) {
    padding-left: ${themeCssVariables.spacing[4]};
    padding-right: ${themeCssVariables.spacing[4]};
  }
`;

const StyledBrand = styled.a`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  font-size: 16px;
  font-weight: ${themeCssVariables.font.weight.semiBold};
  gap: ${themeCssVariables.spacing[2]};
  letter-spacing: -0.02em;
  text-decoration: none;

  & > img {
    height: 26px;
    object-fit: contain;
    width: 26px;
  }
`;

const StyledNavLinks = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[5]};

  & > a {
    color: ${themeCssVariables.font.color.tertiary};
    font-size: 13.5px;
    text-decoration: none;

    &:hover {
      color: ${themeCssVariables.font.color.primary};
    }
  }
`;

const StyledColumn = styled.div`
  margin: 0 auto;
  max-width: 860px;
  padding: 0 ${themeCssVariables.spacing[6]};
  width: 100%;

  @media (max-width: 640px) {
    padding-left: ${themeCssVariables.spacing[4]};
    padding-right: ${themeCssVariables.spacing[4]};
  }
`;

const StyledHero = styled.section`
  border-bottom: 1px solid ${themeCssVariables.border.color.medium};
  padding: clamp(40px, 6vw, 64px) 0 ${themeCssVariables.spacing[6]};
`;

const StyledHeroText = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: 15.5px;
  line-height: 1.65;
  margin: ${themeCssVariables.spacing[4]} 0 0;
  max-width: 640px;
`;

const StyledMeta = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: 13px;
  margin: ${themeCssVariables.spacing[5]} 0 0;
`;

const StyledSummary = styled.p`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.primary};
  font-size: 17px;
  line-height: 1.6;
  margin: 0;
  padding: ${themeCssVariables.spacing[6]} 0;
`;

const StyledBody = styled.div`
  display: block;
  padding: ${themeCssVariables.spacing[3]} 0 ${themeCssVariables.spacing[4]};
`;

const StyledToc = styled.nav`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[4]} 0 ${themeCssVariables.spacing[5]};

  & > span {
    color: ${themeCssVariables.font.color.tertiary};
    flex: 1 0 100%;
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  & > a {
    color: ${themeCssVariables.font.color.secondary};
    font-size: 13.5px;
    line-height: 1.4;
    text-decoration: none;

    &:hover {
      color: ${themeCssVariables.font.color.primary};
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
`;

const StyledSections = styled.div`
  min-width: 0;
`;

const StyledFaqSection = styled.section`
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  margin-top: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[7]} 0 ${themeCssVariables.spacing[3]};

  & > h2 {
    color: ${themeCssVariables.font.color.primary};
    font-size: 20px;
    font-weight: ${themeCssVariables.font.weight.semiBold};
    letter-spacing: -0.02em;
    margin: 0 0 ${themeCssVariables.spacing[2]};
  }

  & > p {
    color: ${themeCssVariables.font.color.tertiary};
    font-size: 14px;
    margin: 0 0 ${themeCssVariables.spacing[6]};
  }
`;

const StyledOutro = styled.section`
  align-items: flex-end;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[5]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[7]} 0 ${themeCssVariables.spacing[8]};

  & > div > h3 {
    color: ${themeCssVariables.font.color.primary};
    font-size: 18px;
    font-weight: ${themeCssVariables.font.weight.semiBold};
    letter-spacing: -0.02em;
    margin: 0 0 ${themeCssVariables.spacing[2]};
  }

  & > div > p {
    color: ${themeCssVariables.font.color.secondary};
    font-size: 15px;
    line-height: 1.65;
    margin: 0;
    max-width: 460px;
  }

  & a {
    color: ${themeCssVariables.font.color.primary};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

const StyledFooter = styled.footer`
  align-items: center;
  border-top: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-wrap: wrap;
  font-size: 13px;
  gap: ${themeCssVariables.spacing[3]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[5]} 0 ${themeCssVariables.spacing[8]};

  & a {
    color: ${themeCssVariables.font.color.secondary};
    text-decoration: none;

    &:hover {
      color: ${themeCssVariables.font.color.primary};
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
`;

const StyledFooterLinks = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[4]};
`;

export type LegalPageSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  extra?: ReactNode;
};

export type LegalPageProps = {
  badge: string;
  title: string;
  heroText: string;
  highlight: string;
  updatedAt: string;
  marqueeWords: string[];
  sections: LegalPageSection[];
  faqs: { question: string; answer: string }[];
  otherPage: { label: string; path: string };
  contactEmail: string;
  extra?: ReactNode;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const PublicLegalPage = ({
  badge,
  title,
  heroText,
  highlight,
  updatedAt,
  marqueeWords,
  sections,
  faqs,
  otherPage,
  contactEmail,
  extra,
}: LegalPageProps) => {
  return (
    <StyledPage>
      <StyledNav>
        <StyledBrand href={AppPath.SignInUp}>
          <img
            src={`${window.location.origin}/images/branding/wilenny-creature-512.png`}
            alt="Wilenny"
          />
          Wilenny
        </StyledBrand>
        <StyledNavLinks>
          <a href={AppPath.SignInUp}>Sign in</a>
          <a href={otherPage.path}>{otherPage.label}</a>
        </StyledNavLinks>
      </StyledNav>

      <StyledColumn>
        <StyledHero>
          <GradientHeading>{title}</GradientHeading>
          <StyledHeroText>
            <RandomizedText>{heroText}</RandomizedText>
          </StyledHeroText>
          <StyledMeta>
            Last updated: {updatedAt} · {badge} · Wilenny, Inc.
          </StyledMeta>
        </StyledHero>

        <WordMarquee words={marqueeWords} />

        <StyledSummary>
          <HighlightedText>{highlight}</HighlightedText>
        </StyledSummary>

        <StyledBody>
          <StyledToc aria-label="On this page">
            <span>On this page</span>
            {sections.map((section) => (
              <a
                key={section.heading}
                href={`#${slugify(section.heading)}`}
                onClick={(event) => {
                  event.preventDefault();
                  const target = document.getElementById(
                    slugify(section.heading),
                  );
                  if (!target) {
                    return;
                  }
                  const trigger = target.querySelector('button');
                  if (
                    trigger &&
                    trigger.getAttribute('aria-expanded') !== 'true'
                  ) {
                    trigger.click();
                  }
                  target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
              >
                {section.heading}
              </a>
            ))}
          </StyledToc>
          <StyledSections>
            <SectionAccordion
              sections={sections.map((section) => ({
                heading: section.heading,
                paragraphs: section.paragraphs,
                bullets: section.bullets,
                extra: section.extra,
              }))}
            />
            {extra}
          </StyledSections>
        </StyledBody>

        <StyledFaqSection>
          <h2>Questions, answered</h2>
          <p>The short answers to the things people ask us most.</p>
          <FaqAccordion items={faqs} />
        </StyledFaqSection>

        <StyledOutro>
          <div>
            <h3>Still need a hand?</h3>
            <p>
              Write to{' '}
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a> and a
              person from the team will answer.
            </p>
          </div>
          <Signature name="Wilenny" role="The Wilenny team" />
        </StyledOutro>

        <StyledFooter>
          <span>© 2026 Wilenny, Inc. All rights reserved.</span>
          <StyledFooterLinks>
            <a href={AppPath.PrivacyPolicy}>Privacy Policy</a>
            <a href={AppPath.Terms}>Terms of Service</a>
            <a href={AppPath.SignInUp}>Sign in</a>
          </StyledFooterLinks>
        </StyledFooter>
      </StyledColumn>
    </StyledPage>
  );
};
