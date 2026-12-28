// Sound, made on the spot from sine waves. Which notes, and why, is decided in js/tune.js.
(function (OB) {
  const KEY = 'off-book:muted', AC = window.AudioContext || window.webkitAudioContext;
  const semi = (f, n) => f * 2 ** (n / 12), note = (k) => semi(220, k); // k: semitones from the A below middle C
  let ctx = null, out = null, last = null, muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage is blocked */ }

  // Browsers only allow sound after you've clicked or pressed something.
  function wake() {
    if (muted || !AC) return;
    if (!ctx) { try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; } out = chain(ctx); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  for (const e of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(e, wake, { passive: true, capture: true });
  function chain(c) { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = .55; k.threshold.value = -9; k.knee.value = 6; k.ratio.value = 4; g.connect(k).connect(c.destination); return g; }

  // One note: swells in, dies away. bend: semitones it slides by.
  function tone(c, bus, f, at, { vol = .3, len = .5, rise = .03, bend = 0, type = 'sine', hold = 0 } = {}) {
    const o = c.createOscillator(), g = c.createGain(), end = at + rise + hold + len; o.type = type;
    o.frequency.setValueAtTime(f, at); if (bend) o.frequency.exponentialRampToValueAtTime(semi(f, bend), end);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.setValueAtTime(vol, at + rise + hold); g.gain.exponentialRampToValueAtTime(.0008, end); g.gain.linearRampToValueAtTime(0, end + .02);
    o.connect(g).connect(bus); o.start(at); o.stop(end + .03);
  }
  // A soft pulse, with a faint octave above so small speakers carry it.
  const pulse = (c, b, f, t, vol, len = .45) => { tone(c, b, f, t, { vol, len }); tone(c, b, f * 2, t, { vol: vol * .22, len: len * .7 }); };
  // What the harmony stands on, far under the melody. The faint octave is for phone speakers.
  const floor = (c, b, k, t, vol, len) => { tone(c, b, note(k), t, { vol, len, rise: .05 }); tone(c, b, note(k + 12), t, { vol: vol * .35, len: len * .8, rise: .05 }); };
  const A = -12, D = -7, TRITONE = [4, 10]; // C sharp and G: they pull to D and F sharp

  const play = {
    // Your move. Not ahead yet: over a low A, with the tritone under the note growing the longer it goes unresolved. Ahead: over D.
    note: (c, b, t, { k, home, soft, wait = 0 }) => {
      pulse(c, b, note(k), t, soft ? .24 : .4, soft ? .34 : .55); floor(c, b, home ? D : A, t, soft ? .08 : .13, .6);
      if (home) tone(c, b, note(0), t, { vol: .05, len: .5 }); else tone(c, b, note(k - 6), t + .02, { vol: Math.min(.13, .03 + .02 * wait) * (soft ? .7 : 1), len: .55 });
    },
    // Their move: a short, quiet question.
    ask: (c, b, t, { k }) => pulse(c, b, note(k), t, .24, .26),
    // Their mistake: the question climbs, and its last note hangs there over the tritone.
    slip: (c, b, t, { run }) => run.forEach((k, i) => {
      const at = t + i * .1, last = i === run.length - 1; if (!last) return pulse(c, b, note(k), at, .13 + .02 * i, .16);
      tone(c, b, note(k), at, { vol: .2, len: 1.2, hold: .4, rise: .04 }); tone(c, b, note(k - 6), at + .03, { vol: .11, len: 1.2, hold: .35, rise: .08 }); tone(c, b, note(k - 3), at + .06, { vol: .05, len: 1.1, hold: .3, rise: .1 }); floor(c, b, A, at, .13, 1.5);
    }),
    // You took the advantage: the tritone closes into D major, as high up as the advantage goes.
    resolve: (c, b, t, { k, full = true }) => {
      const at = t + .13, v = full ? 1 : .7; for (const x of TRITONE) tone(c, b, note(x), t, { vol: .15 * v, len: .14, rise: .012 }); floor(c, b, A, t, .1 * v, .15);
      floor(c, b, D, at, .17 * v, 1.3); [5, 9, 12].filter((x) => x < k).forEach((x, i) => pulse(c, b, note(x), at + i * .045, .13 * v, full ? 1.2 : .8)); pulse(c, b, note(k), at + .13, .26 * v, full ? 1.3 : .85);
    },
    // The right answer, but you're still not ahead: the same pull, and it lands on B minor instead.
    turn: (c, b, t) => { for (const x of TRITONE) tone(c, b, note(x), t, { vol: .13, len: .14, rise: .012 }); floor(c, b, -10, t + .13, .14, .9); [2, 5, 9].forEach((x, i) => pulse(c, b, note(x), t + .13 + i * .045, .13, .8)); },
    // Your mistake: it cracks, tumbles down to where you stand now, and sags there. how: 0 to 1.
    miss: (c, b, t, { run, how = .5 }) => {
      const f = note(run[0]), end = t + .13 + (run.length - 1) * .075, low = note(run[run.length - 1]), len = .6 + .7 * how, bend = -1.5 - 4 * how;
      tone(c, b, f, t, { vol: .24, len: .16, rise: .008 }); tone(c, b, semi(f, 1), t, { vol: .22, len: .16, rise: .008 }); tone(c, b, semi(f, 6), t, { vol: .08 + .1 * how, len: .16, rise: .008 });
      run.slice(1, -1).forEach((k, i) => tone(c, b, note(k), t + .13 + (i + .5) * .075, { vol: .2, len: .1, rise: .01 }));
      tone(c, b, low, end, { vol: .25, len, bend }); tone(c, b, semi(low, 1), end, { vol: .21, len, bend: bend * .8 }); tone(c, b, semi(low, 6), end, { vol: .09 + .1 * how, len, bend }); tone(c, b, semi(low, 13), end, { vol: .06, len: len * .7, bend });
    },
    // You won the opening: the whole cadence, A7 to D, with a chime running up to the home note and past it.
    win: (c, b, t) => {
      for (const x of [...TRITONE, 16]) tone(c, b, note(x), t, { vol: .13, len: .2, rise: .012, hold: .04 }); floor(c, b, A, t, .14, .25);
      const at = t + .22; floor(c, b, D, at, .18, 2); [5, 9, 12, 17].forEach((k) => tone(c, b, note(k), at, { vol: .11, len: 2, rise: .04 }));
      [9, 12, 17, 21, 29].forEach((k, n) => { const f = note(k); tone(c, b, f, at + n * .09, { vol: .19 - .02 * n, len: .9, rise: .008 }); tone(c, b, f * 2.99, at + n * .09, { vol: .025, len: .3, rise: .004 }); });
    },
    // Through the opening. Ahead: the home chord, quietly. Level: an open chord that settles nothing.
    rest: (c, b, t, { home }) => { floor(c, b, home ? D : A, t, .14, 1.1); (home ? [5, 9, 12] : [0, 5, 7]).forEach((k, n) => pulse(c, b, note(k), t + n * .07, .14, .95)); },
  };

  // name: one of the above. The sound before it fades out quickly, so they never pile up.
  OB.sound = (name, how = {}) => {
    if (muted || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + .005; if (last) { if (t - last.t < .07 && /note|ask/.test(name)) return; last.b.gain.setTargetAtTime(0, t, name === 'win' ? .12 : .05); }
    const b = ctx.createGain(); b.connect(out); last = { b, t }; play[name](ctx, b, t, how); setTimeout(() => b.disconnect(), 4000);
  };
  OB.sound.muted = () => muted;
  OB.sound.mute = (m) => { muted = m; try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (e) { /* storage is blocked */ } if (m && last) last.b.gain.value = 0; if (!m) { wake(); if (ctx) ctx.resume().then(() => OB.sound('note', { k: 5, home: true })).catch(() => {}); } };
  // For tests: the same sound as samples.
  OB.sound.render = async (name, how = {}, secs = 3) => { const c = new OfflineAudioContext(1, 44100 * secs, 44100), b = c.createGain(); b.connect(chain(c)); play[name](c, b, 0, how); return (await c.startRendering()).getChannelData(0); };

  const btn = document.getElementById('sound'); if (!btn) return;
  const show = () => { btn.setAttribute('aria-pressed', String(!muted)); btn.title = muted ? 'Sound is off' : 'Sound is on'; };
  if (!AC) btn.hidden = true; btn.onclick = () => { OB.sound.mute(!muted); show(); }; show();
})(window.OB = window.OB || {});
