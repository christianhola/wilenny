import { type PageRecord } from '@/pages/types/PageBlockRecord';

export type PageTreeNode = {
  page: PageRecord;
  children: PageTreeNode[];
  depth: number;
};

export const buildPageTree = (pages: PageRecord[]): PageTreeNode[] => {
  const byId = new Map<string, PageTreeNode>();
  const roots: PageTreeNode[] = [];

  for (const page of pages) {
    byId.set(page.id, { page, children: [], depth: 0 });
  }

  for (const page of pages) {
    const node = byId.get(page.id);
    if (!node) continue;
    const parentId = page.parentPageId;
    const parentNode = parentId ? byId.get(parentId) : undefined;
    if (parentNode && parentId !== page.id) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: PageTreeNode[], depth: number) => {
    nodes.sort((a, b) => {
      const titleA = a.page.title ?? '';
      const titleB = b.page.title ?? '';
      return titleA.localeCompare(titleB);
    });
    for (const node of nodes) {
      node.depth = depth;
      sortNodes(node.children, depth + 1);
    }
  };

  sortNodes(roots, 0);
  return roots;
};

export const getPageDepth = (pages: PageRecord[], pageId: string): number => {
  const byId = new Map(pages.map((c) => [c.id, c]));
  let depth = 1;
  let current = byId.get(pageId);
  const seen = new Set<string>();
  while (current?.parentPageId && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = byId.get(current.parentPageId);
    if (!parent) break;
    depth += 1;
    current = parent;
  }
  return depth;
};

export const getAncestorChain = (
  pages: PageRecord[],
  pageId: string,
): PageRecord[] => {
  const byId = new Map(pages.map((c) => [c.id, c]));
  const chain: PageRecord[] = [];
  const seen = new Set<string>();
  let current = byId.get(pageId);
  while (current?.parentPageId && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = byId.get(current.parentPageId);
    if (!parent) break;
    chain.unshift(parent);
    current = parent;
  }
  return chain;
};

export const getDescendantIds = (
  pages: PageRecord[],
  pageId: string,
): Set<string> => {
  const childrenByParentId = new Map<string, string[]>();
  for (const page of pages) {
    if (page.parentPageId) {
      const siblings = childrenByParentId.get(page.parentPageId) ?? [];
      siblings.push(page.id);
      childrenByParentId.set(page.parentPageId, siblings);
    }
  }

  const descendants = new Set<string>();
  const stack = [...(childrenByParentId.get(pageId) ?? [])];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || descendants.has(current)) continue;
    descendants.add(current);
    stack.push(...(childrenByParentId.get(current) ?? []));
  }
  return descendants;
};

export const filterPagesByTitle = (
  pages: PageRecord[],
  query: string,
): PageRecord[] => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return pages;
  return pages.filter((page) =>
    (page.title ?? '').toLowerCase().includes(normalized),
  );
};
