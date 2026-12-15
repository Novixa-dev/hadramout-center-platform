import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked } from 'marked';

export const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const stripHtml = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'section';

export function renderMarkdown(md) {
  const headings = [];
  const used = new Set();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        if (depth === 1) return '';
        let id = slugify(stripHtml(text));
        while (used.has(id)) id += '-2';
        used.add(id);
        if (depth === 2) headings.push({ id, text: stripHtml(text) });
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-label="${esc(stripHtml(text))}">#</a>${text}</h${depth}>\n`;
      },
      table(token) {
        const head = token.header
          .map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`)
          .join('');
        const rows = token.rows
          .map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`)
          .join('');
        return `<div class="table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });

  const title = (md.match(/^#\s+(.+)$/m) || ['', ''])[1].trim();
  const html = marked.parse(md);
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 180));
  return { title, html, headings, words, readingMinutes };
}

export function loadChapters(contentRoot, lang) {
  const dir = join(contentRoot, lang);
  const inlineMarked = new Marked();
  return readdirSync(dir)
    .filter((f) => /^\d\d-.+\.md$/.test(f))
    .sort()
    .map((file, i) => {
      const md = readFileSync(join(dir, file), 'utf8');
      const { title, html, headings, words, readingMinutes } = renderMarkdown(md);
      const leadRaw = (md.match(/^>\s*(.+)$/m) || ['', ''])[1];
      const lead = stripHtml(inlineMarked.parseInline(leadRaw || ''));
      return {
        n: i + 1,
        slug: file.replace(/^\d\d-|\.md$/g, ''),
        title,
        html,
        headings,
        lead,
        words,
        readingMinutes,
      };
    });
}
