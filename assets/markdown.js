/* محوّل Markdown صغير وآمن (بدون مكتبات خارجية).
   يهرّب كل النص أولاً، ويسمح فقط بروابط http/https/mailto والمسارات النسبية. */
(() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    const s = String(u || '').trim().replace(/^<|>$/g, '');
    if (!s) return '';
    if (/^(https?:|mailto:)/i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) || /^\/\//.test(s)) return '';
    return s;
  };
  const isExt = (u) => /^https?:\/\//i.test(u);
  let linkBase = '';
  let rawBase = '';
  const resolveRel = (href, base) => {
    if (!base) return href;
    const raw = String(href || '').trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(raw)) return href;
    return new URL(raw, base).href;
  };
  const link = (href, inner, title) => {
    const u = safeUrl(resolveRel(href, linkBase));
    if (!u) return inner;
    return `<a href="${esc(u)}"${title ? ` title="${esc(title)}"` : ''}${isExt(u) ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
  };

  function inline(text) {
    const codes = [];
    let s = esc(text);
    s = s.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, src, title) => {
      const u = safeUrl(resolveRel(src, rawBase || linkBase));
      if (!u) return alt;
      return `<img src="${esc(u)}" alt="${alt}"${title ? ` title="${title}"` : ''} loading="lazy">`;
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, label, href, title) => link(href, label, title));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + codes[Number(i)] + '</code>');
    return s;
  }

  const stripHtml = (line) => line
    .replace(/<(https?:\/\/[^>\s]+)>/g, '[$1]($1)')
    .replace(/<!--.*?-->/g, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '');

  function render(markdown, opts) {
    linkBase = (opts && opts.linkBase) || '';
    rawBase = (opts && opts.rawBase) || '';
    const src = String(markdown == null ? '' : markdown).replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    const lines = src.split('\n');
    const out = [];
    let para = [];
    let i = 0;

    const flush = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
    const isList = (l) => /^\s{0,3}([-*+]|\d+[.)])\s+/.test(l);
    const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.includes('-');
    const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

    while (i < lines.length) {
      const line = lines[i];

      const fence = /^\s*(```|~~~)\s*([\w+-]*)\s*$/.exec(line);
      if (fence) {
        flush();
        const mark = fence[1];
        const buf = [];
        i++;
        while (i < lines.length && !new RegExp('^\\s*' + mark).test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push('<pre><code>' + esc(buf.join('\n')) + '</code></pre>');
        continue;
      }

      if (!line.trim()) { flush(); i++; continue; }

      if (i + 1 < lines.length && line.includes('|') && isTableSep(lines[i + 1])) {
        flush();
        const head = cells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) { rows.push(cells(stripHtml(lines[i]))); i++; }
        out.push('<div class="pj-table-wrap"><table class="pj-table"><thead><tr>' + head.map((c) => '<th>' + inline(stripHtml(c)) + '</th>').join('') + '</tr></thead><tbody>'
          + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }

      const clean = stripHtml(line);

      const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(clean);
      if (h) {
        flush();
        const lvl = Math.min(5, Math.max(1, h[1].length) + 1);
        out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`);
        i++; continue;
      }

      if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(clean)) { flush(); out.push('<hr>'); i++; continue; }

      if (/^\s{0,3}>\s?/.test(line)) {
        flush();
        const buf = [];
        while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i])) { buf.push(stripHtml(lines[i]).replace(/^\s{0,3}>\s?/, '')); i++; }
        out.push('<blockquote><p>' + buf.map(inline).join('<br>') + '</p></blockquote>');
        continue;
      }

      if (isList(line)) {
        flush();
        const ordered = /^\s{0,3}\d+[.)]\s+/.test(line);
        const items = [];
        while (i < lines.length && (isList(lines[i]) || /^\s{2,}\S/.test(lines[i]))) {
          if (isList(lines[i])) {
            items.push([stripHtml(lines[i]).replace(/^\s{0,3}([-*+]|\d+[.)])\s+/, '').replace(/^\[[ xX]\]\s+/, '')]);
          } else if (items.length) {
            items[items.length - 1].push(stripHtml(lines[i]).trim());
          }
          i++;
        }
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}>` + items.map((t) => '<li>' + inline(t.join(' ')) + '</li>').join('') + `</${tag}>`);
        continue;
      }

      para.push(clean.trim());
      i++;
    }
    flush();
    return out.join('\n');
  }

  window.SiteMarkdown = { render, inline, esc };
})();
