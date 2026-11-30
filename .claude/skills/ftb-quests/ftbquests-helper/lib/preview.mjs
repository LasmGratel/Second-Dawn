const palette = {
  progression: { accent: '#2563eb', fill: '#eff6ff', label: 'Progression' },
  collection: { accent: '#b45309', fill: '#fffbeb', label: 'Collection' },
  tips: { accent: '#15803d', fill: '#f0fdf4', label: 'Tips' },
};

function xml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[char]);
}

function textLines(value, maxWidth = 20, maxLines = 2) {
  const lines = [];
  let line = '', width = 0;
  for (const char of String(value ?? '')) {
    const charWidth = /[\u0000-\u00ff]/u.test(char) ? 0.6 : 1;
    if (width + charWidth > maxWidth || char === '\n') {
      lines.push(line);
      line = ''; width = 0;
      if (lines.length === maxLines) {
        lines[maxLines - 1] = `${Array.from(lines[maxLines - 1]).slice(0, -1).join('')}…`;
        return lines;
      }
    }
    if (char !== '\n') { line += char; width += charWidth; }
  }
  if (line || !lines.length) lines.push(line);
  return lines;
}

function svgText(title, x, y, width = 20, fontSize = 14) {
  const lines = textLines(title, width);
  const firstY = y - ((lines.length - 1) * 18) / 2;
  return `<text x="${x}" y="${firstY}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize}">${lines.map((line, i) => `<tspan x="${x}" dy="${i ? 18 : 0}">${xml(line)}</tspan>`).join('')}</text>`;
}

function edgePath(from, to, curved) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (dx === 0 && dy === 0) return '';
  const fromScale = Math.min(dx === 0 ? Infinity : from.width / 2 / Math.abs(dx), dy === 0 ? Infinity : from.height / 2 / Math.abs(dy));
  const toScale = Math.min(dx === 0 ? Infinity : to.width / 2 / Math.abs(dx), dy === 0 ? Infinity : to.height / 2 / Math.abs(dy));
  const a = { x: from.x + dx * fromScale, y: from.y + dy * fromScale };
  const b = { x: to.x - dx * toScale, y: to.y - dy * toScale };
  if (!curved || b.x <= a.x) return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  const bend = Math.max(24, (b.x - a.x) / 2);
  return `M ${a.x} ${a.y} C ${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}`;
}

/** Render a standalone, script-free SVG of generated chapter coordinates. */
export function renderBookSvg(graph, layouts, options = {}) {
  const title = options.title ?? graph.book?.title ?? 'Quest book layout';
  const scaleX = options.scaleX ?? 80, scaleY = options.scaleY ?? 52;
  if (![scaleX, scaleY].every(value => Number.isFinite(value) && value > 0)) throw new Error('Preview scales must be finite positive numbers.');
  const panels = [];
  const box = { width: 190, height: 64 }, linkBox = { width: 170, height: 64 };
  let top = 92, svgWidth = 900;
  const groupStarts = new Map();
  for (const group of graph.groups ?? []) {
    if (!group.implicit && group.chapterKeys.length) groupStarts.set(group.chapterKeys[0], group.title);
  }
  for (const chapter of graph.chapters) {
    if (groupStarts.has(chapter.key)) {
      panels.push(`<text x="24" y="${top + 26}" font-size="23" font-weight="700" fill="#334155">${xml(groupStarts.get(chapter.key))}</text>`);
      top += 44;
    }
    const layout = layouts.get(chapter.key);
    if (!layout) throw new Error(`Missing preview layout for chapter ${chapter.key}.`);
    const all = [...layout.positions.values(), ...layout.links];
    const xs = all.map(point => point.x * scaleX), ys = all.map(point => point.y * scaleY);
    const minX = xs.length ? Math.min(...xs) : 0, maxX = xs.length ? Math.max(...xs) : 0;
    const minY = ys.length ? Math.min(...ys) : 0, maxY = ys.length ? Math.max(...ys) : 0;
    const width = Math.max(860, maxX - minX + box.width + 80);
    const height = Math.max(190, maxY - minY + box.height + 116);
    svgWidth = Math.max(svgWidth, width + 40);
    const point = (raw, size) => ({
      x: raw.x * scaleX - minX + box.width / 2 + 40,
      y: raw.y * scaleY - minY + box.height / 2 + 76,
      ...size,
    });
    const nodes = new Map([...layout.positions].map(([key, raw]) => [key, point(raw, box)]));
    const linkNodes = new Map(layout.links.map(raw => [raw.target, {
      ...point(raw, linkBox), direction: raw.direction,
    }]));
    const colors = palette[chapter.kind] ?? palette.progression;
    const content = [
      `<g transform="translate(20 ${top})">`,
      `<rect width="${width}" height="${height}" rx="14" fill="#ffffff" stroke="#cbd5e1"/>`,
      `<text x="24" y="32" font-size="21" font-weight="700">${xml(chapter.name)}</text>`,
      `<text x="${width - 24}" y="31" text-anchor="end" font-size="13" fill="${colors.accent}">${xml(colors.label)} · ${xml(layout.algorithm)}</text>`,
    ];
    const seen = new Set();
    for (const edge of graph.edges) {
      if (!nodes.has(edge.from) && !nodes.has(edge.to)) continue;
      const from = nodes.get(edge.from) ?? linkNodes.get(edge.from), to = nodes.get(edge.to) ?? linkNodes.get(edge.to);
      if (!from || !to) continue;
      const key = `${edge.from}\u0000${edge.to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      content.push(`<path d="${edgePath(from, to, layout.algorithm === 'sugiyama')}" fill="none" stroke="#64748b" stroke-width="1.6"${edge.automatic ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#arrow)"/>`);
    }
    for (const [key, position] of nodes) {
      const quest = graph.quests.get(key);
      const label = quest?.title ?? key;
      content.push(`<g><title>${xml(label)}${quest?.optional ? ' (optional)' : ''}${quest?.start ? ' (independent start)' : ''}</title>`);
      content.push(`<rect x="${position.x - box.width / 2}" y="${position.y - box.height / 2}" width="${box.width}" height="${box.height}" rx="9" fill="${colors.fill}" stroke="${quest?.start ? '#16a34a' : colors.accent}" stroke-width="${quest?.start ? 3.2 : 1.8}"${quest?.optional ? ' stroke-dasharray="5 4"' : ''}/>`);
      content.push(svgText(label, position.x, position.y), '</g>');
    }
    for (const [key, position] of linkNodes) {
      const quest = graph.quests.get(key);
      const label = quest?.title ?? key;
      content.push(`<g><title>${xml(position.direction === 'incoming' ? 'Previous chapter' : 'Next chapter')}: ${xml(label)}</title>`);
      content.push(`<rect x="${position.x - linkBox.width / 2}" y="${position.y - linkBox.height / 2}" width="${linkBox.width}" height="${linkBox.height}" rx="24" fill="#f8fafc" stroke="#64748b" stroke-dasharray="4 3"/>`);
      content.push(svgText(`↗ ${label}`, position.x, position.y, 18, 13), '</g>');
    }
    content.push('</g>');
    panels.push(content.join('\n'));
    top += height + 24;
  }
  const svgHeight = top + 18;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" role="img" aria-label="${xml(title)}">
<title>${xml(title)}</title>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"/></marker></defs>
<rect width="100%" height="100%" fill="#f1f5f9"/>
<g font-family="'Segoe UI', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif" fill="#0f172a">
<text x="24" y="38" font-size="26" font-weight="700">${xml(title)}</text>
<text x="24" y="64" font-size="13" fill="#475569">Arrows show prerequisites · dashed nodes are optional · green nodes are independent starts · rounded links lead to another chapter</text>
${panels.join('\n')}
</g></svg>\n`;
}
