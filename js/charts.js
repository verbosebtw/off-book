// The variation tree and the two progress charts, as plain SVG.
(function (OB) {
  const esc = OB.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  OB.pct = (x) => Math.round(x * 100) + '%';
  OB.BANDS = [[.5, '--r0', 'Under 50%'], [.7, '--r1', '50 to 69%'], [.85, '--r2', '70 to 84%'], [.95, '--r3', '85 to 94%'], [2, '--r4', '95% and up']];
  OB.color = (r) => (r === null ? null : `var(${OB.BANDS.find((b) => r < b[0])[1]})`);

  // Leaves get their own row; a fork sits level with its first branch, so main lines run straight.
  function layout(tree) {
    let row = 0; const pos = new Map();
    (function go(n) { const kids = n.kids.filter((k) => k.live); let y = null; for (const k of kids) { const ky = go(k); if (y === null) y = ky; } if (y === null) y = row++; pos.set(n, y); return y; })(tree.root);
    return { pos, rows: row, depth: Math.max(...tree.nodes.filter((n) => n.live).map((n) => n.ply)) };
  }
  const rateOf = (cards, n) => OB.rate(cards.get(n.parent.epd));
  const link = (x1, y1, x2, y2) => (y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}C${x1 + (x2 - x1) * .55} ${y1} ${x1 + (x2 - x1) * .3} ${y2} ${x2} ${y2}`);

  // The silhouette on the openings list: same tree, no words.
  OB.miniTree = (tree, cards) => {
    const { pos, rows, depth } = layout(tree), W = 250, H = 92, X = (n) => 4 + n.ply / depth * (W - 8), Y = (n) => 6 + (rows > 1 ? pos.get(n) / (rows - 1) : .5) * (H - 12);
    const grey = [], hot = [];
    for (const n of pos.keys()) if (n.parent) { const own = n.yours ? n : n.kids.find((k) => k.live) || n, r = own.yours ? rateOf(cards, own) : null, d = link(X(n.parent), Y(n.parent), X(n), Y(n)); if (r === null) grey.push(`<path d="${d}"/>`); else hot.push(`<path d="${d}" stroke="${OB.color(r)}"/>`); }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linecap="round"><g stroke="var(--r2)" stroke-width="1.25" opacity=".75">${grey.join('')}</g><g stroke-width="2.5">${hot.join('')}</g></svg>`;
  };

  const short = (n) => { const parts = n.name.split(/[:,]\s*/); return parts[parts.length - 1]; };
  OB.bigTree = (tree, cards, sel) => {
    const { pos, rows, depth } = layout(tree), DX = 48, DY = 36, X = (n) => 26 + (n.ply - 1) * DX, Y = (n) => 34 + pos.get(n) * DY;
    const W = 26 + depth * DX + 210, H = rows * DY + 24, onPath = new Set(sel ? OB.path(sel) : []);
    let links = '', nodes = '';
    for (const n of pos.keys()) {
      if (!n.parent) continue;
      if (n.parent.parent) { const own = n.yours ? n : n.kids.find((k) => k.live), c = cards.get(own.parent.epd), r = OB.rate(c), on = onPath.has(n); links += `<path d="${link(X(n.parent), Y(n.parent), X(n), Y(n))}" stroke="${on ? 'var(--ink)' : c ? OB.color(r) : 'var(--line)'}" stroke-width="${on ? 3 : c ? Math.min(6, 1.5 + Math.log2(1 + c.seen) * .7) : 1.5}"/>`; }
      const c = n.yours ? cards.get(n.parent.epd) : null, r = OB.rate(c), s = n === sel;
      const mark = n.yours ? `<circle class="m" r="${s ? 9 : 7}" fill="${r === null ? 'var(--panel)' : OB.color(r)}" stroke="${s ? 'var(--ink)' : r === null ? 'var(--ink2)' : 'var(--panel)'}" stroke-width="${s ? 3 : r === null ? 1.5 : 2}"/>` : `<circle class="m" r="${s ? 6 : 3}" fill="var(--ink2)" ${s ? 'stroke="var(--ink)" stroke-width="3"' : ''}/>`;
      nodes += `<g class="n" data-i="${n.i}" transform="translate(${X(n)} ${Y(n)})"><rect x="-26" y="-25" width="52" height="35" fill="transparent"/>${mark}<text y="-13" text-anchor="middle"${n.yours ? ' font-weight="650"' : ' class="opp"'}>${esc(n.san)}</text></g>`;
      if (!n.kids.some((k) => k.live)) nodes += `<text class="leaf" x="${X(n) + 18}" y="${Y(n) + 4}">${esc(short(n))}</text>`;
    }
    return `<svg class="tree" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" tabindex="0" role="application" aria-label="Variation tree. Use the arrow keys to move between positions."><g fill="none">${links}</g>${nodes}</svg>`;
  };

  // One line, 0-100%, with a crosshair and tooltip. pts: [{ y, tip, dot? }]
  OB.lineChart = (host, pts, { xLabel, ticks, label }) => {
    const W = Math.max(290, Math.round(host.clientWidth) || 560), H = 250, L = 42, R = 46, T = 14, B = 44, X = (i) => (pts.length === 1 ? L + 8 : L + i / (pts.length - 1) * (W - L - R)), Y = (v) => T + (1 - v) * (H - T - B), z = pts[pts.length - 1];
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.y)}`).join('');
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${esc(label)}">
      ${[0, .25, .5, .75, 1].map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${v ? 'grid' : 'line'})"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')}
      ${ticks.map((i) => `<text x="${X(i)}" y="${H - B + 18}" text-anchor="middle">${i + 1}</text>`).join('')}
      <text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${esc(xLabel)}</text>
      ${pts.some((p) => p.dot !== undefined) ? pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.dot)}" r="2.5" fill="var(--r2)"/>`).join('') : ''}
      <path d="${line}L${X(pts.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="var(--act)" opacity=".1"/>
      <path d="${line}" fill="none" stroke="var(--act)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${X(pts.length - 1)}" cy="${Y(z.y)}" r="4.5" fill="var(--act)" stroke="var(--panel)" stroke-width="2"/>
      <text class="end" x="${X(pts.length - 1) + 9}" y="${Y(z.y) + 4}">${OB.pct(z.y)}</text>
      <g class="h" visibility="hidden"><line y1="${T}" y2="${H - B}" stroke="var(--ink2)"/><circle r="5" fill="var(--act)" stroke="var(--panel)" stroke-width="2"/></g></svg><div class="tip" hidden></div>`;
    const svg = host.firstElementChild, h = svg.querySelector('.h'), tip = host.lastElementChild; let cur = pts.length - 1;
    const show = (i) => {
      cur = i; const k = svg.getBoundingClientRect().width / W, p = pts[i]; h.setAttribute('visibility', 'visible');
      h.firstElementChild.setAttribute('x1', X(i)); h.firstElementChild.setAttribute('x2', X(i)); h.lastElementChild.setAttribute('cx', X(i)); h.lastElementChild.setAttribute('cy', Y(p.y));
      tip.hidden = false; tip.innerHTML = p.tip; const half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(host.clientWidth - half, X(i) * k)) + 'px'; tip.style.top = Y(p.y) * k + 'px';
      if (Y(p.y) * k < tip.offsetHeight + 14) tip.style.top = Y(p.y) * k + tip.offsetHeight + 26 + 'px';
    };
    const hide = () => { h.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; show(Math.max(0, Math.min(pts.length - 1, Math.round((x - X(0)) / ((W - L - R) / Math.max(1, pts.length - 1)))))); });
    svg.addEventListener('pointerleave', hide); svg.addEventListener('blur', hide); svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) show(cur); });
    svg.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(Math.max(0, Math.min(pts.length - 1, cur + d))); } });
  };
  OB.ticks = (n) => { const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => n / s <= 9) || 5000, t = []; for (let i = step === 1 ? 0 : step - 1; i < n; i += step) t.push(i); return t; };
})(window.OB = window.OB || {});
