// Turns PGN movetext into a tree of positions.
(function (OB) {
  const { Chess } = window.ChessLib;

  // Position identity: board, side to move, castling, en passant. Same key = transposition.
  OB.epd = (fen) => fen.split(' ').slice(0, 4).join(' ');

  // FNV-1a, used to look positions up in the named-openings table.
  OB.hash = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(36);
  };

  let ecoMap = null;
  // -> { name, exact } for a position on the way through named theory, else null.
  OB.ecoLookup = (epd) => {
    if (!OB.ECO) return null;
    if (!ecoMap) {
      ecoMap = new Map();
      for (const part of OB.ECO.exact.split(' ')) { const [h, i] = part.split(':'); ecoMap.set(h, { name: OB.ECO.names[parseInt(i, 36)], exact: true }); }
      for (const part of OB.ECO.via.split(' ')) { const [h, i] = part.split(':'); if (!ecoMap.has(h)) ecoMap.set(h, { name: OB.ECO.names[parseInt(i, 36)], exact: false }); }
    }
    return ecoMap.get(OB.hash(epd)) || null;
  };

  // Move quality, from the chance of winning a move gives up against the best one (chess.com's cutoffs).
  // -> { key, label, icon } or null where the position was never analyzed (books you add yourself).
  const GRADES = [[5, 'best', 'the best move', '★'], [50, 'fine', 'a good move', '✓'], [100, 'slip', 'an inaccuracy', '?!'], [200, 'bad', 'a mistake', '?'], [Infinity, 'awful', 'a blunder', '??']];
  let gradeMap = null;
  const live = new Map(); // positions the engine looked at while you played: only a few moves each
  OB.learnGrades = (epd, list) => { const old = live.get(epd) || []; live.set(epd, [...list.map((x) => x.san + ',' + x.loss), ...old.filter((o) => !list.some((x) => o.startsWith(x.san + ',')))].sort((a, b) => a.slice(a.lastIndexOf(',') + 1) - b.slice(b.lastIndexOf(',') + 1))); };
  const graded = (epd) => {
    if (!gradeMap) gradeMap = new Map((OB.GRADES || '').split(' ').map((r) => { const [k, ...mv] = r.split('|'); return [k, mv]; }));
    return gradeMap.get(OB.hash(epd)) || live.get(epd);
  };
  OB.grade = (epd, san) => {
    const mv = graded(epd); if (!mv) return null;
    const hit = mv.find((x) => x.slice(0, x.lastIndexOf(',')) === san), unsure = !hit && live.get(epd) === mv, loss = hit ? +hit.slice(hit.lastIndexOf(',') + 1) : 999;
    if (unsure) return null;
    const [, key, label, icon] = GRADES.find((g) => loss <= g[0]); return { key, label, icon };
  };
  // The moves that make the opening are played for you, so they aren't yours to learn: auto, not yours.
  // Without a given start (books you add), that's what all lines share, up to three moves each.
  OB.skipIntro = (tree, start) => {
    const mark = (n) => { n.auto = true; n.yours = false; };
    // gate: the opening is on the board from here. The opponent always plays into it (see OB.pickLine).
    if (start) for (const line of start.split('/')) { let n = tree.root; for (const san of line.trim().split(/\s+/)) { n = n && n.kids.find((k) => k.san === san); if (n) mark(n); } if (n) n.gate = true; }
    else if (tree.leaves.length > 1) { let n = tree.root; for (let i = 0; i < 6; i++) { const live = n.kids.filter((k) => k.live); if (live.length !== 1 || tree.leaves.includes(live[0])) break; mark(n = live[0]); } }
    return tree;
  };
  // The author's own marks. On your moves they outrank the engine's label.
  OB.fault = (n) => (n.yours ? null : { '?!': { key: 'slip', label: 'an inaccuracy', icon: '?!' }, '?': { key: 'bad', label: 'a mistake', icon: '?' }, '??': { key: 'awful', label: 'a blunder', icon: '??' } }[n.mark] || null);
  OB.praise = (n) => ({ '!!': { key: 'bril', label: 'a brilliant move', icon: '!!' }, '!': { key: 'great', label: 'a great move', icon: '!' }, '!?': { key: 'great', label: 'an interesting move', icon: '!?' } }[n.mark] || null);
  OB.blame = (n) => ({ '?!': 'an inaccuracy', '?': 'a mistake', '??': 'a blunder' }[n.mark] || '');
  OB.goodMoves = (epd) => (graded(epd) || []).map((x) => [x.slice(0, x.lastIndexOf(',')), +x.slice(x.lastIndexOf(',') + 1)]).filter((x) => x[1] <= 50).map((x) => x[0]);

  // Accepts real PGN (headers, comments, nested variations, several games)
  // or bare lines of moves, one line per row.
  function parseMoves(text) {
    const root = { raw: null, kids: [] };
    if (/\[\s*FEN\s+"/i.test(text)) throw new Error('Books have to start from the normal starting position. This PGN has a custom FEN.');
    const re = /\[\s*\w+\s+"[^"]*"\s*\]|\{[^}]*\}|;[^\n]*|\n|[()]|\$\d+|[^\s(){};]+/g;
    const numbered = /(^|\s)1\s*\./.test(text.replace(/\{[^}]*\}/g, ''));
    let cur = root, prev = null, stack = [], m;
    while ((m = re.exec(text))) {
      let t = m[0];
      if (t[0] === '[') { cur = root; prev = null; stack = []; continue; }
      if (t === '\n') { if (!numbered && !stack.length) { cur = root; prev = null; } continue; }
      if (t[0] === '{') { if (cur !== root) { const c = t.slice(1, -1).replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(); if (c && !cur.note) cur.note = c; } continue; }
      if (t[0] === ';' || t[0] === '$') continue;
      if (t === '(') { if (!prev) throw new Error('A variation "(" opens before any move.'); stack.push([cur, prev]); cur = prev; prev = null; continue; }
      if (t === ')') { if (!stack.length) throw new Error('There is a ")" without a matching "(".'); [cur, prev] = stack.pop(); continue; }
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) { if (!stack.length) { cur = root; prev = null; } continue; }
      const num = t.match(/^(\d+)(\.+|…)?/);
      if (num && !/^0-0/.test(t)) {
        if (num[1] === '1' && !/\.{2,}|…/.test(num[2] || '') && !stack.length) { cur = root; prev = null; }
        t = t.slice(num[0].length);
      }
      const mark = (t.match(/[!?]+$/) || [''])[0];
      t = t.replace(/^[.…]+/, '').replace(/[!?]+$/, '').replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
      if (!t || /^(e\.p\.|N|\+-|-\+|=|\+=|=\+|[±∓⩲⩱∞□⟳→↑⇆]+)$/.test(t)) continue;
      let kid = cur.kids.find((k) => k.raw === t);
      if (!kid) { kid = { raw: t, kids: [] }; cur.kids.push(kid); }
      if (mark && !kid.mark) kid.mark = mark;
      prev = cur; cur = kid;
    }
    if (stack.length) throw new Error('A variation "(" is never closed.');
    return root;
  }

  // Builds { root, nodes, leaves, side }.
  OB.buildTree = (pgn, side) => {
    const raw = parseMoves(pgn);
    const chess = new Chess();
    const nodes = [];
    const make = (parent, san, mv) => {
      const fen = chess.fen(), epd = OB.epd(fen), eco = OB.ecoLookup(epd);
      const n = { i: nodes.length, parent, san, ply: parent ? parent.ply + 1 : 0, fen, epd, kids: [], note: '',
        from: mv && mv.from, to: mv && mv.to, promotion: mv && mv.promotion,
        name: eco && eco.exact ? eco.name : parent ? parent.name : '' };
      n.yours = parent ? (n.ply % 2 === 1) === (side === 'w') : false; // did your side play this move
      n.opp = !!parent && !n.yours; // the opponent's; stays true for moves the app plays for you
      nodes.push(n);
      if (parent) parent.kids.push(n);
      return n;
    };
    const root = make(null, null, null);
    (function walk(r, n) {
      for (const k of r.kids) {
        let mv;
        try { mv = chess.move(k.raw); } catch (e) { mv = null; }
        if (!mv) throw new Error(`"${k.raw}" isn't a legal move after ${n.san ? OB.lineText(n) : 'the starting position'}.`);
        const node = n.kids.find((x) => x.san === mv.san) || make(n, mv.san, mv);
        if (k.note && !node.note) node.note = k.note;
        if (k.mark && !node.mark) node.mark = k.mark; // !!, !, ?!, ?, ?? from the author
        walk(k, node);
        chess.undo();
      }
    })(raw, root);
    if (!nodes.some((n) => n.yours)) throw new Error(nodes.length === 1 ? 'No moves found.' : 'There are no moves for your side in this book.');
    // A trailing opponent move asks nothing of you, so a run ends at the last move of yours.
    const leaves = [];
    (function mark(n) {
      let deeper = false;
      for (const k of n.kids) deeper = mark(k) || deeper;
      n.live = n.yours || deeper;
      if (n.yours && !deeper) leaves.push(n);
      return n.live;
    })(root);
    return { root, nodes, leaves, side };
  };

  // What someone else's collection plays in a position (a book's `library`), however you got there: a list of moves, maybe empty.
  let shelf = null;
  OB.libraryMoves = (epd) => {
    if (!shelf) { shelf = new Map(); for (const b of OB.BUILTIN) if (b.library) for (const n of OB.buildTree(b.library, b.side).nodes) if (n.parent) { const l = shelf.get(n.parent.epd) || []; if (!l.includes(n.san)) l.push(n.san); shelf.set(n.parent.epd, l); } }
    return shelf.get(epd) || [];
  };

  OB.path = (n) => { const p = []; for (; n.parent; n = n.parent) p.unshift(n); return p; };
  OB.moveNo = (n) => (n.ply % 2 ? `${(n.ply + 1) / 2}.` : `${n.ply / 2}...`) + n.san;
  OB.lineText = (n) => OB.path(n).map((x, i) => (x.ply % 2 ? `${(x.ply + 1) / 2}.${x.san}` : x.san)).join(' ');
  OB.within = (n, anc) => { for (; n; n = n.parent) if (n === anc) return true; return false; };
})(window.OB = window.OB || {});
