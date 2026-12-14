import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

// Text renders as plain text. The scramble, gradient and marker effects are
// gone: legal pages should read like a document, not a landing page.
export const RandomizedText = ({ children }: { children: string }) => (
  <span>{children}</span>
);

export const HighlightedText = ({ children }: { children: ReactNode }) => (
  <span>{children}</span>
);

export const GradientHeading = styled.h1`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.font.family};
  font-size: clamp(32px, 4.5vw, 44px);
  font-weight: ${themeCssVariables.font.weight.semiBold};
  letter-spacing: -0.025em;
  line-height: 1.12;
  margin: 0;
`;

// Decorative marquee removed. Kept as a no-op so pages need no changes.
export const WordMarquee = (_props: { words: string[] }) => null;

const StyledFaqList = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  display: flex;
  flex-direction: column;
`;

const StyledFaqItem = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
`;

const StyledFaqTrigger = styled.button`
  align-items: baseline;
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: 15.5px;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[4]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[4]} 2px;
  text-align: left;
  width: 100%;

  &:hover {
    color: ${themeCssVariables.font.color.secondary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const StyledPlus = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: block;
  flex: none;
  font-size: 18px;
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: 1;
  transition: transform 200ms ease;

  &[data-open='true'] {
    transform: rotate(45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledFaqBody = styled.div`
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 220ms ease;

  &[data-open='true'] {
    grid-template-rows: 1fr;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledFaqBodyInner = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: 15px;
  line-height: 1.65;
  overflow: hidden;

  & > div {
    max-width: 640px;
    padding: 0 2px ${themeCssVariables.spacing[4]};
  }
`;

export const FaqAccordion = ({
  items,
}: {
  items: { question: string; answer: string }[];
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <StyledFaqList>
      {items.map((item, index) => {
        const isOpen = openIndex === index;

        return (
          <StyledFaqItem key={item.question}>
            <StyledFaqTrigger
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
            >
              {item.question}
              <StyledPlus data-open={String(isOpen)} aria-hidden="true">
                +
              </StyledPlus>
            </StyledFaqTrigger>
            <StyledFaqBody data-open={String(isOpen)}>
              <StyledFaqBodyInner>
                <div>{item.answer}</div>
              </StyledFaqBodyInner>
            </StyledFaqBody>
          </StyledFaqItem>
        );
      })}
    </StyledFaqList>
  );
};

export type LegalSectionItem = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  extra?: ReactNode;
};

const StyledSectionItem = styled.div`
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  scroll-margin-top: 96px;

  &:last-child {
    border-bottom: none;
  }
`;

const StyledSectionTrigger = styled.button`
  align-items: baseline;
  background: none;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  font-family: ${themeCssVariables.font.family};
  font-size: 17px;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[4]};
  letter-spacing: -0.012em;
  line-height: 1.35;
  padding: ${themeCssVariables.spacing[5]} 2px;
  text-align: left;
  width: 100%;

  &:hover {
    color: ${themeCssVariables.font.color.secondary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.font.color.primary};
    outline-offset: 2px;
  }
`;

const StyledSectionNumber = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  flex: none;
  font-size: 13px;
  font-weight: ${themeCssVariables.font.weight.regular};
  font-variant-numeric: tabular-nums;
  width: 26px;
`;

const StyledChevron = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: block;
  flex: none;
  font-size: 15px;
  line-height: 1.35;
  margin-left: auto;
  transition: transform 200ms ease;

  &[data-open='true'] {
    transform: rotate(90deg);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledSectionBody = styled.div`
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 220ms ease;

  &[data-open='true'] {
    grid-template-rows: 1fr;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledSectionBodyInner = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: 15.5px;
  line-height: 1.7;
  overflow: hidden;
  padding-left: 42px;
  max-width: 680px;

  & > p {
    margin: 0 0 ${themeCssVariables.spacing[3]};
  }

  & > ul {
    display: flex;
    flex-direction: column;
    gap: ${themeCssVariables.spacing[2]};
    margin: 0 0 ${themeCssVariables.spacing[4]};
    padding-left: ${themeCssVariables.spacing[5]};
  }

  @media (max-width: 640px) {
    padding-left: 0;
  }
`;

export const SectionAccordion = ({
  sections,
  defaultOpen = 0,
}: {
  sections: LegalSectionItem[];
  defaultOpen?: number;
}) => {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen);

  return (
    <div>
      {sections.map((section, index) => {
        const isOpen = openIndex === index;
        return (
          <StyledSectionItem
            key={section.heading}
            id={section.heading
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '')}
          >
            <StyledSectionTrigger
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
            >
              <StyledSectionNumber aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </StyledSectionNumber>
              {section.heading}
              <StyledChevron data-open={String(isOpen)} aria-hidden="true">
                ›
              </StyledChevron>
            </StyledSectionTrigger>
            <StyledSectionBody data-open={String(isOpen)}>
              <StyledSectionBodyInner>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.bullets && (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
                {section.extra}
              </StyledSectionBodyInner>
            </StyledSectionBody>
          </StyledSectionItem>
        );
      })}
    </div>
  );
};

const StyledSignature = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: right;

  & > span:first-of-type {
    color: ${themeCssVariables.font.color.primary};
    font-size: 15px;
    font-weight: ${themeCssVariables.font.weight.medium};
    letter-spacing: -0.01em;
  }

  & > span:last-of-type {
    color: ${themeCssVariables.font.color.tertiary};
    font-size: 13px;
  }
`;

export const Signature = ({ name, role }: { name: string; role: string }) => (
  <StyledSignature>
    <span>{name}</span>
    <span>{role}</span>
  </StyledSignature>
);
