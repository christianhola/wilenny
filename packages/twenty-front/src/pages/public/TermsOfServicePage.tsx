import { PublicLegalPage } from '@/public-pages/components/PublicLegalPage';

export const TermsOfServicePage = () => (
  <PublicLegalPage
    badge="Legal"
    title="Terms of Service"
    heroText="These terms are the agreement between you and Wilenny when you use the app, the workspace and any connected service."
    highlight="Simple rules: pay for what you use, keep your account safe, and do not use Wilenny to harm other people."
    updatedAt="December 12, 2026"
    marqueeWords={[
      'Your content',
      'Your rules',
      'Fair billing',
      'No lock-in',
      'Data export',
      'Secure by default',
    ]}
    contactEmail="legal@wilenny.com"
    otherPage={{ label: 'Privacy Policy', path: '/privacy-policy' }}
    sections={[
      {
        heading: 'The agreement',
        paragraphs: [
          'By creating an account or using Wilenny you accept these terms. If you use Wilenny for a company, you confirm that you can accept these terms for that company.',
          'If you do not agree with the terms, do not use the service. If you already have an account, you can delete it at any time.',
        ],
      },
      {
        heading: 'Your account',
        bullets: [
          'You must be at least 16 years old and give accurate information.',
          'One person per account. Do not share your password or session with other people.',
          'You are responsible for the activity in your account. Tell us at once if you suspect unauthorized access.',
          'We may require email verification and, for some plans, two-factor authentication.',
        ],
      },
      {
        heading: 'Workspaces and members',
        paragraphs: [
          'A workspace is the shared space of your team. Workspace admins control membership, permissions, integrations and billing. If you join a workspace, the admins can see and manage the data in it.',
          'If you leave a workspace, your access ends but the records you added stay with the workspace, because they belong to the team.',
        ],
      },
      {
        heading: 'Acceptable use',
        bullets: [
          'Do not break the law or help others break it.',
          'Do not send spam or bulk email that the recipients did not agree to receive.',
          'Do not upload malware or try to gain access to systems that are not yours.',
          'Do not scrape, resell or copy the service to build a competing product.',
          'Do not overload the service with automated traffic that is not part of normal use.',
          'Do not use Wilenny to store data you are not allowed to hold, such as stolen records.',
        ],
      },
      {
        heading: 'Your content and our software',
        paragraphs: [
          'You own your content. We claim no ownership over the records, notes, files and emails that you add to a workspace.',
          'You grant us a limited license to store, process and display your content only to provide the service that you asked for.',
          'We own Wilenny: the software, the interface, the brand and the documentation. These terms do not give you a license to our code or our trademarks.',
        ],
      },
      {
        heading: 'Connected services',
        paragraphs: [
          'Wilenny can connect to third-party services such as email, calendar and identity providers. Those services have their own terms and privacy policies. We do not control them and we are not responsible for their behavior.',
          'You can disconnect an integration at any time from workspace settings. After disconnecting, we stop syncing new data.',
        ],
      },
      {
        heading: 'Plans and billing',
        bullets: [
          'Paid plans are billed monthly or annually in advance, per active member.',
          'Plans renew automatically until you cancel. You can cancel from billing settings before the next renewal date.',
          'Prices can change with at least 30 days of notice before your next renewal.',
          'Fees already paid are not refunded, except where the law requires a refund.',
          'Taxes are added where applicable. You are responsible for them.',
        ],
      },
      {
        heading: 'Free plan',
        paragraphs: [
          'The free plan has limits on members, records and some features. We may change those limits with notice. The free plan has no service level agreement.',
        ],
      },
      {
        heading: 'Availability and support',
        paragraphs: [
          'We work to keep Wilenny online and fast, but we do not promise uninterrupted service. Planned maintenance is announced in advance when possible.',
          'Support answers during business days. Paid plans get a faster response time, described on the plan page.',
        ],
      },
      {
        heading: 'Suspension and termination',
        paragraphs: [
          'You can stop using Wilenny and delete your account at any time. If you cancel a paid plan, the plan stays active until the end of the period you paid for.',
          'We may suspend an account that breaks these terms, that creates a security risk or that has unpaid invoices. For a breach we work to give notice and a chance to fix it, unless the risk is urgent.',
          'If we terminate your account without cause, we refund the unused part of your prepaid fees.',
        ],
      },
      {
        heading: 'Disclaimers',
        paragraphs: [
          'Wilenny is provided as is and as available. To the maximum extent the law allows, we disclaim implied warranties of merchantability, fitness for a particular purpose and non-infringement.',
          'We do not guarantee that the service will be error free, or that it will fit a specific business process without your own checks.',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'To the maximum extent the law allows, neither party is liable for indirect, incidental or consequential damages, or for lost profits, revenue or data.',
          'Our total liability under these terms is limited to the amount you paid us in the 12 months before the event that caused the claim. This limit does not apply to fraud, willful misconduct or a breach of confidentiality.',
        ],
      },
      {
        heading: 'Governing law',
        paragraphs: [
          'These terms follow the laws of the State of Delaware, United States, without regard to conflict of law rules. Disputes go to the courts of Delaware, except where local consumer law gives you a different forum.',
        ],
      },
      {
        heading: 'Changes to these terms',
        paragraphs: [
          'We can update these terms as the product evolves. For material changes we notify workspace admins by email at least 14 days before the new terms apply. If you do not agree, you can stop using the service before that date.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'For legal questions, write to legal@wilenny.com. For account or billing questions, write to support@wilenny.com.',
        ],
      },
    ]}
    faqs={[
      {
        question: 'Do I own the data in my workspace?',
        answer:
          'Yes. You own your content. We store and process it only to run the service for you.',
      },
      {
        question: 'Can I cancel at any time?',
        answer:
          'Yes. Cancel from billing settings. The paid plan stays active until the end of the paid period, and then the account moves to the free plan or closes if you ask.',
      },
      {
        question: 'What happens if a team member leaves?',
        answer:
          'An admin removes the member and access ends at once. Records the member created stay with the workspace, because they belong to the team.',
      },
      {
        question: 'Can I export my data before leaving?',
        answer:
          'Yes. Admins can export records and files at any time. You do not need to ask us to unlock your data.',
      },
      {
        question: 'Do you offer a service level agreement?',
        answer:
          'Paid plans can include an uptime commitment and priority support. The free plan has no SLA.',
      },
    ]}
  />
);
