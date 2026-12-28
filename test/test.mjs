// node test/test.mjs
import assert from 'node:assert/strict'; import { load } from '../tools/load.mjs';
const OB = load(['js/vendor/chess.js', 'js/data/eco.js', 'js/data/books.js', 'js/data/grades.js', 'js/data/freq.js', 'js/data/why.js', 'js/book.js', 'js/why.js', 'js/srs.js', 'js/tune.js']);
const DAY = 864e5; let t0 = Date.now(), bad = 0;
for (const b of OB.BUILTIN) {
  const tree = OB.buildTree(b.pgn, b.side); b.tree = tree;
  const byPos = new Map();
  for (const n of tree.nodes) for (const k of n.kids) if (k.yours) { const s = byPos.get(n.epd) || new Set(); s.add(k.san); byPos.set(n.epd, s); if (s.size > 1 && b.multi) console.log('two book moves', b.id, [...s], OB.lineText(k)); else if (s.size > 1) { bad++; console.log('TWO BOOK MOVES', b.id, [...s], OB.lineText(k)); } }
  console.log(b.id.padEnd(9), tree.leaves.length, 'lines', byPos.size, 'positions');
  if (process.argv[2]) for (const l of tree.leaves) console.log('   ', l.name, '|', OB.lineText(l));
}
console.log('built in', Date.now() - t0, 'ms');
assert.equal(bad, 0);

// Move quality: every book position graded, and no book move is a mistake
let ungraded = 0; const poor = [];
for (const b of OB.BUILTIN) for (const n of b.tree.nodes) if (n.yours) { const q = OB.grade(n.parent.epd, n.san); if (!q) ungraded++; else if (/^(slip|bad|awful)$/.test(q.key)) poor.push(`${q.key}: ${b.id} ${OB.lineText(n)}`); }
console.log(ungraded, 'ungraded;', poor.length, 'book moves below good', poor);
if (!process.argv.includes('partial')) assert.equal(ungraded, 0, 'run tools/grade.mjs');
assert.ok(!poor.some((x) => /^(bad|awful)/.test(x) && !/elephant/.test(x)));

// PGN import: numbers, nested variations, comments, NAGs, several games, zeros for castling
let t = OB.buildTree('[Event "x"]\n1. e4 {best} e5 (1... c5 2. Nf3 (2. c3 d5) 2... d6) 2. Nf3! $1 Nc6 3.Bc4 Bc5 4. 0-0 *\n\n[Event "y"]\n1. d4 d5 1-0', 'w');
assert.deepEqual([...t.leaves].map(OB.lineText), ['1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.O-O', '1.e4 c5 2.Nf3', '1.e4 c5 2.c3', '1.d4']);
assert.equal(t.root.kids[0].note, 'best');
assert.equal(OB.buildTree('e4 e5\nd4 d5', 'b').leaves.length, 2);
assert.throws(() => OB.buildTree('1. e4 e5 2. Ke3', 'w'), /isn't a legal move after 1\.e4 e5/);
t = OB.buildTree('1. e4 e5 2. Nf3!! ∓ {[%c_effect f3;square;f3;type;Brilliant]} Nc6 ⩱ -+', 'w'); assert.deepEqual([t.nodes[3].mark, t.nodes[3].note, t.nodes.length], ['!!', '', 5]);
assert.throws(() => OB.buildTree('', 'w'), /No moves/);
assert.throws(() => OB.buildTree('1. e4 (1. d4', 'w'), /never closed/);

// Scheduling
const c = { seen: 0, ok: 0, lapses: 0, ivl: 0, ease: 2.5, due: 0, recent: [] };
OB.review(c, false, 0); assert.equal(c.due, 0);
OB.review(c, true, 1); assert.equal(c.ivl, 600e3);
OB.review(c, true, 2); assert.equal(c.ivl, 600e3, 'early success must not stretch the interval');
OB.review(c, true, 700e3); assert.equal(c.ivl, DAY);

// A line you keep failing should come up far more than the ones you know.
const tree = OB.BUILTIN[0].tree, weak = tree.leaves[4], runs = []; let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let now = 1e12, last, hits = 0, N = 400;
for (let i = 0; i < N; i++) {
  const line = OB.pickLine(tree, OB.cards(tree, runs), now, { last, rnd }); last = line;
  runs.push({ t: now, o: 'italian', p: OB.path(line).map((n) => n.san).join(' '), m: line === weak ? [weak.ply] : [], d: 1 }); now += 60e3;
  if (i >= 50 && line === weak) hits++;
}
const share = hits / (N - 50); console.log('weak line share', share.toFixed(2), 'vs even', (1 / tree.leaves.length).toFixed(2)); assert.ok(share > 3 / tree.leaves.length);

// Common replies come up in proportion to how often they're played, and a weak rare line still climbs
{
  const real = OB.FREQ, pgn = 'e4 e5 Nf3 Nc6 Bc4\ne4 e5 Nf3 Nf6 Nxe5', T = OB.buildTree(pgn, 'w');
  const fork = T.nodes.find((n) => n.kids.length > 1), [A, B] = T.leaves;
  T.odds = new Map(); const set = (a, b) => { for (const l of [[A, a], [B, b]]) T.odds.set(l[0], l[1]); T.odds.set(T.root, 1); };
  set(.8, .2);
  const share = (cards) => { let k = 0; for (let i = 0; i < 20000; i++) if (OB.pickLine(T, cards, 1e12, { rnd }) === B) k++; return k / 20000; };
  const even = share(new Map()); assert.ok(Math.abs(even - .2) < .015, even);
  const ok = OB.path(A).map((n) => n.san).join(' '), no = OB.path(B).map((n) => n.san).join(' ');
  const weakRare = share(OB.cards(T, [{ t: 1e12 - 2, p: ok, m: [], d: 1 }, { t: 1e12 - 1, p: no, m: [5], d: 0 }])); assert.ok(weakRare > .5, weakRare);
  console.log('20% reply: seen', even.toFixed(2), 'when both are new,', weakRare.toFixed(2), 'when you know the common one and just missed the rare one');
}

// Opening moves are played for you: every line in every book still leaves you something to play
for (const b of OB.BUILTIN) { const x = OB.skipIntro(OB.buildTree(b.pgn, b.side), b.start), n = x.nodes.filter((k) => k.auto).length; assert.equal(n, new Set(b.start.split('/').flatMap((l) => l.trim().split(' ').map((_, i, a) => a.slice(0, i + 1).join(' ')))).size, b.id); for (const l of x.leaves) assert.ok(OB.path(l).some((k) => k.yours), b.id + ' ' + OB.lineText(l)); }
{ const x = OB.skipIntro(OB.buildTree('e4 e5 Nf3 Nc6 Bc4\ne4 e5 Nf3 Nf6 Nxe5', 'w')); assert.equal(x.nodes.filter((k) => k.auto).length, 3); assert.equal(OB.skipIntro(OB.buildTree('e4 e5 Nf3', 'w')).nodes.filter((k) => k.auto).length, 0); }

// Forks inside the opening moves keep their real odds, and a position you just missed rests for one pick
{
  const b = OB.BUILTIN.find((x) => x.id === 'elephant'), E = OB.skipIntro(OB.buildTree(b.pgn, b.side), b.start), at = (l) => E.nodes.find((n) => OB.lineText(n) === l);
  const d4 = OB.shares(at('1.e4 e5')).get(at('1.e4 e5 2.d4')); assert.ok(d4 > .02 && d4 < .15, d4);
  const e4 = at('1.e4 e5 2.Nf3 d5 3.exd5 e4'), key = e4.parent.epd, cards = OB.cards(E, [{ t: 1e12 - 1, p: 'e4 e5 Nf3 d5 exd5 e4', m: [6], d: 0 }]);
  const seen = (o, c = cards) => { let k = 0; for (let i = 0; i < 4000; i++) if (OB.path(OB.pickLine(E, c, 1e12, { rnd, ...o })).some((n) => n.yours && n.parent.epd === key)) k++; return k / 4000; };
  const base = seen({}, new Map()), next = seen({ rest: key }), later = seen({}); console.log('missed position: usual', base, 'next pick', next, 'after that', later);
  assert.ok(Math.abs(next - base) < .04 && later > base + .1 && later < .85);
}

// A missed line that almost nobody plays still comes back
{
  const b = OB.BUILTIN.find((x) => x.id === 'elephant'), E = OB.buildTree(b.pgn, b.side);
  const rare = [...E.leaves].sort((x, y) => OB.lineOdds(E, x) - OB.lineOdds(E, y))[0], P = OB.path(rare), my = P.filter((n) => n.yours).at(-1), key = my.parent.epd;
  const cards = OB.cards(E, [{ t: 1e12 - 1, p: P.map((n) => n.san).join(' '), m: [my.ply], d: 0 }]);
  let k = 0; for (let i = 0; i < 2000; i++) if (OB.path(OB.pickLine(E, cards, 1e12, { rnd })).some((n) => n.yours && n.parent.epd === key)) k++;
  assert.ok(k / 2000 > .18 && k / 2000 < .4, k / 2000); assert.ok(OB.games(E.nodes.find((n) => OB.lineText(n) === '1.e4 e5 2.Nf3 d5').epd), 'run tools/freq.mjs');
}

// Survival: 2 runs, one misses the 2nd move -> 100%, 50%
const L = tree.leaves[0], P = OB.path(L).map((n) => n.san).join(' ');
const s = OB.survival(tree, [{ t: 1, p: P, m: [] }, { t: 2, p: P, m: [3] }]);
assert.equal(s[0].s, 1); assert.equal(s[1].s, 0.5); assert.equal(s[2].n, 1);
// Restart after missing move 2 (ply 3): repeats earn nothing, new ground counts, a repeated miss counts
const first = { t: 1, p: P.split(' ').slice(0, 3).join(' '), m: [3], d: 0 }, again = { t: 2, p: P, m: [], d: 1, s: 3 };
let cs = OB.cards(tree, [first, again]); const [m1, m2, m3] = OB.path(L).filter((n) => n.yours).map((n) => cs.get(n.parent.epd));
assert.deepEqual([m1.seen, m2.seen, m2.ok, m3.seen, m3.ok], [1, 1, 0, 1, 1]);
assert.equal(OB.cards(tree, [first, { ...first, t: 2, s: 3 }]).get(OB.path(L)[2].parent.epd).lapses, 2);
const s2 = OB.survival(tree, [first, again]); assert.deepEqual([s2[0].n, s2[1].n, s2[1].s, s2[2].n], [1, 1, 0, 1]);
assert.deepEqual([OB.finished(first), OB.finished(again)], [true, false]);
// A move found after a "good, but not the book move" hint earns nothing, but a miss there still counts
const hint = OB.cards(tree, [{ t: 1, p: P, m: [], d: 1, g: [3] }]), k2 = OB.path(L)[2].parent.epd; assert.equal(hint.get(k2), undefined);
assert.equal(OB.cards(tree, [{ t: 1, p: P, m: [3], d: 0, g: [3] }]).get(k2).lapses, 1);
// Show why: every move you can play has a line, and what it says never contradicts the evaluation
{
  const { Chess } = OB.window.ChessLib; let missing = 0, moves = 0, said = 0; const odd = [];
  const seen = new Set();
  for (const b of OB.BUILTIN) for (const n of OB.skipIntro(OB.buildTree(b.pgn, b.side), b.start).nodes) if (n.yours && !seen.has(n.parent.epd + n.san)) {
    seen.add(n.parent.epd + n.san); const fen = n.parent.fen, good = OB.why(fen, n.san, true); if (!good) { missing++; continue; }
    const all = new Chess(fen).moves().filter((m) => !/=[NBR]/.test(m)), pick = all.filter((_, i) => i % 9 === n.ply % 9);
    for (const m of pick) { const q = OB.grade(n.parent.epd, m); if (!q || /best|fine/.test(q.key)) continue; moves++; const w = OB.why(fen, m, false, n.san), l = OB.whyLine(fen, m); if (!w) { if (!new Chess(l ? l.steps[0].fen : fen).isGameOver()) odd.push('none ' + OB.lineText(n.parent) + ' ' + m); continue; }
      said++; if (w.steps[0].san !== m || /undefined|NaN|null/.test(w.text)) odd.push(m + ' ' + w.text); if (/you've lost/.test(w.text) && l.score > 100) odd.push('lost but better: ' + OB.lineText(n.parent) + ' ' + m + ' ' + w.text); if (/force mate/.test(w.text) && l.score > -1900) odd.push('mate? ' + m); }
    if (/undefined|NaN|null/.test(good.text) || (/It wins (?!back)/.test(good.text) && OB.whyLine(fen, n.san).score < 0)) odd.push(n.san + ' ' + good.text);
  }
  console.log('show why:', said, 'of', moves, 'bad moves explained,', missing, 'book moves without a line', odd.slice(0, 8));
  if (!process.argv.includes('partial')) assert.equal(missing, 0, 'run tools/why.mjs'); assert.equal(odd.length, 0);
}
{ // live grades, results, and the opponent playing into the opening
  const fen = '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', e = OB.epd(fen); assert.equal(OB.goodMoves(e).length, 0);
  OB.learnGrades(e, [{ san: 'Kd3', loss: 0 }, { san: 'Kf3', loss: 30 }, { san: 'Kf2', loss: 400 }]); assert.deepEqual([...OB.goodMoves(e)], ['Kd3', 'Kf3']); assert.equal(OB.grade(e, 'Kf2').key, 'awful'); assert.equal(OB.grade(e, 'Kd2'), null);
  const f = (r) => [OB.finished(r), OB.clean(r)]; assert.deepEqual([f({ m: [], r: 'lost' }), f({ m: [], r: 'won' }), f({ m: [5] }), f({ m: [] })], [[true, false], [true, true], [true, false], [false, true]]);
  for (const b of OB.BUILTIN) { const t = OB.skipIntro(OB.buildTree(b.pgn, b.side), b.start), gates = t.nodes.filter((n) => n.gate); assert.equal(gates.length, b.start.split('/').length, b.id); for (let i = 0; i < 300; i++) { const l = OB.pickLine(t, new Map(), Date.now()); assert(OB.path(l.line || l).some((n) => n.gate), b.id); } }
}
{ // the library's moves are labeled as its own, and all of them are in the book
  const b = OB.BUILTIN.find((x) => x.id === 'elephant'), at = (...m) => { const c = new OB.window.ChessLib.Chess(); m.forEach((x) => c.move(x)); return OB.epd(c.fen()); };
  assert.deepEqual([...OB.libraryMoves(at('e4', 'e5', 'Nf3', 'd5', 'Nxe5'))], ['Nf6']); assert.equal(OB.libraryMoves(at('d4')).length, 0);
  const all = new Set(OB.buildTree(b.pgn, 'b').nodes.filter((n) => n.parent).map((n) => n.parent.epd + n.san)), lib = OB.buildTree(b.library, 'b').nodes.filter((n) => n.parent); assert.equal(lib.length > 900 && lib.every((n) => all.has(n.parent.epd + n.san)), true);
}
// Sounds follow the score: no higher than you stand, no home note until you're ahead
{
  const TENSE = new Set([0, 1, 3, 4, 6, 7, 9, 10]), D = [17, 29], play = (evs) => { let v = null; return evs.map(([e, o]) => { const x = OB.tune(v, e, o); v = x.v; return { ...x, name: x.play[0], ...x.play[1] }; }); };
  const right = (cp, more) => ['answer', { cp, ...more }], many = (cp, n) => play(Array(n).fill(right(cp)));
  const level = many(0, 12), worse = many(-100, 12), top = (l) => l.at(-1).k;
  assert.ok(level.every((x) => x.name === 'note' && !x.home && TENSE.has(((x.k % 12) + 12) % 12) && !D.includes(x.k)));
  assert.equal(new Set(level.slice(-6).map((x) => x.k)).size, 1); // climbs as far as the score goes, then holds
  assert.ok(level[0].k < top(level) && top(worse) < top(level) && top(level) < top(many(60, 12)));
  const drop = play([...Array(6).fill(right(30)), right(-60)]); assert.ok(drop[6].k < drop[5].k);
  const won = play([right(0), right(0), ['slip', { cp: 140 }], right(140, { gift: true }), ['ask', { cp: 140 }], right(140), right(20)]);
  assert.deepEqual(won.map((x) => x.name), ['note', 'note', 'slip', 'resolve', 'ask', 'note', 'note']); assert.equal(won[5].home, true); assert.ok(!won[6].home);
  assert.ok(won[2].run.every((k, i, a) => !i || k > a[i - 1]) && !D.includes(won[2].run.at(-1)));
  const missed = play([right(0), ['slip', { cp: 140 }], right(0, { gift: true, best: false }), right(100)]); assert.deepEqual(missed.map((x) => x.name), ['note', 'slip', 'note', 'resolve']);
  assert.deepEqual(play([right(-200), ['slip', { cp: 0 }], right(0, { gift: true })]).map((x) => x.name), ['note', 'slip', 'turn']); // better, not ahead
  assert.equal(play([right(0), ['slip', { cp: 200 }], ['answer', { gift: true }]])[2].name, 'resolve'); // no score for your move yet: what it should be worth
  const fall = (cp, how) => play([right(0), right(0), right(0), ['miss', { cp, how }]])[3].run; assert.ok(fall(-600, 1).at(-1) < fall(-90, .2).at(-1) && fall(-90, .2).at(-1) < fall(-90, .2)[0]);
  for (let cp = -2000, h = -99; cp <= 2000; cp += 10) { assert.ok(OB.height(cp) >= h); h = OB.height(cp); }
  assert.equal(OB.height(150), 12); assert.ok(OB.height(140) < 13);
}

console.log('all good');
