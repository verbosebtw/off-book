// Spaced repetition. Every position where it's your move is a card.
// The run log is the only stored truth; cards are rebuilt by replaying it.
(function (OB) {
  const MIN = 60e3, DAY = 864e5;

  const newCard = () => ({ seen: 0, ok: 0, lapses: 0, ivl: 0, ease: 2.5, due: 0, recent: [] });

  // Right when due: 10 min -> 1 day -> 3 days -> grows by ease. Wrong: due again now.
  // Right before it's due changes nothing: passing 1.e4 fifty times today isn't fifty reviews.
  OB.review = (c, ok, t) => {
    const first = !c.seen;
    c.seen++; if (ok) c.ok++;
    c.recent.push(ok ? 1 : 0); if (c.recent.length > 10) c.recent.shift();
    if (!ok) { c.lapses++; c.ivl = 0; c.ease = Math.max(1.3, c.ease - 0.2); c.due = t; return c; }
    if (!first && t < c.due) return c;
    if (first) c.ivl = DAY;
    else if (c.ivl === 0) c.ivl = 10 * MIN;
    else if (c.ivl < DAY) c.ivl = DAY;
    else if (c.ivl < 3 * DAY) c.ivl = 3 * DAY;
    else c.ivl = Math.min(365 * DAY, c.ivl * c.ease);
    c.due = t + c.ivl;
    return c;
  };

  // run: { t, o: openingId, p: 'e4 e5 Nf3', m: [plies you missed], d: 1 if played to the end,
  //        s: only in runs from older versions, which replayed a missed line; the last ply you had already been tested on (or shown) in this line }
  // In those, moves up to s are repeats: getting them right proves nothing new, so it isn't
  // counted, but missing one again is. g: [plies found only after a hint], not counted either.
  OB.runNodes = (tree, run) => {
    const out = []; let n = tree.root;
    for (const san of run.p ? run.p.split(' ') : []) {
      n = n.kids.find((k) => k.san === san);
      if (!n) break; // the book was edited since
      if (!n.yours) continue;
      const ok = !run.m.includes(n.ply), repeat = n.ply <= (run.s || 0) || !!(run.g && run.g.includes(n.ply));
      if (!repeat || !ok) out.push({ node: n, ok, repeat });
    }
    return out;
  };

  // A run that started fresh and reached a result: the end of the line, or a miss.
  OB.finished = (r) => !r.s && !!(r.d || r.m.length || r.r);
  // r: how it ended. won: they slipped and you came out clearly ahead. through: past the opening with no mistake. lost: you slipped.
  OB.clean = (r) => !r.m.length && r.r !== 'lost';

  // The card for a move of yours is keyed by the position you faced before it.
  OB.cards = (tree, runs) => {
    const cards = new Map();
    for (const run of runs) for (const { node, ok } of OB.runNodes(tree, run)) {
      const key = node.parent.epd;
      if (!cards.has(key)) cards.set(key, newCard());
      OB.review(cards.get(key), ok, run.t);
    }
    return cards;
  };
  OB.rate = (c) => (c && c.recent.length ? c.recent.reduce((a, b) => a + b, 0) / c.recent.length : null);
  OB.dueCount = (cards, now) => { let n = 0; for (const c of cards.values()) if (c.due <= now) n++; return n; };

  // How much a position wants to be seen. Missed and due beats new; not due is close to nothing.
  OB.need = (c, now) => {
    if (!c) return 0.6;
    const miss = 1 - OB.rate(c);
    return c.due <= now ? 1 + 1.5 * miss : 0.05 + 0.3 * miss;
  };
  // How much a whole line wants to be seen: its three neediest positions, so long lines get no head start.
  // rest: a position you missed a moment ago, counted as plain new so it doesn't come straight back.
  OB.lineNeed = (leaf, cards, now, rest) => {
    const top = OB.path(leaf).filter((n) => n.yours).map((n) => OB.need(n.parent.epd === rest ? null : cards.get(n.parent.epd), now)).sort((a, b) => b - a).slice(0, 3);
    return top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
  };

  // How often each of the opponent's book replies is really played, as shares that add up to 1.
  // js/data/freq.js holds game counts. A reply nobody plays still gets 2%, so it never vanishes.
  // Your own alternatives, and positions without data, are split evenly.
  let freqMap = null;
  OB.games = (epd) => {
    if (!freqMap) freqMap = new Map((OB.FREQ || '').split(' ').filter(Boolean).map((r) => { const [k, ...mv] = r.split('|'); return [k, new Map(mv.map((x) => { const i = x.lastIndexOf(','); return [x.slice(0, i), +x.slice(i + 1)]; }))]; }));
    return freqMap.get(OB.hash(epd)) || null;
  };
  OB.shares = (n) => {
    const kids = n.kids.filter((k) => k.live), g = kids.length > 1 && kids[0].opp ? OB.games(n.epd) : null;
    const count = kids.map((k) => (g && g.get(k.san)) || 0), sum = count.reduce((a, b) => a + b, 0);
    // +3 games each, so a handful of games can't settle it
    const raw = count.map((c) => (sum ? Math.max(0.02, (c + 3) / (sum + 3 * kids.length)) : 1)), all = raw.reduce((a, b) => a + b, 0);
    return new Map(kids.map((k, i) => [k, raw[i] / all]));
  };
  // The chance a line comes up if the opponent picks replies the way people do.
  OB.lineOdds = (tree, leaf, from = tree.root) => {
    if (!tree.odds) { tree.odds = new Map([[tree.root, 1]]); for (const n of tree.nodes) if (n.live || n === tree.root) for (const [k, p] of OB.shares(n)) tree.odds.set(k, tree.odds.get(n) * p); }
    return tree.odds.get(leaf) / tree.odds.get(from);
  };

  // A position still being fixed: due, and missed in one of its last three tries.
  OB.shaky = (c, now) => !!c && c.due <= now && c.recent.slice(-3).includes(0);
  const REVIEW = 0.25;

  // Weighted random pick, one of two ways. Mostly: how common the line is, times how much it needs work.
  // While you have shaky positions, 25% of picks go to lines that hold one, with rarity counting for much less;
  // otherwise a missed rare line would hardly ever come back. Never the same line twice in a row: that would
  // test short-term memory (use Replay for that). dueOnly keeps to lines with something due.
  // rest: the position just missed gets no boost for this one pick. Its normal odds still apply.
  OB.pickLine = (tree, cards, now, { under, last, rest, dueOnly, rnd = Math.random } = {}) => {
    let pool = under ? tree.leaves.filter((l) => OB.within(l, under)) : tree.leaves;
    if (!under && !dueOnly) { const g = pool.filter((l) => OB.path(l).some((n) => n.gate)); if (g.length) pool = g; }
    if (!pool.length) return null;
    const holds = (test) => (l) => OB.path(l).some((n) => n.yours && n.parent.epd !== rest && test(cards.get(n.parent.epd)));
    if (dueOnly) { const d = pool.filter(holds((c) => c && c.due <= now)); if (d.length) pool = d; }
    if (pool.length > 1) pool = pool.filter((l) => l !== last);
    const shaky = pool.filter(holds((c) => OB.shaky(c, now))), review = shaky.length > 0 && (dueOnly || rnd() < REVIEW);
    if (review) pool = shaky;
    const w = pool.map((l) => OB.lineOdds(tree, l, under) ** (review || dueOnly ? 0.25 : 1) * OB.lineNeed(l, cards, now, rest));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) if ((r -= w[i]) < 0) return pool[i];
    return pool[pool.length - 1];
  };

  // Chance of still being on book after each of your moves (Kaplan-Meier, so runs you
  // quit early and lines of different lengths don't distort it).
  OB.survival = (tree, runs) => {
    const at = [], pass = [];
    for (const run of runs) {
      for (const { node, ok, repeat } of OB.runNodes(tree, run)) {
        if (repeat) continue;
        const k = Math.ceil(node.ply / 2) - 1;
        while (at.length <= k) { at.push(0); pass.push(0); }
        at[k]++; if (ok) pass[k]++;
        if (!ok) break;
      }
    }
    let s = 1;
    return at.map((n, i) => ({ move: i + 1, n, pass: pass[i], s: (s *= n ? pass[i] / n : 1) }));
  };
})(window.OB = window.OB || {});
