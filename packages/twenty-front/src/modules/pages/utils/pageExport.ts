import { type BlockRecord } from '@/pages/types/PageBlockRecord';
import { type JSONContent } from '@tiptap/core';

const textOfNode = (node: JSONContent): string => {
  if (node.type === 'text') {
    return node.text ?? '';
  }
  const children = (node.content ?? []).map(textOfNode).join('');
  if (node.type === 'hardBreak') {
    return '\n';
  }
  return children;
};

const inlineText = (nodes: JSONContent[] | undefined): string =>
  (nodes ?? []).map(textOfNode).join('');

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const listToMarkdown = (node: JSONContent, ordered: boolean): string => {
  const lines: string[] = [];
  let index = 1;
  for (const item of node.content ?? []) {
    const text = inlineText(item.content).replace(/\n+/g, ' ').trim();
    if (node.type === 'taskList') {
      const firstChild = item.content?.[0];
      const checked = firstChild?.attrs?.checked === true;
      lines.push(`- [${checked ? 'x' : ' '}] ${text}`);
    } else if (ordered) {
      lines.push(`${index}. ${text}`);
      index += 1;
    } else {
      lines.push(`- ${text}`);
    }
  }
  return lines.join('\n');
};

const listToHtml = (node: JSONContent): string => {
  const tag =
    node.type === 'bulletList'
      ? 'ul'
      : node.type === 'taskList'
        ? 'ul'
        : 'ol';
  const items = (node.content ?? [])
    .map((item) => {
      const text = escapeHtml(inlineText(item.content).trim());
      if (node.type === 'taskList') {
        const firstChild = item.content?.[0];
        const checked = firstChild?.attrs?.checked === true;
        return `<li><input type="checkbox" disabled${checked ? ' checked' : ''}> ${text}</li>`;
      }
      return `<li>${text}</li>`;
    })
    .join('');
  return `<${tag}>${items}</${tag}>`;
};

const blockToMarkdown = (block: BlockRecord): string => {
  let parsed: JSONContent | null = null;
  try {
    parsed = block.content?.tiptap
      ? (JSON.parse(block.content.tiptap) as JSONContent)
      : null;
  } catch {
    return '';
  }
  const node = parsed?.content?.[0];
  if (!node) return '';
  switch (node.type) {
    case 'heading': {
      const level = Math.min(3, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `${'#'.repeat(level)} ${inlineText(node.content).trim()}`;
    }
    case 'blockquote':
      return inlineText(node.content)
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    case 'codeBlock':
      return `\`\`\`\n${inlineText(node.content)}\n\`\`\``;
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return listToMarkdown(node, node.type === 'orderedList');
    case 'subPage':
      return node.attrs?.pageId ? `[${String(node.attrs.pageId)}](/pages/${String(node.attrs.pageId)})` : '';
    case 'subPage':
      return node.attrs?.pageId ? `<p><a href="/pages/${escapeHtml(String(node.attrs.pageId))}">${escapeHtml(String(node.attrs.pageId))}</a></p>` : '';
    case 'divider':
      return '---';
    default:
      return inlineText(node.content);
  }
};

const blockToHtml = (block: BlockRecord): string => {
  let parsed: JSONContent | null = null;
  try {
    parsed = block.content?.tiptap
      ? (JSON.parse(block.content.tiptap) as JSONContent)
      : null;
  } catch {
    return '';
  }
  const node = parsed?.content?.[0];
  if (!node) return '';
  switch (node.type) {
    case 'heading': {
      const level = Math.min(3, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `<h${level}>${escapeHtml(inlineText(node.content).trim())}</h${level}>`;
    }
    case 'blockquote':
      return `<blockquote>${escapeHtml(inlineText(node.content))}</blockquote>`;
    case 'codeBlock':
      return `<pre><code>${escapeHtml(inlineText(node.content))}</code></pre>`;
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return listToHtml(node);
    case 'divider':
      return '<hr>';
    default:
      return `<p>${escapeHtml(inlineText(node.content))}</p>`;
  }
};

export const buildPageMarkdown = (
  title: string,
  blocks: BlockRecord[],
): string =>
  [`# ${title || 'Untitled'}`, '', ...blocks.map(blockToMarkdown).filter(Boolean)].join('\n');

export const buildPageHtml = (title: string, blocks: BlockRecord[]): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title || 'Untitled')}</title></head><body><h1>${escapeHtml(title || 'Untitled')}</h1>${blocks.map(blockToHtml).join('')}</body></html>`;

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9À-ÿ -]/gi, '')
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'untitled';

export const downloadPageExport = (
  title: string,
  blocks: BlockRecord[],
  format: 'md' | 'html',
) => {
  const content =
    format === 'md' ? buildPageMarkdown(title, blocks) : buildPageHtml(title, blocks);
  const mime = format === 'md' ? 'text/markdown' : 'text/html';
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slugify(title)}.${format === 'md' ? 'md' : 'html'}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};
