export type CreateSubPageHandler = (options?: {
  open?: boolean;
}) => Promise<string | null>;

let handler: CreateSubPageHandler | null = null;

export const setCreateSubPageHandler = (
  next: CreateSubPageHandler | null,
) => {
  handler = next;
};

export const getCreateSubPageHandler = (): CreateSubPageHandler | null =>
  handler;

let openHandler: ((pageId: string) => void) | null = null;

export const setOpenSubPageHandler = (next: ((pageId: string) => void) | null) => {
  openHandler = next;
};

export const getOpenSubPageHandler = (): ((pageId: string) => void) | null =>
  openHandler;
