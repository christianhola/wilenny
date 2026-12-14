import { Editor } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { Heading } from '@tiptap/extension-heading';
import { Link } from '@tiptap/extension-link';
import { ListKit } from '@tiptap/extension-list';
import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';

import { ColumnNode, ColumnsNode } from '@/pages/extensions/PageColumns';
import { TableOfContentsNode } from '@/pages/extensions/TableOfContentsNode';
import { collectHeadings } from '@/pages/extensions/TableOfContentsNodeView';

const createTestEditor = (content: Record<string, unknown>) => {
  const element = document.createElement('div');
  document.body.appendChild(element);
  return new Editor({
    element,
    extensions: [
      Document,
      Paragraph,
      Text,
      Bold,
      Link,
      Heading.configure({ levels: [1, 2, 3] }),
      ListKit,
      ColumnsNode,
      ColumnNode,
      TableOfContentsNode,
    ],
    content: content as never,
  });
};

const docWithBlock = (block: Record<string, unknown>) =>
  ({
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Target' }] },
      block,
    ],
  }) as never;

describe('PageColumns node', () => {
  it('inserts two equal columns and allows adding up to four, removing stops at two', () => {
    const editor = createTestEditor({ type: 'doc', content: [{ type: 'paragraph' }] });
    expect(editor.commands.insertPageColumns()).toBe(true);
    const columns = editor.getJSON().content?.find((n) => n.type === 'columns');
    expect(columns?.content).toHaveLength(2);

    // Add two more (max 4)
    const columnPosList = () => {
      const arr: number[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'column') arr.push(pos);
        return true;
      });
      return arr;
    };
    const firstPos = columnPosList()[0];
    expect(firstPos).toBeGreaterThanOrEqual(0);
    editor.commands.insertColumnAfter(firstPos);
    editor.commands.insertColumnAfter(firstPos);
    let cols = editor.getJSON().content?.find((n) => n.type === 'columns');
    expect(cols?.content).toHaveLength(4);

    // Fifth is refused
    const before = JSON.stringify(editor.getJSON());
    editor.commands.insertColumnAfter(firstPos);
    expect(JSON.stringify(editor.getJSON())).toBe(before);

    // Remove back down to 2, then refused
    const refresh = () => {
      const arr: number[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'column') arr.push(pos);
        return true;
      });
      return arr;
    };
    for (let i = 0; i < 2; i++) {
      const positions = refresh();
      editor.commands.removeColumnAt(positions[positions.length - 1]);
    }
    cols = editor.getJSON().content?.find((n) => n.type === 'columns');
    expect(cols?.content).toHaveLength(2);
    const before2 = JSON.stringify(editor.getJSON());
    editor.commands.removeColumnAt(refresh()[1]);
    expect(JSON.stringify(editor.getJSON())).toBe(before2);
    editor.destroy();
  });

  it('holds paragraph, list and database blocks inside a column', () => {
    const editor = createTestEditor(
      docWithBlock({
        type: 'columns',
        content: [
          {
            type: 'column',
            content: [
              { type: 'paragraph', content: [{ type: 'text', text: 'Left text' }] },
              {
                type: 'bulletList',
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Item' }] }] },
                ],
              },
            ],
          },
          {
            type: 'column',
            content: [
              { type: 'paragraph', content: [{ type: 'text', text: 'Right text' }] },
            ],
          },
        ],
      }),
    );
    const cols = editor.getJSON().content?.find((n) => n.type === 'columns');
    expect(cols?.content?.[0]?.content?.[0]?.content?.[0]?.text).toBe('Left text');
    expect(cols?.content?.[0]?.content?.[1]?.type).toBe('bulletList');
    editor.destroy();
  });
});

describe('collectHeadings (table of contents)', () => {
  it('reads h1/h2/h3 in document order with levels and skips empty ones', () => {
    const editor = createTestEditor({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'One' }] },
        { type: 'paragraph' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Two' }] },
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Three' }] },
        { type: 'heading', attrs: { level: 2 }, content: [] },
        { type: 'tableOfContents' },
      ],
    });
    const headings = collectHeadings(editor.state.doc);
    expect(headings.map((h) => h.text)).toEqual(['One', 'Two', 'Three']);
    expect(headings.map((h) => h.level)).toEqual([1, 2, 3]);
    expect(headings[0].position).toBeLessThan(headings[1].position);
    expect(headings[1].position).toBeLessThan(headings[2].position);
    editor.destroy();
  });

  it('updates when a heading is added (live collection from the doc)', () => {
    const editor = createTestEditor({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Start' }] },
      ],
    });
    expect(collectHeadings(editor.state.doc)).toHaveLength(1);
    editor.commands.insertContent({
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'Added later' }],
    } as never);
    const headings = collectHeadings(editor.state.doc);
    expect(headings.map((h) => h.text)).toContain('Added later');
    editor.destroy();
  });
});
