import { type Editor, type JSONContent } from '@tiptap/core';
import { DOMSerializer, Fragment, Slice } from '@tiptap/pm/model';
import { isDefined, tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import type { PageBlockSpan } from '@/pages/utils/pageBlockActions';

/* Portapapeles de páginas: copiar bloques como Markdown y HTML, y limpiar
   el HTML pegado (Notion, Word, Google Docs) para que entre en el esquema
   del editor. El pegado de texto plano inserta texto sin estilos. */

const FALLBACK_HTML_TAGS = new Set([
  'SPAN',
  'FONT',
  'B',
  'I',
  'U',
  'STRONG',
  'EM',
  'A',
  'CODE',
  'S',
  'STRIKE',
  'DEL',
]);

const unwrapElement = (element: Element) => {
  const parent = element.parentNode;
  if (!parent) return;
  while (element.firstChild) {
    parent.insertBefore(element.firstChild, element);
  }
  parent.removeChild(element);
};

const BLOCK_TAGS = new Set([
  'P',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'PRE',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TD',
  'TH',
  'HR',
  'BR',
  'IMG',
]);

/* Deja el HTML pegado en el esquema del editor: quita el envoltorio de
   Word/Google Docs y los atributos con estilo que el documento no guarda,
   conserva títulos, listas, negritas, cursivas, enlaces, código y tablas
   simples. Los elementos no reconocidos se desenvuelven conservando el
   texto, no se borran. */
export const cleanPastedHtml = (html: string): string => {
  if (typeof DOMParser === 'undefined') return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const body = doc.body;

  const visit = (element: Element) => {
    Array.from(element.children).forEach((child) => visit(child));

    element
      .getAttributeNames()
      .filter(
        (name) => !['href', 'src', 'alt', 'colspan', 'rowspan'].includes(name),
      )
      .forEach((name) => element.removeAttribute(name));

    const tag = element.tagName;
    if (
      tag === 'DIV' ||
      tag === 'SECTION' ||
      tag === 'ARTICLE' ||
      tag === 'MAIN'
    ) {
      const hasBlockChild = Array.from(element.children).some((child) =>
        BLOCK_TAGS.has(child.tagName),
      );
      if (hasBlockChild) {
        const parent = element.parentNode;
        if (parent) {
          while (element.firstChild) {
            parent.insertBefore(element.firstChild, element);
          }
          parent.removeChild(element);
        }
      } else {
        const paragraph = doc.createElement('p');
        while (element.firstChild) {
          paragraph.appendChild(element.firstChild);
        }
        element.replaceWith(paragraph);
      }
      return;
    }
    if (tag === 'H4' || tag === 'H5' || tag === 'H6') {
      const heading = doc.createElement('h3');
      while (element.firstChild) {
        heading.appendChild(element.firstChild);
      }
      element.replaceWith(heading);
      return;
    }
    if (!BLOCK_TAGS.has(tag) && !FALLBACK_HTML_TAGS.has(tag)) {
      unwrapElement(element);
    }
  };

  Array.from(body.children).forEach((child) => visit(child));
  body
    .querySelectorAll(
      '[style],[class],[id],[lang],[align],[width],[height]',
    )
    .forEach((element) => {
      for (const name of [
        'style',
        'class',
        'id',
        'lang',
        'align',
        'width',
        'height',
      ]) {
        element.removeAttribute(name);
      }
    });
  body.querySelectorAll('a[href]').forEach((anchor) => {
    const href = anchor.getAttribute('href') ?? '';
    if (
      !href ||
      href.startsWith('#') ||
      href.toLowerCase().startsWith('javascript:')
    ) {
      unwrapElement(anchor);
    }
  });
  body.querySelectorAll('img').forEach((image) => {
    const src = image.getAttribute('src') ?? '';
    if (
      !src.startsWith('http://') &&
      !src.startsWith('https://') &&
      !src.startsWith('data:image')
    ) {
      image.remove();
    }
  });
  return body.innerHTML;
};

/* Serializa los bloques dados como Markdown, HTML y texto plano. */
export const buildSelectionClipboard = (
  editor: Editor,
  spans: PageBlockSpan[],
): { markdown: string; html: string; plainText: string } => {
  const { doc, schema } = editor.state;
  const markdownParts: string[] = [];
  const textParts: string[] = [];

  for (const span of spans) {
    const node = doc.nodeAt(span.from);
    if (!isDefined(node)) continue;
    const subDoc = schema
      .nodeFromJSON({ type: 'doc', content: [node.toJSON()] })
      .toJSON() as JSONContent;
    try {
      const markdown = tipTapDocumentToMarkdown(subDoc as never);
      if (markdown.trim().length > 0) {
        markdownParts.push(markdown.trim());
      }
    } catch {
      // El siguiente bloque sigue intentándose igual.
    }
    textParts.push(node.textContent.trim());
  }

  const nodes = spans
    .map((span) => doc.nodeAt(span.from))
    .filter(isDefined);
  const fragment = Fragment.from(nodes);
  const container = document.createElement('div');
  container.appendChild(
    DOMSerializer.fromSchema(schema).serializeFragment(fragment),
  );
  const html = container.innerHTML;

  return {
    markdown: markdownParts.join('\n\n'),
    html,
    plainText: textParts.filter(Boolean).join('\n'),
  };
};

/* Copia los bloques al portapapeles como Markdown y HTML. */
export const copyBlocksToClipboard = async (
  editor: Editor,
  spans: PageBlockSpan[],
): Promise<boolean> => {
  const { markdown, html, plainText } = buildSelectionClipboard(
    editor,
    spans,
  );

  const writeText = async () => {
    await navigator.clipboard.writeText(markdown || plainText);
  };

  if (typeof ClipboardItem === 'undefined') {
    try {
      await writeText();
      return true;
    } catch {
      return false;
    }
  }

  try {
    const item = new ClipboardItem({
      'text/plain': new Blob([markdown || plainText], {
        type: 'text/plain',
      }),
      'text/html': new Blob([html || plainText], { type: 'text/html' }),
    });
    await navigator.clipboard.write([item]);
    return true;
  } catch {
    try {
      await writeText();
      return true;
    } catch {
      return false;
    }
  }
};

/* Copia sólo el Markdown de los bloques al portapapeles. */
export const copyBlocksAsMarkdown = async (
  editor: Editor,
  spans: PageBlockSpan[],
): Promise<boolean> => {
  const { markdown, plainText } = buildSelectionClipboard(editor, spans);
  try {
    await navigator.clipboard.writeText(markdown || plainText);
    return true;
  } catch {
    return false;
  }
};

/* El fragmento de los bloques dados, listo para insertar. */
export const getBlocksSlice = (
  doc: import('@tiptap/pm/model').Node,
  spans: PageBlockSpan[],
): Slice => {
  const nodes = spans
    .map((span) => doc.nodeAt(span.from))
    .filter(isDefined);
  return new Slice(Fragment.from(nodes), 0, 0);
};

/* Pega el contenido del portapapeles del sistema en la posición actual
   como texto sin estilos (el HTML con formato lo inserta el pegado
   nativo del editor vía PagePaste). */
export const pasteFromClipboard = async (editor: Editor): Promise<boolean> => {
  let html = '';
  let text = '';
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      if (item.types.includes('text/html') && !html) {
        html = await (await item.getType('text/html')).text();
      }
      if (item.types.includes('text/plain') && !text) {
        text = await (await item.getType('text/plain')).text();
      }
    }
  } catch {
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return false;
    }
  }

  const { selection, tr, schema } = editor.state;
  const plainTextNode = schema.text(text, []);
  editor.view.dispatch(
    tr.replaceWith(selection.from, selection.to, plainTextNode),
  );
  editor.view.focus();
  return true;
};
