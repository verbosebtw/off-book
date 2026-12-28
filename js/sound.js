// Sound, made on the spot from sine waves. Everything is in D major so it hangs together:
// right moves climb the scale, a mistake clashes with the note you were on, and punishing one of theirs resolves it into the home chord.
(function (OB) {
  const KEY = 'off-book:muted', AC = window.AudioContext || window.webkitAudioContext;
  const SCALE = [0, 2, 4, 5, 7, 9, 11], ROOT = 146.83, TOP = 14; // from the D below middle C, two octaves up at most
  const semi = (f, n) => f * 2 ** (n / 12);
  const note = OB.scaleNote = (i) => { const k = Math.max(0, Math.min(TOP, i)); return semi(ROOT, SCALE[k % 7] + 12 * Math.floor(k / 7)); };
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
  // The home chord, spread upward from around a note.
  const chord = (i, size) => { const tones = [0, 2, 4, 7, 9, 11, 14]; let k = tones.findIndex((x) => x >= Math.min(i, 9)); return tones.slice(Math.max(0, Math.min(k, tones.length - size)), Math.max(size, Math.min(k + size, tones.length))); };

  const play = {
    // A right move, i steps up the scale.
    step: (c, b, t, i, { soft } = {}) => pulse(c, b, note(i), t, soft ? .3 : .5, soft ? .32 : .5),
    // Your mistake: the note you were on, rubbed by its neighbor and a tritone, sagging. how: 0 to 1.
    miss: (c, b, t, i, { how = .5 } = {}) => {
      const f = note(Math.min(i, 9)), len = .7 + .7 * how, bend = -2 - 5 * how;
      tone(c, b, f, t, { vol: .26, len, bend }); tone(c, b, semi(f, 1), t, { vol: .24, len, bend: bend * .8 }); tone(c, b, semi(f, 6), t + .04, { vol: .1 + .12 * how, len, bend });
      tone(c, b, semi(f, -11), t, { vol: .16 + .16 * how, len: len * 1.1, bend: bend * .6 });
    },
    // Their mistake: a quieter clash that hangs in the air, waiting for you to resolve it.
    slip: (c, b, t, i, { how = .5 } = {}) => {
      const f = note(Math.min(i, 9)); tone(c, b, f, t, { vol: .1, len: 1, hold: .25, rise: .06 }); tone(c, b, semi(f, 1), t + .05, { vol: .08 + .035 * how, len: 1, hold: .25, rise: .08 }); tone(c, b, semi(f, 6), t + .12, { vol: .055 + .04 * how, len: 1, hold: .2, rise: .1 });
    },
    // You punished it: the clash opens into the home chord. full: with the best move.
    resolve: (c, b, t, i, { full = true } = {}) => chord(i, full ? 4 : 3).forEach((k, n) => pulse(c, b, note(k), t + n * .055, full ? .2 : .15, full ? 1.1 : .7)),
    // You won the opening: a chime running up the chord, then the chord itself.
    win: (c, b, t) => {
      [7, 9, 11, 14].forEach((k, n) => { const f = note(k); tone(c, b, f, t + n * .1, { vol: .22, len: .9, rise: .008 }); tone(c, b, f * 2.99, t + n * .1, { vol: .035, len: .35, rise: .004 }); });
      [0, 4, 7, 9, 11].forEach((k) => tone(c, b, note(k), t + .44, { vol: .13, len: 1.9, rise: .05 })); tone(c, b, note(14) * 1.5, t + .5, { vol: .05, len: 1.3, rise: .01 });
    },
    // Through the opening with no winner: the chord, quietly.
    rest: (c, b, t) => [0, 4, 9].forEach((k, n) => pulse(c, b, note(k), t + n * .07, .15, .9)),
  };

  // name: one of the above. The sound before it fades out quickly, so they never pile up.
  OB.sound = (name, i = 0, opt) => {
    if (muted || !ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + .005; if (last) { if (t - last.t < .07) return; last.b.gain.setTargetAtTime(0, t, name === 'win' ? .12 : .05); }
    const b = ctx.createGain(); b.connect(out); last = { b, t }; play[name](ctx, b, t, i, opt); setTimeout(() => b.disconnect(), 4000);
  };
  OB.sound.muted = () => muted;
  OB.sound.mute = (m) => { muted = m; try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (e) { /* storage is blocked */ } if (m && last) last.b.gain.value = 0; if (!m) { wake(); if (ctx) ctx.resume().then(() => OB.sound('step', 4)).catch(() => {}); } };
  // For tests: the same sound as samples.
  OB.sound.render = async (name, i, opt, secs = 3) => { const c = new OfflineAudioContext(1, 44100 * secs, 44100), b = c.createGain(); b.connect(chain(c)); play[name](c, b, 0, i, opt); return (await c.startRendering()).getChannelData(0); };

  const btn = document.getElementById('sound'); if (!btn) return;
  const show = () => { btn.setAttribute('aria-pressed', String(!muted)); btn.title = muted ? 'Sound is off' : 'Sound is on'; };
  if (!AC) btn.hidden = true; btn.onclick = () => { OB.sound.mute(!muted); show(); }; show();
})(window.OB = window.OB || {});
