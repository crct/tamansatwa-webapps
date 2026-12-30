const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'CODE',
  'PRE',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'SPAN',
  'DIV',
  'A'
]);

const DROP_WITH_CONTENT_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'SVG',
  'MATH',
  'NOSCRIPT',
  'TEMPLATE'
]);

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim().replace(/[\u0000-\u001F\u007F]+/g, '');
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  const lower = trimmed.toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:');
}

function cleanNode(node: Node): void {
  const children = Array.from(node.childNodes);
  for (const child of children) {
    if (child.nodeType === Node.COMMENT_NODE) {
      child.remove();
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }
    const el = child as Element;
    const tag = el.tagName.toUpperCase();

    if (DROP_WITH_CONTENT_TAGS.has(tag)) {
      el.remove();
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap disallowed tag but keep sanitized children text
      cleanNode(el);
      const frag = document.createDocumentFragment();
      while (el.firstChild) frag.appendChild(el.firstChild);
      el.replaceWith(frag);
      continue;
    }

    // Strip all unsafe attributes (event handlers, style, etc.)
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (tag === 'A' && name === 'href') {
        if (!isSafeHref(attr.value)) {
          el.removeAttribute(attr.name);
        }
      } else if (tag === 'A' && name === 'target') {
        if (attr.value !== '_blank') el.removeAttribute(attr.name);
      } else {
        el.removeAttribute(attr.name);
      }
    }

    if (tag === 'A' && el.hasAttribute('href')) {
      el.setAttribute('rel', 'noopener noreferrer');
    }

    cleanNode(el);
  }
}

export function sanitizeRichHtml(raw: string | null | undefined): string {
  const input = String(raw ?? '');
  if (!input.trim()) return '';
  if (typeof DOMParser === 'undefined') {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  const doc = new DOMParser().parseFromString(input, 'text/html');
  cleanNode(doc.body);
  return doc.body.innerHTML;
}
