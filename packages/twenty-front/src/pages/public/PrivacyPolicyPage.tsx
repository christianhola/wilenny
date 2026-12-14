import { PublicLegalPage } from '@/public-pages/components/PublicLegalPage';
import {
  SUBPROCESSORS,
  SubprocessorLogoGrid,
} from '@/public-pages/components/SubprocessorLogos';

export const PrivacyPolicyPage = () => (
  <PublicLegalPage
    badge="Legal"
    title="Privacy Policy"
    heroText="This page explains what Wilenny collects, why we collect it, and the control you keep over your data."
    highlight="Your data stays yours. We do not sell it, and we do not train public models on it."
    updatedAt="December 12, 2026"
    marqueeWords={[
      'People',
      'Companies',
      'Pipelines',
      'Tasks',
      'Notes',
      'Workflows',
      'Emails',
      'Reports',
    ]}
    contactEmail="privacy@wilenny.com"
    otherPage={{ label: 'Terms of Service', path: '/terms' }}
    sections={[
      {
        heading: 'Who we are',
        paragraphs: [
          'Wilenny is a customer relationship workspace. It stores the people, companies, deals, tasks and notes that your team works with every day.',
          'Wilenny, Inc. is the data controller for the account data you give us when you sign up. For the content your team creates inside a workspace, your workspace is the controller and Wilenny acts as the processor.',
        ],
      },
      {
        heading: 'Information you give us',
        bullets: [
          'Account details: your name, work email, profile photo and password hash.',
          'Workspace content: records, notes, comments and files that you or your team add.',
          'Connected data: emails, calendar events or contacts, only when you connect an integration and grant access.',
          'Billing details: company name, address and tax identifiers. Card data goes straight to our payment processor and never touches our servers.',
          'Support messages, feedback and survey replies that you send to us.',
        ],
      },
      {
        heading: 'Information we collect automatically',
        bullets: [
          'Log data such as IP address, browser, operating system, request time and error traces.',
          'Product usage events, for example which pages load slowly or which feature fails, so we can fix it.',
          'Cookies and local storage for the session, your theme choice and language. We do not use advertising cookies.',
        ],
      },
      {
        heading: 'How we use your information',
        bullets: [
          'To create your account, sign you in and keep your session secure.',
          'To run the workspace: store and show your records, send invitations and notifications.',
          'To send transactional email, such as email verification, password reset and security alerts.',
          'To provide support and answer your requests.',
          'To detect abuse, fraud and attacks, and to keep the service available.',
          'To improve the product through aggregated, de-identified usage statistics.',
        ],
      },
      {
        heading: 'Legal bases',
        paragraphs: [
          'Where the GDPR applies, we rely on these legal bases: performance of a contract for the service you asked for; legitimate interests for security, abuse prevention and product improvement; consent for optional integrations and marketing email; and legal obligation for tax and accounting records.',
        ],
      },
      {
        heading: 'Sharing and subprocessors',
        paragraphs: [
          'We share data only with providers that help us run Wilenny, and only what each provider needs. The current subprocessors are Supabase (managed database), Railway (application hosting), Vercel (frontend hosting), Cloudflare (CDN, DNS and security), Stripe (payments), Resend (email) and Sentry (error monitoring).',
          'We do not sell personal data. We do not share it for advertising. We disclose data when a valid legal request requires it, and we tell you unless the law forbids it.',
        ],
        extra: <SubprocessorLogoGrid items={SUBPROCESSORS} />,
      },
      {
        heading: 'Retention',
        paragraphs: [
          'We keep your account and workspace content while your account is active. If you delete your account, we remove your content within 30 days, and backups roll over within 90 days.',
          'We keep billing and tax records for the period the law requires, usually 7 years. Support conversations are kept for 24 months.',
        ],
      },
      {
        heading: 'Security',
        bullets: [
          'Traffic is encrypted with TLS in transit, and data is encrypted at rest.',
          'Access to production data is limited to the engineers who need it, with logging and review.',
          'Each workspace is isolated, and permissions are enforced on the server, not only in the interface.',
          'We monitor for anomalies and patch critical vulnerabilities with priority.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'You can access, correct, export, restrict or delete your personal data. You can also object to processing based on legitimate interests and withdraw consent at any time.',
          'Send the request to privacy@wilenny.com from the email of your account. We answer within 30 days. If you are in the EU or UK, you may also complain to your local data protection authority.',
        ],
      },
      {
        heading: 'International transfers',
        paragraphs: [
          'Our providers may process data outside your country. When that happens, we rely on Standard Contractual Clauses approved by the European Commission, plus technical measures such as encryption.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: [
          'Wilenny is a business tool, not a service for children. You must be at least 16 years old to use it. If we learn that a child created an account, we delete it.',
        ],
      },
      {
        heading: 'Changes to this policy',
        paragraphs: [
          'We update this page when our practices change. For material changes we notify workspace admins by email at least 14 days before the change takes effect. The date at the top always shows the current version.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'For any privacy question, write to privacy@wilenny.com. For general support, write to support@wilenny.com.',
        ],
      },
    ]}
    faqs={[
      {
        question: 'Do you sell my data?',
        answer:
          'No. We do not sell personal data and we do not share it for advertising. We only pay providers that help us run the product.',
      },
      {
        question: 'Do you train AI models on my workspace?',
        answer:
          'No. Your workspace content is not used to train public models. If you turn on an AI feature, your data goes to the model only to answer your request.',
      },
      {
        question: 'Can I export or delete everything?',
        answer:
          'Yes. Workspace admins can export the data at any time. Delete your account and we remove the content within 30 days, with backups gone in 90 days.',
      },
      {
        question: 'Where is my data stored?',
        answer:
          'In managed Postgres databases inside the region of our hosting provider. Connections are encrypted and every workspace is isolated.',
      },
      {
        question: 'Do I need to accept cookies?',
        answer:
          'Only strictly necessary cookies are on by default, for the session and your preferences. Optional analytics cookies ask for your consent first.',
      },
    ]}
  />
);
