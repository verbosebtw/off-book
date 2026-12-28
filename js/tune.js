// What to play: the harmony behind the sounds. It knows the score and nothing of audio; js/sound.js plays what it says.
//
// Home is D. How high the melody may go is how well you stand: the home note is a won opening, a level game is five steps under it.
// Until you're ahead every note comes from the half-whole diminished scale on A, over a low A: the sound of A7, which wants to
// go to D and doesn't. Their move asks (a neighboring note), yours answers. When they slip the question climbs toward what's there to be won and
// hangs a step short of it; the move that takes the advantage resolves it. One that only makes things less bad gets a false ending, B minor.
(function (OB) {
  const STEP = 30, AHEAD = 70, KEEP = 40, LOW = -6, HOME = 12; // centipawns: per step, to be ahead, to stay ahead
  const OCT = [0, 1, 3, 4, 6, 7, 9, 10], TOP = [17, 19, 21, 24, 26, 29], PENTA = [-7, -5, -3, 0, 2, 5, 7, 9, 12, 14, ...TOP]; // semitones from the A below middle C
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const height = OB.height = (cp) => (cp > 150 ? HOME + Math.min(TOP.length - 1, Math.floor((cp - 150) / 120)) : clamp(Math.round(7 + cp / STEP), LOW, HOME));
  const tense = (k) => { const n = Math.min(k, HOME - 1), o = Math.floor(n / 8); return OCT[n - 8 * o] + 12 * o; }; // never the home note itself
  const calm = (k) => (k >= HOME ? TOP[Math.min(k - HOME, TOP.length - 1)] : PENTA.filter((x) => x <= tense(k)).pop() ?? PENTA[0]);
  // From one step to another, both included, in at most n notes.
  const run = (a, b, n) => { const d = Math.abs(b - a), m = Math.min(n, d + 1); return Array.from({ length: m }, (_, i) => tense(m === 1 ? b : Math.round(a + (b - a) * i / (m - 1)))); };

  // v: where the melody is, null at the start of a round. event: what happened. cp: the score from your side, null if it isn't known;
  // for ask and slip, the score you'd have after the right answer. -> { v, play: [sound, how] }
  OB.tune = (v, event, { cp = null, best = true, gift = false, how = .5 } = {}) => {
    v = v ? { ...v } : { at: Math.max(LOW, height(event === 'miss' ? 0 : cp ?? 0) - 4), home: false, cp: cp ?? 0, wait: 0, top: null, hope: null }; // starts low, with room to climb
    const at = v.at, hope = v.hope; v.hope = event === 'ask' || event === 'slip' ? cp : null; // what the right answer should be worth
    if (event === 'ask') {
      const dir = cp !== null && height(cp) < at ? -1 : 1, i = PENTA.indexOf(calm(at));
      return { v, play: ['ask', { k: v.home ? PENTA[clamp(i + dir, 0, PENTA.length - 1)] : tense(at + dir) }] };
    }
    if (event === 'slip') {
      const end = Math.min(HOME - 1, Math.max(at + 2, height(cp ?? v.cp + 100) - 1)), from = Math.min(at + 1, end - 2);
      v.top = end; return { v, play: ['slip', { run: run(from, end, 5) }] };
    }
    if (event === 'miss') {
      const from = Math.min(HOME - 1, v.top ?? at), least = from - 1 - Math.round(how * 2), end = Math.max(LOW - 2, cp === null ? from - 2 - Math.round(how * 8) : Math.min(height(cp), least));
      return { v: { ...v, at: Math.max(LOW, end), home: false, top: null, cp: cp ?? v.cp }, play: ['miss', { run: run(from, end, 6), how }] };
    }
    if (event === 'win') return { v: { ...v, at: HOME, home: true, top: null }, play: ['win', {}] };
    if (event === 'rest') return { v, play: ['rest', { home: v.home || (cp !== null && cp >= AHEAD) }] };
    // answer: a right move of yours
    if (cp === null) cp = best && hope !== null ? hope : v.cp;
    const max = height(cp), was = v.home; v.cp = cp; v.top = null; v.home = cp >= (was ? KEEP : AHEAD);
    if (v.home) { v.at = max; v.wait = 0; const k = calm(max); return { v, play: !was || (gift && max > at) ? ['resolve', { k, full: best }] : ['note', { k, home: true, soft: !best }] }; }
    v.wait++;
    if (gift && best && max > at + 1) { v.at = Math.min(max, HOME - 1); v.wait = 0; return { v, play: ['turn', {}] }; }
    v.at = Math.min(max, HOME - 1, at + (best ? 1 : 0)); return { v, play: ['note', { k: tense(v.at), soft: !best, wait: v.wait }] };
  };
  // A line of n moves played out for you, from one score to another: sinks to where a mistake leaves you, or climbs to what a good move
  // gives and resolves there if you end up ahead. -> what to play for each move
  OB.tuneLine = (from, to, n, bad, how) => {
    const end = Math.min(HOME - 1, height(to)), top = Math.max(end + 2, Math.min(HOME - 1, height(from ?? to + 200)));
    return Array.from({ length: n }, (_, i) => {
      if (bad) return i ? ['note', { k: tense(Math.round(top + (end - top) * i / (n - 1))), soft: true, wait: i }] : ['miss', { run: run(top, top - 1, 2), how }];
      if (i === n - 1 && to >= AHEAD) return ['resolve', { k: calm(height(to)), full: true }];
      return ['note', { k: tense(Math.max(LOW, end - (n - 1 - i))), soft: i > 0, wait: i }];
    });
  };
})(window.OB = window.OB || {});
