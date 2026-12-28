// The analysis board, opened once a round is over: play any move for either side, with Stockfish thinking alongside.
// Nothing here touches your stats.
(function (OB) {
  const { Chess } = window.ChessLib, { esc } = OB;
  const MODE = 'off-book:engine-off';
  const no = (n, force) => (n.ply % 2 ? `${(n.ply + 1) / 2}. ` : force ? `${n.ply / 2}... ` : '');
  const forWhite = (fen, s) => (fen.split(' ')[1] === 'w' ? s : -s);
  const num = (w) => (Math.abs(w) > 1900 ? `${w < 0 ? '-' : ''}M${2000 - Math.abs(w)}` : `${w > 0 ? '+' : w < 0 ? '-' : ''}${(Math.abs(w) / 100).toFixed(1)}`);
  // The explanations speak to whoever made the move. For the opponent's moves, name the color instead.
  const about = (t, who) => t.replace(/\b([Yy])ou've\b/g, `${who} has`).replace(/\b[Yy]ou're\b/g, `${who} is`).replace(/\b[Yy]ou don't\b/g, `${who} doesn't`).replace(/\b[Yy]our\b/g, `${who}'s`);

  // host: where to build it. fen: where the game began. game: its moves. from, line: a line that leaves the game after `from` moves.
  // library: a position's moves in the collection the book came from. onMood: told what's on the board, to color the page. onFeel: told about each move as it's stepped onto: at once, and again once it's graded if it answered false.
  // at: how many moves into the line to start (or the end of the game, without a line). side: whose view. -> a function that closes it.
  OB.analyze = (host, { fen, game, from = game.length, line = [], at = 0, side, onBack, library = null, onMood = () => {}, onFeel = () => {} }) => {
    const root = { ply: 0, fen, epd: OB.epd(fen), kids: [], parent: null };
    let cur = root, view = side, off = false, stop = () => {}, token = 0, open = true, board;
    try { off = localStorage.getItem(MODE) === '1'; } catch (e) { /* storage is blocked */ }

    function add(n, move) {
      const m = new Chess(n.fen).move(move), old = n.kids.find((k) => k.san === m.san); if (old) return old;
      const k = { san: m.san, from: m.from, to: m.to, promotion: m.promotion, ply: n.ply + 1, fen: m.after, epd: OB.epd(m.after), kids: [], parent: n }; n.kids.push(k); return k;
    }
    let n = root; const main = [root]; for (const s of game) { n = add(n, s); n.game = true; main.push(n); }
    n = main[from]; let start = n; line.forEach((s, i) => { n = add(n, s); if (i === at) start = n; }); if (!line.length) start = main[game.length];

    host.innerHTML = `<div class="an-board"><div class="ev" role="img"><i></i></div><div data-board></div><div class="an-nav"><button type="button" class="btn" data-a="first" aria-label="First move">«</button><button type="button" class="btn" data-a="prev" aria-label="Back one move">‹</button><button type="button" class="btn" data-a="next" aria-label="Forward one move">›</button><button type="button" class="btn" data-a="last" aria-label="Last move">»</button><button type="button" class="btn quiet" data-a="flip">Flip board</button></div></div>
      <div class="an"><div class="an-top"><div><h1>Analysis</h1><p class="muted" data-name></p></div><button type="button" class="btn" data-a="back">Back to the result</button></div>
      <div class="say an-say" role="status" aria-live="polite"></div>
      <div class="an-eng"><div class="an-head"><b data-num></b><span class="muted small" data-depth></span><button type="button" class="link small" data-a="engine"></button></div><div data-lib></div><div data-lines></div></div>
      <div class="an-moves" aria-label="Moves"></div>
      <form class="type"><input type="text" aria-label="Type a move" placeholder="Or type a move, e.g. Nf3" autocomplete="off" autocapitalize="off" spellcheck="false"></form></div>`;
    const $ = (s) => host.querySelector(s), on = () => !off && OB.engine.ok();
    const mount = () => { board = new OB.Board($('[data-board]'), { side: view, both: true, onMove: (m) => go(add(cur, m.san)) }); $('.ev').classList.toggle('flip', view === 'b'); };

    // ---------- The moves, with side lines in brackets ----------
    let list = [];
    function moves() {
      list = [];
      const one = (k, force) => {
        const g = OB.grade(k.parent.epd, k.san), bad = on() && g && !/best|fine/.test(g.key);
        return `<button type="button" data-m="${list.push(k) - 1}"${k === cur ? ' aria-current="true"' : ''}${k.game ? ' class="g"' : ''}>${no(k, force)}${esc(k.san)}${bad ? `<i class="${g.key}-t">${g.icon}</i>` : ''}</button>`;
      };
      const run = (p, force) => {
        let html = '';
        while (p.kids.length) {
          const [k, ...rest] = p.kids; html += one(k, force); force = false;
          for (const v of rest) { html += `<span class="var">(${one(v, true)}${run(v, false)})</span>`; force = true; }
          p = k;
        }
        return html;
      };
      const box = $('.an-moves'); box.innerHTML = run(root, true) || '<span class="muted small">No moves yet.</span>';
      const c = box.querySelector('[aria-current]'); if (c) box.scrollTop = Math.max(0, c.offsetTop - box.clientHeight / 2);
    }

    // ---------- What Stockfish thinks ----------
    function evaluation() {
      const e = cur.ev, end = cur.end, w = end ? (end === 'mate' ? (cur.fen.split(' ')[1] === 'w' ? -2000 : 2000) : 0) : e ? forWhite(cur.fen, e.lines[0].s) : null;
      onMood({ n: cur, g: cur.g || null, score: w === null ? null : side === 'w' ? w : -w, hidden: !on() });
      const bar = $('.ev'); bar.hidden = !on(); if (w !== null) { bar.firstChild.style.height = Math.max(3, Math.min(97, OB.win(w) * 100)) + '%'; bar.setAttribute('aria-label', end ? 'Game over' : `Evaluation ${num(w)}`); }
      $('[data-num]').textContent = !on() ? '' : end ? (end === 'mate' ? (w > 0 ? '1-0' : '0-1') : '½-½') : w === null ? '…' : num(w);
      $('[data-depth]').textContent = !OB.engine.ok() ? 'Stockfish can\'t run in this browser. You can still move the pieces.' : off ? 'Stockfish is hidden' : end ? '' : e ? `Depth ${e.depth}` : 'Thinking';
      const b = $('[data-a="engine"]'); b.textContent = off ? 'Show engine' : 'Hide engine'; b.hidden = !OB.engine.ok();
      const own = library && !off && !end ? library(cur.epd) : [];
      $('[data-lib]').innerHTML = own.length ? `<div class="ln"><span class="chip lib">Library</span><span>${own.map((s) => `<button type="button" data-own="${esc(s)}">${no({ ply: cur.ply + 1 }, true)}${esc(s)}</button>`).join('')}</span></div>` : '';
      $('[data-lines]').innerHTML = !on() ? '' : [0, 1, 2].map((i) => {
        const l = e && !end && e.lines[i]; if (!l) return '<div class="ln"></div>';
        return `<div class="ln"><b>${num(forWhite(cur.fen, l.s))}</b><span>${l.sans.map((s, j) => { const p = cur.ply + 1 + j; return `<button type="button" data-l="${i}" data-j="${j}">${no({ ply: p }, !j)}${esc(s)}</button>`; }).join('')}</span></div>`;
      }).join('');
      if (!board.drag && !board.sel) board.arrows(on() && e && !end ? [e.lines[0]].map((l) => ({ from: l.uci.slice(0, 2), to: l.uci.slice(2, 4) })) : []);
    }
    function think() {
      stop(); stop = () => {}; evaluation(); if (!on() || cur.end || (cur.ev && cur.ev.done)) return;
      const at = cur;
      stop = OB.engine.watch(at.fen, (r) => {
        if (!open || at !== cur) return; if (!r) return evaluation(); // the engine stopped working
        if (at.ev && r.depth < at.ev.depth && !r.done) return;
        at.ev = { depth: r.depth, done: r.done, lines: r.lines.map((l) => { const c = new Chess(at.fen), sans = []; for (const u of l.pv.slice(0, 10)) { try { sans.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch (e) { break; } } return { ...l, sans }; }) };
        evaluation();
      });
    }

    // ---------- What the last move did ----------
    const say = (cls, title, text = '') => { const s = $('.an-say'); s.className = 'say an-say ' + cls; s.innerHTML = `<h2>${title}</h2><p class="muted">${text}</p>`; };
    const tags = (n, g) => { if (!library) return ''; const t = [library(n.parent.epd).includes(n.san) ? '<span class="chip lib">Library</span>' : ''].filter(Boolean).join(' '); return t ? t + '<br>' : ''; };
    function verdict(n, g) {
      const me = n.parent.fen.split(' ')[1], who = me === 'w' ? 'White' : 'Black', best = OB.goodMoves(n.parent.epd)[0], name = no(n, true).replace('. ', '.').replace('... ', '...') + esc(n.san);
      const good = /best|fine/.test(g.key), pair = g.key === 'fine' && best !== n.san && OB.versus(n.parent.fen, n.san, best), why = pair || OB.why(n.parent.fen, n.san, good, best);
      const text = [n.end === 'mate' ? 'Checkmate.' : n.end ? 'The game is a draw.' : '', good || !best ? '' : `The best move was ${best}.`, why && !n.end ? why.text : ''].filter(Boolean).join(' ');
      say(good ? 'good' : 'miss', `${name} is ${g.label}`, tags(n, g) + esc(me === side ? text : about(text, who))); board.badge(n.to, g);
    }
    async function judge(at) {
      const now = ++token, ready = () => open && now === token;
      if (!on() || !at.parent) { say('', at.parent ? `${no(at, true)}${esc(at.san)}` : 'Starting position', 'Play any move, for either side.'); return think(); }
      const known = () => { const g = OB.grade(at.parent.epd, at.san); return g && OB.whyLine(at.parent.fen, at.san) && g; };
      let g = known(); const theirs = (at.ply % 2 === 1) !== (side === 'w'), fresh = at.fresh; at.fresh = false;
      if (fresh && theirs) stop();
      const felt = !fresh || onFeel(at, g, !theirs, board, ready); // true: nothing more to wait for
      if (!g) {
        stop(); say('', `Checking ${esc(at.san)}`); evaluation();
        g = await OB.engine.judge(at.parent.fen, new Chess(at.parent.fen).move(at.san)); if (!ready()) return;
        moves();
      }
      at.g = g; if (g) { verdict(at, g); if (!felt) onFeel(at, g, true, board, ready); }
      if (!g) say('', esc(at.san), at.end === 'mate' ? 'Checkmate.' : at.end ? 'The game is a draw.' : 'Play any move, for either side.');
      think();
    }

    function go(n) {
      n.fresh = n.parent === cur; cur = n; if (n.end === undefined) { const c = new Chess(n.fen); n.end = c.isCheckmate() ? 'mate' : c.isGameOver() ? 'draw' : ''; }
      board.badge(null); board.set(n.fen, n.parent ? n : null); board.live = !n.end;
      const eco = path(n).reduce((name, k) => { const e = OB.ecoLookup(k.epd); return e && e.exact ? e.name : name; }, ''); $('[data-name]').textContent = eco || 'Play any move, for either side.';
      $('[data-a="first"]').disabled = $('[data-a="prev"]').disabled = !n.parent; $('[data-a="next"]').disabled = $('[data-a="last"]').disabled = !n.kids.length;
      moves(); judge(n);
    }
    const path = (n) => { const p = []; for (; n.parent; n = n.parent) p.unshift(n); return p; };
    // Forward along the line you came from, if you've stepped back out of one.
    const next = () => cur.kids.find((k) => k === cur.went) || cur.kids[0];
    const act = {
      back: () => onBack(),
      first: () => { for (let n = cur; n.parent; n = n.parent) n.parent.went = n; go(root); },
      prev: () => { if (cur.parent) { cur.parent.went = cur; go(cur.parent); } },
      next: () => { const n = next(); if (n) go(n); },
      last: () => { let n = cur; for (;;) { const k = n.kids.find((x) => x === n.went) || n.kids[0]; if (!k) break; n = k; } if (n !== cur) go(n); },
      flip: () => { view = view === 'w' ? 'b' : 'w'; mount(); go(cur); },
      engine: () => { off = !off; try { localStorage.setItem(MODE, off ? '1' : '0'); } catch (e) { /* storage is blocked */ } go(cur); },
    };
    host.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || !host.contains(b)) return; const d = b.dataset;
      if (d.a) act[d.a]();
      else if (d.own) go(add(cur, d.own));
      else if (d.m) go(list[+d.m]);
      else if (d.l) { let n = cur; for (const s of cur.ev.lines[+d.l].sans.slice(0, +d.j + 1)) n = add(n, s); go(n); }
    };
    $('form').onsubmit = (e) => {
      e.preventDefault(); const i = $('form input'), v = i.value.trim(); if (!v || cur.end) return;
      let m = null; for (const t of [v, v[0].toUpperCase() + v.slice(1)]) { try { m = new Chess(cur.fen).move(t); break; } catch (err) { /* not that one */ } }
      if (!m) { i.setAttribute('aria-invalid', 'true'); i.select(); return; }
      i.removeAttribute('aria-invalid'); i.value = ''; go(add(cur, m.san));
    };
    const keys = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const f = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'first', ArrowDown: 'last', f: 'flip', Escape: 'back' }[e.key]; if (f) { e.preventDefault(); act[f](); }
    };
    document.addEventListener('keydown', keys);
    mount(); go(start);
    return () => { if (!open) return; open = false; token++; stop(); document.removeEventListener('keydown', keys); };
  };
})(window.OB = window.OB || {});
