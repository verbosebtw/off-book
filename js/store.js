// Everything you do is kept in this browser's localStorage. js/sync.js shares it between devices where it can.
(function (OB) {
  const K = 'off-book:v1';
  let state = { runs: [], books: [], gone: {} }; // gone: deleted books and when, so another device doesn't bring them back
  OB.onSave = () => {}; OB.state = () => state;
  OB.storageOk = true;
  const load = () => { try { const s = JSON.parse(localStorage.getItem(K)); if (s && Array.isArray(s.runs)) state = { runs: s.runs, books: s.books || [], gone: s.gone || {} }; } catch (e) { OB.storageOk = false; } };
  const save = () => { try { localStorage.setItem(K, JSON.stringify(state)); OB.storageOk = true; } catch (e) { OB.storageOk = false; } };
  const keep = () => { save(); OB.onSave(); };
  const validRun = (r) => r && Number.isFinite(r.t) && typeof r.o === 'string' && typeof r.p === 'string' && Array.isArray(r.m);
  const trees = new Map(), cards = new Map();
  load();
  // Keep two open tabs from overwriting each other.
  window.addEventListener('storage', (e) => { if (e.key === K) { load(); forget(); } });

  OB.books = () => [...OB.BUILTIN, ...state.books];
  // "Any opening": every book for one color as a single tree. Built on demand; it has no opening moves of its own.
  const ANY = { 'any-w': 'w', 'any-b': 'b' }, merged = new Map();
  const mergeBooks = (id) => {
    if (merged.has(id)) return merged.get(id);
    const side = ANY[id], rows = [];
    for (const b of OB.books()) if (b.side === side) for (const l of OB.buildTree(b.pgn, side).leaves) rows.push('1. ' + OB.path(l).map((n) => n.san + (n.mark || '') + (n.note ? ` {${n.note}}` : '')).join(' '));
    merged.set(id, { id, side, any: true, multi: true, name: `Any opening as ${side === 'w' ? 'White' : 'Black'}`, pgn: rows.join('\n') }); return merged.get(id);
  };
  OB.book = (id) => (ANY[id] ? mergeBooks(id) : OB.books().find((b) => b.id === id));
  const forget = () => { trees.clear(); cards.clear(); merged.clear(); };
  OB.tree = (id) => { if (!trees.has(id)) { const b = OB.book(id), t = OB.buildTree(b.pgn, b.side); trees.set(id, b.any ? t : OB.skipIntro(t, b.start)); } return trees.get(id); };
  OB.runs = (id) => state.runs.filter((r) => r.o === id);
  // A position is one card wherever you meet it, so general play and single openings teach each other.
  const sharedRuns = (id) => { const { side } = OB.book(id), ids = new Set(ANY[id] ? [id, ...OB.books().filter((b) => b.side === side).map((b) => b.id)] : [id, 'any-' + side]); return state.runs.filter((r) => ids.has(r.o)); };
  OB.cardsFor = (id) => { if (!cards.has(id)) cards.set(id, OB.cards(OB.tree(id), sharedRuns(id))); return cards.get(id); };
  OB.putRun = (run) => { const i = state.runs.findIndex((r) => r.t === run.t && r.o === run.o); if (i < 0) state.runs.push(run); else state.runs[i] = run; cards.clear(); keep(); };
  OB.putBook = (b) => { b.u = Date.now(); const i = state.books.findIndex((x) => x.id === b.id); if (i < 0) state.books.push(b); else state.books[i] = b; forget(); keep(); };
  OB.deleteBook = (id) => { state.books = state.books.filter((b) => b.id !== id); state.runs = state.runs.filter((r) => r.o !== id); state.gone[id] = Date.now(); forget(); keep(); };
  OB.exportData = () => JSON.stringify({ app: 'off-book', version: 1, runs: state.runs, books: state.books });
  const validBook = (b) => { if (!b || typeof b.id !== 'string' || typeof b.name !== 'string' || typeof b.pgn !== 'string' || !/^[wb]$/.test(b.side) || !/^my-[\w-]+$/.test(b.id)) return false; try { OB.buildTree(b.pgn, b.side); return true; } catch (e) { return false; } };
  const cleanRun = (r) => ({ t: r.t, o: r.o, p: r.p, m: r.m.filter(Number.isFinite), d: r.d ? 1 : 0, ...(r.s > 0 ? { s: +r.s } : {}), ...(Array.isArray(r.g) ? { g: r.g.filter(Number.isFinite) } : {}), ...(/^(won|through|lost)$/.test(r.r) ? { r: r.r } : {}) });
  // Takes in what your other devices did. A run only ever grows, so of two copies the longer one is newer; of two books, the one saved last.
  OB.merge = (runs, books, gone) => {
    let changed = false, shelf = false; const size = (r) => JSON.stringify(cleanRun(r)).length, at = new Map(state.runs.map((r, i) => [r.t + r.o, i]));
    for (const id in gone) if (/^my-[\w-]+$/.test(id) && gone[id] > (state.gone[id] || 0)) { state.gone[id] = gone[id]; changed = shelf = true; }
    for (const b of books) {
      if (!validBook(b)) continue; const i = state.books.findIndex((x) => x.id === b.id), v = { id: b.id, name: b.name, side: b.side, pgn: b.pgn, u: +b.u || 0 };
      if (i < 0) state.books.push(v); else if (v.u > (state.books[i].u || 0)) state.books[i] = v; else continue; changed = shelf = true;
    }
    state.books = state.books.filter((b) => (b.u || 0) > (state.gone[b.id] || -1));
    for (const b of state.books) delete state.gone[b.id];
    for (const r of runs) { if (!validRun(r)) continue; const k = r.t + r.o, i = at.get(k); if (i === undefined) { at.set(k, state.runs.length); state.runs.push(cleanRun(r)); } else if (size(r) > size(state.runs[i])) state.runs[i] = cleanRun(r); else continue; changed = true; }
    const n = state.runs.length; state.runs = state.runs.filter((r) => !(r.o in state.gone)); if (state.runs.length !== n) changed = true;
    if (!changed) return false; state.runs.sort((a, b) => a.t - b.t); if (shelf) forget(); else cards.clear(); save(); return true;
  };
  // Merges a backup in; nothing already here is lost.
  OB.importData = (text) => {
    let d; try { d = JSON.parse(text); } catch (e) { throw new Error("That file isn't an Off Book backup."); }
    if (!d || d.app !== 'off-book' || !Array.isArray(d.runs)) throw new Error("That file isn't an Off Book backup.");
    const have = new Set(state.runs.map((r) => r.t + r.o)); let added = 0;
    for (const b of Array.isArray(d.books) ? d.books : []) {
      if (!validBook(b) || OB.book(b.id)) continue;
      state.books.push({ id: b.id, name: b.name, side: b.side, pgn: b.pgn, u: Date.now() }); delete state.gone[b.id];
    }
    for (const r of d.runs) if (validRun(r) && !have.has(r.t + r.o)) { state.runs.push(cleanRun(r)); added++; }
    state.runs.sort((a, b) => a.t - b.t); forget(); keep(); return added;
  };
})(window.OB = window.OB || {});
