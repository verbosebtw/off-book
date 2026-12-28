// Opened as a page on claude.ai, your progress is also kept in a private store of your own Claude account, so every device
// you open it on shares it. Anywhere else this file does nothing: progress stays in this browser.
// The browser's copy always comes first; the two are merged, never replaced. One document per day of games, one per added book.
(function (OB) {
  const host = window.claude, use = (name) => Promise.resolve(host && host.use ? host.use(name) : null).catch(() => null);
  OB.hosted = !!(host && host.use);
  OB.syncState = ''; // '' not here, 'on' shared, 'off' can't be reached right now
  OB.onSync = () => {}; // app.js redraws with it. changed: other devices had something new
  // Saves a file where the page can't start a download itself. -> false if it can't here either.
  OB.saveFile = async (filename, data) => { const d = await use('downloads'); if (!d) return false; try { await d.save({ filename, data }); } catch (e) { /* declined */ } return true; };
  if (!OB.hosted) return;

  const day = (r) => 'runs-' + new Date(r.t).toISOString().slice(0, 10), set = (s, changed) => { const was = OB.syncState; OB.syncState = s; if (changed || was !== s) OB.onSync(!!changed); };
  // What this device has, as the documents it should be kept in.
  function docs() {
    const { runs, books, gone } = OB.state(), out = new Map();
    for (const r of runs) { const k = day(r); if (!out.has(k)) out.set(k, { runs: [] }); out.get(k).runs.push(r); }
    for (const b of books) out.set('book-' + b.id, { book: b });
    for (const id in gone) out.set('book-' + id, { gone: gone[id] });
    return out;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // The same fields in the same order, so that a document read back compares equal to what was sent.
  const tidy = (x) => (Array.isArray(x) ? x.map(tidy) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, tidy(x[k])])) : x);
  const sorted = (d) => tidy(d.runs ? { runs: [...d.runs].sort((a, b) => a.t - b.t || (a.o < b.o ? -1 : 1)) } : d);

  (async () => {
    const [db, user] = await Promise.all([use('db'), use('user')]), id = db && user && await user.id().catch(() => null);
    if (!id) return;
    const mine = db.collection('data/users/' + id), there = new Map(); let heard = false, timer = 0, busy = false, again = false, dead = false;
    const slow = setTimeout(() => { if (!heard) set('off'); }, 10000);
    async function push() {
      timer = 0; if (!heard || dead) return; if (busy) { again = true; return; } busy = true;
      try {
        for (const [k, d] of docs()) { const v = sorted(d); if (same(v, there.get(k))) continue; await mine.doc(k).set(v); there.set(k, v); }
        set('on');
      } catch (e) { set('off'); if (e && e.code === 'unavailable') soon(15000); }
      busy = false; if (again) { again = false; soon(); }
    }
    const soon = (ms = 2500) => { if (!timer) timer = setTimeout(push, ms); };
    OB.onSave = () => soon();
    document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { clearTimeout(timer); push(); } });
    mine.onSnapshot((snap) => {
      const list = snap.docs.map((d) => [d.id, d.data()]).filter((x) => x[1]);
      const changed = OB.merge(list.flatMap(([, d]) => (Array.isArray(d.runs) ? d.runs : [])), list.map(([, d]) => d.book).filter(Boolean), Object.fromEntries(list.filter(([k, d]) => d.gone && k.startsWith('book-')).map(([k, d]) => [k.slice(5), d.gone])));
      if (!snap.metadata.fromCache) { there.clear(); for (const [k, d] of list) there.set(k, sorted(d)); heard = true; clearTimeout(slow); set('on', changed); soon(200); } else if (changed) OB.onSync(true);
    }, () => { dead = true; clearTimeout(slow); set('off'); });
  })();
})(window.OB = window.OB || {});
