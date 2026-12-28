// The chessboard: drag, click-click, arrows, animated moves.
(function (OB) {
  const { Chess } = window.ChessLib, F = 'abcdefgh';
  const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  OB.Board = class {
    constructor(host, { side = 'w', onMove = null, mini = false, both = false } = {}) {
      Object.assign(this, { side, onMove, both, // both: move either color, not just yours
        pieces: new Map(), live: false, sel: null });
      const el = this.el = document.createElement('div');
      el.className = 'board' + (mini ? ' mini' : ''); el.setAttribute('role', 'img');
      this.sq = {};
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const s = this.at(x, y), d = document.createElement('div');
        d.className = 'sq' + ((x + y) % 2 ? ' d' : ''); d.style.left = x * 12.5 + '%'; d.style.top = y * 12.5 + '%';
        if (y === 7) d.innerHTML += `<i class="f">${s[0]}</i>`; if (x === 0) d.innerHTML += `<i class="r">${s[1]}</i>`;
        el.append(d); this.sq[s] = d;
      }
      this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.svg.setAttribute('viewBox', '0 0 8 8'); el.append(this.svg);
      host.replaceChildren(el);
      if (onMove) {
        el.addEventListener('pointerdown', (e) => this.down(e));
        el.addEventListener('pointermove', (e) => this.move(e));
        el.addEventListener('pointerup', (e) => this.up(e));
        el.addEventListener('pointercancel', () => this.cancel());
      }
    }
    at(x, y) { return this.side === 'w' ? F[x] + (8 - y) : F[7 - x] + (y + 1); }
    xy(s) { const f = F.indexOf(s[0]), r = +s[1]; return this.side === 'w' ? [f, 8 - r] : [7 - f, r - 1]; }
    put(p, s) { const [x, y] = this.xy(s); p.style.transform = `translate(${x * 100}%, ${y * 100}%)`; }
    set(fen, last) {
      this.cancel(); this.select(null); this.arrows([]);
      this.chess = new Chess(fen);
      const want = new Map();
      for (const row of this.chess.board()) for (const c of row) if (c) want.set(c.square, c.color + c.type);
      const old = this.pieces, next = new Map(), spare = [];
      for (const [s, p] of old) if (want.get(s) === p.dataset.t) next.set(s, p); else spare.push([s, p]);
      for (const [s, t] of want) {
        if (next.has(s)) { this.put(next.get(s), s); continue; }
        let i = last && s === last.to ? spare.findIndex(([a, p]) => a === last.from && p.dataset.t === t) : -1;
        if (i < 0) i = spare.findIndex(([, p]) => p.dataset.t === t);
        let p;
        if (i >= 0) p = spare.splice(i, 1)[0][1];
        else { p = document.createElement('div'); p.className = 'pc ' + t; p.dataset.t = t; this.el.insertBefore(p, this.svg); }
        this.put(p, s); next.set(s, p);
      }
      for (const [, p] of spare) p.remove();
      this.pieces = next;
      if (this.bdg && last && last.to === this.bdg.s) this.badge(null);
      this.heard(null);
      this.mark('last', last ? [last.from, last.to] : []); this.mark('bad', []);
      const list = [...want].map(([s, t]) => `${t[0] === 'w' ? 'white' : 'black'} ${NAMES[t[1]]} ${s}`).join(', ');
      this.el.setAttribute('aria-label', `Chessboard, ${this.chess.turn() === 'w' ? 'White' : 'Black'} to move. ${list}`);
    }
    // A small mark on a square's corner, showing how good the move to it was.
    badge(s, g) {
      if (this.bdg) this.bdg.el.remove(); this.bdg = null; if (!s) return;
      const el = document.createElement('div'), [x, y] = this.xy(s);
      el.className = 'badge ' + g.key; el.textContent = g.icon; el.style.left = x * 12.5 + 8 + '%'; el.style.top = y * 12.5 + '%';
      this.el.append(el); this.bdg = { s, el };
    }
    // The opponent's move: a gauge of how usual it is, and a mark if it's a known mistake.
    heard(s, gauge, g) {
      if (this.hrd) this.hrd.remove(); this.hrd = null; if (!s) return;
      const el = this.hrd = document.createElement('div'), [x, y] = this.xy(s); el.className = 'heard';
      el.innerHTML = gauge + (g ? `<i class="${g.key}">${g.icon}</i>` : ''); el.style.right = (7 - x) * 12.5 + '%'; el.style.top = y * 12.5 + '%'; this.el.append(el);
    }
    mark(cls, sqs) { for (const s in this.sq) this.sq[s].classList.toggle(cls, sqs.includes(s)); }
    select(s) {
      this.sel = s; this.mark('sel', s ? [s] : []);
      this.el.querySelectorAll('.dot').forEach((d) => d.remove());
      this.dests = s ? this.chess.moves({ square: s, verbose: true }) : [];
      for (const to of new Set(this.dests.map((m) => m.to))) {
        const d = document.createElement('div'), [x, y] = this.xy(to);
        d.className = 'dot' + (this.pieces.has(to) ? ' cap' : ''); d.style.left = x * 12.5 + '%'; d.style.top = y * 12.5 + '%';
        this.el.insertBefore(d, this.svg);
      }
    }
    arrows(list) {
      this.svg.innerHTML = list.map(({ from, to }) => {
        const [a, b] = this.xy(from), [c, d] = this.xy(to), x1 = a + .5, y1 = b + .5, x2 = c + .5, y2 = d + .5, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        const hx = x2 - ux * .42, hy = y2 - uy * .42, w = .24;
        return `<g fill="#163fc4" stroke="#163fc4" opacity=".82"><line x1="${x1 + ux * .28}" y1="${y1 + uy * .28}" x2="${hx}" y2="${hy}" stroke-width=".17"/><path stroke="none" d="M${x2} ${y2}L${hx - uy * w} ${hy + ux * w}L${hx + uy * w} ${hy - ux * w}Z"/></g>`;
      }).join('');
    }
    where(e) { const r = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : this.at(x, y); }
    down(e) {
      if (!this.live || e.button || this.drag) return;
      const s = this.where(e), p = this.pieces.get(s);
      if (this.sel && s !== this.sel && this.try(this.sel, s)) return;
      if (!p || p.dataset.t[0] !== (this.both ? this.chess.turn() : this.side)) return this.select(null);
      this.drag = { s, p, was: this.sel === s, x: e.clientX, y: e.clientY, moved: false };
      this.select(s); try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
      e.preventDefault();
    }
    move(e) {
      const d = this.drag; if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
      d.moved = true; d.p.classList.add('drag');
      const r = this.el.getBoundingClientRect(), c = r.width / 8;
      d.p.style.transform = `translate(${e.clientX - r.left - c / 2}px, ${e.clientY - r.top - c / 2}px)`;
    }
    up(e) {
      const d = this.drag; if (!d) return;
      const to = this.where(e); this.cancel();
      if (d.moved) { if (to && to !== d.s) this.try(d.s, to); } else if (d.was) this.select(null);
    }
    cancel() { const d = this.drag; if (!d) return; this.drag = null; d.p.classList.remove('drag'); this.put(d.p, d.s); }
    try(from, to) {
      const m = this.dests.find((x) => x.from === from && x.to === to && (!x.promotion || x.promotion === 'q'));
      if (!m) return false;
      this.select(null); this.onMove(m); return true;
    }
  };
})(window.OB = window.OB || {});
