import { AppPath } from 'twenty-shared/types';
import { type DocumentationPath } from 'twenty-shared/constants';

// Wilenny has no external documentation site yet. Every former link to the
// upstream docs now lands on the internal help page. The locale/path
// arguments are accepted (and ignored) so existing callers do not change.
export const getDocumentationUrl = (_params?: {
  locale?: string | null;
  path?: DocumentationPath | string;
}): string => AppPath.Help;
