// Stockfish in a background thread. Judges moves and answers for the opponent once you're out of the book.
// It's built from strings (js/vendor/stockfish.js), so it works offline and from a file on disk.
(function (OB) {
  const { Chess } = window.ChessLib;
  let worker = null, dead = false, up = null, chain = Promise.resolve(), onLine = null;
  function boot() {
    if (up) return up;
    return (up = new Promise((ok) => {
      const fail = () => { dead = true; if (worker) worker.terminate(); worker = null; ok(false); if (onLine) onLine(null); };
      if (!OB.ENGINE || typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return fail();
      try {
        const shim = `(()=>{const b=atob("${OB.ENGINE.wasm}"),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);self.fetch=async()=>new Response(u,{headers:{'Content-Type':'application/wasm'}});})();\n`;
        const url = URL.createObjectURL(new Blob([shim, OB.ENGINE.js], { type: 'text/javascript' }));
        worker = new Worker(url + '#engine.wasm'); worker.onerror = fail;
        const slow = setTimeout(fail, 20000);
        worker.onmessage = (e) => { const l = String(e.data); if (l === 'uciok') { clearTimeout(slow); worker.postMessage('setoption name Hash value 32'); ok(true); } else if (onLine) onLine(l); };
        worker.postMessage('uci');
      } catch (e) { fail(); }
    }));
  }
  // -> [{ uci, s, pv: [uci...] }], best first, or null if the engine can't run. s: centipawns for the side to move, forced mate in n = 2000 - n.
  function search(fen, { depth = 16, lines = 1, only, ms = 2500, live } = {}) {
    const job = chain.then(async () => {
      if (live && live.stopped) return null;
      if (!(await boot()) || dead || (live && live.stopped)) return null;
      return new Promise((done) => {
        const best = new Map(), end = (r) => { clearTimeout(t); onLine = null; if (live) live.running = false; done(r); }, t = setTimeout(() => { dead = true; if (worker) worker.terminate(); end(null); }, ms + 15000);
        onLine = (l) => {
          if (l === null) return end(null);
          const m = l.match(/ depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+) (?!lowerbound|upperbound).* pv (.+)$/);
          if (m) { const pv = m[5].trim().split(' '); best.set(+m[2], { uci: pv[0], pv, s: m[3] === 'cp' ? Math.max(-1900, Math.min(1900, +m[4])) : m[4] > 0 ? 2000 - m[4] : -2000 - m[4] }); if (live && +m[2] === lines) live.tick(+m[1], [...best.values()]); }
          else if (l.startsWith('bestmove')) end([...best.values()].sort((a, b) => b.s - a.s));
        };
        if (live) live.running = true;
        for (const c of [`setoption name MultiPV value ${lines}`, 'position fen ' + fen, `go depth ${depth} movetime ${ms}${only ? ' searchmoves ' + only : ''}`]) worker.postMessage(c);
      });
    });
    chain = job.catch(() => null); return chain;
  }

  const roots = new Map();
  const root = (fen) => { const k = OB.epd(fen); if (!roots.has(k)) roots.set(k, search(fen, { lines: 3 })); return roots.get(k); };
  const quicks = new Map();
  const win = OB.win = (s) => 1 / (1 + Math.exp(-0.00368208 * (Math.abs(s) > 1900 ? Math.sign(s) * 10000 : s)));
  // How real players choose, fitted to 1600 to 2200 games in 165 positions. They err on 4.5% of moves there; this gives 4.6%.
  // HUMAN: chance falls by a factor of e per this many thousandths of winning chance. TASTE: kinds of moves they like more or less than that.
  OB.HUMAN = 45;
  const TASTE = { castle: 6.9, take: 2.5, develop: 1.1, pawn: 1.1, edge: 0.5, again: 0.35, home: 0.25, check: 0.2, kingRook: 0.2 };
  const kind = (m) => {
    const back = m.color === 'w' ? '1' : '8';
    return m.captured ? 'take' : m.san[0] === 'O' ? 'castle' : 'nbq'.includes(m.piece) && m.to[1] === back ? 'home' : 'kr'.includes(m.piece) ? 'kingRook'
      : m.piece === 'p' && 'ah'.includes(m.from[0]) ? 'edge' : m.san.includes('+') ? 'check' : m.piece === 'p' ? 'pawn' : m.from[1] === back ? 'develop' : 'again';
  };
  OB.engine = {
    ok: () => !dead && !!OB.ENGINE,
    warm: boot,
    // Start thinking about a position while you do.
    ponder: (fen) => { if (!OB.goodMoves(OB.epd(fen)).length) root(fen); },
    // The score of a position you've just moved into, from your side, or null.
    async after(fen) { const r = await root(fen); return r && r.length ? -r[0].s : null; },
    // A fast look, for reactions that can't wait: the score for the side to move, or null.
    quick(fen) { const k = OB.epd(fen); if (!quicks.has(k)) quicks.set(k, search(fen, { depth: 12, ms: 300 }).then((r) => (r && r.length ? r[0].s : null))); return quicks.get(k); },
    // Thinks about a position for as long as you look at it, telling tell({ depth, lines, done }) as it gets deeper, or tell(null) if it can't. -> stop
    watch(fen, tell) {
      const n = Math.min(3, new Chess(fen).moves().length); let last = null;
      const live = { stopped: false, running: false, tick: (depth, lines) => { last = { depth, lines }; if (!live.stopped && depth > 5) tell({ ...last, done: false }); } };
      search(fen, { depth: 24, lines: n, ms: 15000, live }).then((r) => { if (!live.stopped) tell(last && r ? { ...last, done: true } : null); });
      return () => { if (live.stopped) return; live.stopped = true; if (live.running && worker) worker.postMessage('stop'); };
    },
    // Grades a move and remembers the lines, so OB.grade, OB.goodMoves and OB.why work here too. -> grade or null.
    async judge(fen, move) {
      const top = await root(fen); if (!top || !top.length) return null;
      const uci = move.from + move.to + (move.promotion || ''); let all = top;
      if (!top.some((x) => x.uci === uci)) { const one = await search(fen, { only: uci }); if (!one || !one.length) return null; all = [...top, one[0]].sort((a, b) => b.s - a.s); }
      const c = new Chess(fen), named = all.map((x) => ({ ...x, san: c.moves({ verbose: true }).find((m) => m.lan === x.uci).san })), best = win(named[0].s);
      OB.learn(fen, named.map((x) => ({ ...x, loss: Math.round((best - win(x.s)) * 1000) })));
      return OB.grade(OB.epd(fen), move.san);
    },
    // A stand-in for a real player where there's no game data: the better the move, the likelier, but they do slip. -> verbose move or null.
    async human(fen, rnd = Math.random) {
      const r = await search(fen, { depth: 9, lines: 40, ms: 1500 }); if (!r || !r.length) return null;
      const all = new Map(new Chess(fen).moves({ verbose: true }).map((m) => [m.lan, m])), top = win(r[0].s);
      const w = r.map((x) => Math.exp((win(x.s) - top) * 1000 / OB.HUMAN) * TASTE[kind(all.get(x.uci))]); let k = rnd() * w.reduce((a, b) => a + b, 0);
      return all.get(r[Math.max(0, w.findIndex((x) => (k -= x) < 0))].uci);
    },
  };
})(window.OB = window.OB || {});
