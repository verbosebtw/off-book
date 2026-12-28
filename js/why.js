// "Show why": turns the stored engine lines (js/data/why.js, made by tools/why.mjs) into moves to play through and plain sentences.
// It only claims what the line shows: mates, pieces won, forks that win something, and the evaluation.
(function (OB) {
  const { Chess } = window.ChessLib, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }, COUNT = ['', 'a', 'two', 'three', 'four'];
  const sq = (c) => { const i = A.indexOf(c); return 'abcdefgh'[i % 8] + (1 + (i >> 3)); };
  let map = null;
  const learned = new Map(); // epd -> san -> line, from the engine while you play
  OB.learn = (fen, list) => { const k = OB.epd(fen), m = learned.get(k) || new Map(); for (const x of list) m.set(x.san, x); learned.set(k, m); OB.learnGrades(k, list); };
  const rows = (epd) => {
    if (!map) map = new Map((OB.WHY || '').split(' ').filter(Boolean).map((r) => [r.slice(0, r.indexOf('|')), r.slice(r.indexOf('|') + 1)]));
    const r = map.get(OB.hash(epd)); return r ? r.split('.') : null;
  };

  // -> { score, steps: [{ san, from, to, fen, cap, check }] } for one move, score from the mover's side.
  OB.whyLine = (fen, san) => {
    const list = rows(OB.epd(fen)), c = new Chess(fen), got = learned.get(OB.epd(fen));
    if (!list) { const x = got && got.get(san); return x ? { score: x.s, steps: play(c, x.pv.slice(0, 9)) } : null; }
    let first; try { first = c.move(san); } catch (e) { return null; }
    const row = list.find((r) => sq(r[2]) === first.from && sq(r[3]) === first.to); if (!row || (first.promotion && first.promotion !== 'q')) return null;
    c.undo(); const pv = [];
    for (let i = 2; i < row.length; i += 2) pv.push(sq(row[i]) + sq(row[i + 1]));
    return { score: A.indexOf(row[0]) * 64 + A.indexOf(row[1]) - 2048, steps: play(c, pv) };
  };
  function play(c, pv) {
    const steps = [];
    for (const u of pv) { let m; try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); } catch (e) { break; } steps.push({ san: m.san, from: m.from, to: m.to, fen: m.after, cap: m.captured || '', piece: m.piece, check: c.isCheck() }); }
    return steps;
  }

  const tally = (fen, me) => { const t = { p: 0, n: 0, b: 0, r: 0, q: 0 }; for (const ch of fen.split(' ')[0]) { const k = ch.toLowerCase(); if (k in t) t[k] += (ch !== k) === (me === 'w') ? 1 : -1; } return t; };
  const worth = (t) => Object.keys(t).reduce((s, k) => s + t[k] * V[k], 0);
  // Material change by the last calm point of the line: nobody in check, and nothing being taken just before or after.
  function outcome(fen, line, me) {
    const s = line.steps, base = tally(fen, me); let e = -1;
    for (let i = s.length - 1; i > 0; i--) if (!s[i].check && !s[i].cap && !(s[i + 1] && s[i + 1].cap)) { e = i; break; }
    if (e < 0) return { end: s.length - 1, net: null, real: false };
    const now = tally(s[e].fen, me), d = {}; for (const k in base) d[k] = now[k] - base[k];
    const net = worth(d), total = worth(now); // total: who's ahead on material by then
    // Believe a gain or loss only if the evaluation does too; otherwise it's a pawn that gets won back.
    const real = net > 0 ? (total > 0 ? line.score >= 50 * total : line.score > -150) : net < 0 ? (total < 0 ? line.score <= 45 * total : true) : false;
    return { end: e, net, d, real, back: net > 0 && total <= 0 };
  }
  // What a gain (sign 1) or loss (sign -1) amounts to, in words.
  function haul(d, sign) {
    const g = { p: d.p * sign, m: (d.n + d.b) * sign, r: d.r * sign, q: d.q * sign }, on = Object.keys(g).filter((k) => g[k]);
    if (g.r === 1 && g.m === -1 && !g.p && !g.q) return 'the exchange (a rook for a minor piece)';
    if (on.some((k) => g[k] < 0)) { const n = worth(d) * sign; return `material worth about ${n === 1 ? 'a pawn' : n + ' pawns'}`; }
    const minor = d.n * sign === g.m && g.m > 0 ? 'knight' : d.b * sign === g.m && g.m > 0 ? 'bishop' : 'minor piece';
    const say = { q: 'queen', r: 'rook', m: minor, p: 'pawn' };
    return ['q', 'r', 'm', 'p'].filter((k) => g[k]).map((k) => `${COUNT[g[k]] || g[k]} ${say[k]}${g[k] > 1 ? 's' : ''}`).join(' and ');
  }
  // Does this move attack two bigger or loose pieces at once, and does the line then take one of them with it?
  function fork(steps, i) {
    const s = steps[i], c = new Chess(s.fen), them = c.turn(), us = them === 'w' ? 'b' : 'w', hit = [];
    for (const row of c.board()) for (const p of row) if (p && p.color === them && p.type !== 'p' && c.attackers(p.square, us).includes(s.to) && (p.type === 'k' || V[p.type] > V[s.piece] || !c.attackers(p.square, them).length)) hit.push(p);
    const next = steps[i + 2]; if (hit.length < 2 || !next || next.from !== s.to || !hit.some((p) => p.square === next.to)) return '';
    return hit.sort((a, b) => (b.type === 'k') - (a.type === 'k') || V[b.type] - V[a.type]).slice(0, 2).map((p) => NAME[p.type]).join(' and ');
  }
  const mateIn = (score) => (Math.abs(score) > 1900 ? 2000 - Math.abs(score) : 0);
  // An evaluation in words. score is from `me`'s side.
  OB.evalWords = (score, me) => {
    const w = me === 'w' ? score : -score, who = w > 0 ? 'White' : 'Black', n = Math.abs(w);
    return mateIn(score) ? `${who} has a forced mate` : n < 30 ? 'it\'s about level' : n >= 500 ? `${who} is winning` : `${who} is better by about ${(n / 100).toFixed(1)} pawns`;
  };

  // Why a move is bad (good = false) or good. book: the move to compare with. -> { steps, text } or null.
  OB.why = (fen, san, good, book) => {
    const line = OB.whyLine(fen, san); if (!line || !line.steps.length) return null;
    const me = fen.split(' ')[1], They = me === 'w' ? 'Black' : 'White', out = outcome(fen, line, me), mate = mateIn(line.score), s = line.steps, text = [];
    const list = OB.goodMoves(OB.epd(fen)), other = book && book !== san ? OB.whyLine(fen, book) : null;
    const show = Math.max(Math.min(1, s.length - 1), mate ? s.length - 1 : out.end), cut = { steps: s.slice(0, show + 1) };
    if (!good) {
      const r = s[1], drop = other ? other.score - line.score : 0;
      if (s[0].fen && new Chess(s[0].fen).isGameOver()) return null;
      const f = r ? fork(s, 1) : '';
      if (mate && line.score < 0) text.push(`${They} can now force mate${mate > 1 ? ` in ${mate}` : ''}${r ? `, starting with ${r.san}` : ''}.`);
      else {
        if (r) text.push(f ? `${They} plays ${r.san}, forking your ${f}.` : r.cap ? `${They} plays ${r.san}, taking your ${NAME[r.cap]}.` : `${They}'s best reply is ${r.san}.`);
        const o = other && outcome(fen, other, me);
        if (out.net < 0 && out.real && drop > 40) text.push(line.score > 100 ? `You're still ahead, but this line gives back ${haul(out.d, -1)}.` : `By the end of this line you've lost ${haul(out.d, -1)}${drop + 100 * out.net > 150 ? ', and your position is much worse too' : ''}.`);
        else if (o && out.net !== null && o.real && o.net > 0 && o.net > out.net && drop > 40) text.push(`It also passes up ${book}, which wins ${o.back ? 'back ' : ''}${haul(o.d, 1)}.`);
        else if (out.net === 0) text.push('You don\'t lose material right away. It\'s your position that gets worse.');
        if (other && drop >= 30) text.push(`After ${book}, ${OB.evalWords(other.score, me)}. After ${san}, ${OB.evalWords(line.score, me)}.`);
      }
    } else {
      const f = fork(s, 0);
      if (mate && line.score > 0) text.push(`It forces mate${mate > 1 ? ` in ${mate}` : ''}.`);
      else {
        if (f) text.push(`It forks ${They}'s ${f}.`);
        if (out.net > 0 && out.real) text.push(`It wins ${out.back ? 'back ' : ''}${haul(out.d, 1)} by the end of this line.`);
        text.push(`With best play from here, ${OB.evalWords(line.score, me)}.`);
      }
      if (list.length === 1 && list[0] === san) text.push('It\'s the only good move here. Everything else is an inaccuracy or worse.');
      else if (list[0] === san && list[1]) text.push(`The next best move is ${list[1]}.`);
      else if (list.length) text.push(`The engine's first choice is ${list[0]}, but this is close.`);
    }
    return { ...cut, text: text.join(' ') };
  };
  // An okay move next to a better one: both lines, and the difference in words.
  OB.versus = (fen, san, better) => {
    const a = OB.why(fen, san, true), b = OB.why(fen, better, true); if (!a || !b) return null;
    const me = fen.split(' ')[1], la = OB.whyLine(fen, san), lb = OB.whyLine(fen, better), gap = lb.score - la.score, ga = outcome(fen, la, me), gb = outcome(fen, lb, me), text = [];
    if (mateIn(lb.score) && lb.score > 0 && !(mateIn(la.score) && la.score > 0)) text.push(`${better} forces mate in ${mateIn(lb.score)}.`);
    else {
      if (gb.real && gb.net > 0 && !(ga.net >= gb.net)) text.push(`${better} wins ${gb.back ? 'back ' : ''}${haul(gb.d, 1)} by the end of its line.`);
      const wa = OB.evalWords(la.score, me), wb = OB.evalWords(lb.score, me);
      text.push(wa === wb ? `After either move, ${wa}.` : `After ${better}, ${wb}. After ${san}, ${wa}.`);
      text.push(gap < 15 ? 'There\'s next to nothing between them.' : gap < 50 ? 'The difference is small.' : 'Both are playable, but the difference is real.');
    }
    return { text: text.join(' '), better: b, mine: a };
  };
})(window.OB = window.OB || {});
