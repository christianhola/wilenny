import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export type RichTextValue = {
  blocknote: string | null;
  markdown: string | null;
  tiptap: string;
};

export type PageRecord = ObjectRecord & {
  title: string | null;
  icon: string | null;
  coverImageUrl: string | null;
  coverPosition: number | null;
  isLocked: boolean | null;
  parentPageId: string | null;
  position?: string;
};

export type BlockRecord = ObjectRecord & {
  pageId: string | null;
  type: string | null;
  content: RichTextValue | null;
  position?: string;
};
