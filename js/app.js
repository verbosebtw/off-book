// Screens and the practice loop.
(function (OB) {
  const main = document.getElementById('main'), $ = (s, r = main) => r.querySelector(s), { esc, pct } = OB;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  // The page's color during a round (css: data-mood). amount 0 to 1: how far toward the brighter blue, or toward green or red.
  function paint(mood = '', amount = 0, lean = '') { const d = document.documentElement; d.dataset.mood = mood; d.dataset.lean = lean; d.style.setProperty('--much', Math.round(amount * 100) + '%'); if (!MIX) mixed(mood, amount, lean); }
  // Browsers without color-mix() (iOS before 16.2): the same colors as css/app.css, worked out here.
  const MIX = !!(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in oklab, red, blue)'));
  function mixed(mood, amount, lean) {
    const st = document.documentElement.style, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
    if (!mood) { for (const k of ['--page', '--panel', '--line']) st.removeProperty(k); return; }
    const dark = matchMedia('(prefers-color-scheme: dark)').matches, tone = mood === 'book' ? (dark ? mix('#182860', '#2a4fbe', amount) : mix('#bccbee', '#e6eeff', amount)) : mood === 'off' ? mix('#121317', lean === 'down' ? '#741d17' : '#0b5d33', amount) : mood === 'miss' ? mix('#84261c', '#bf1f15', amount) : '#0f7440';
    st.setProperty('--page', tone); st.setProperty('--panel', mood === 'book' ? (dark ? mix(tone, '#0a1130', .38) : mix(tone, '#ffffff', .7)) : mood === 'off' ? mix(tone, '#ffffff', .08) : mix(tone, '#000000', .32));
    st.setProperty('--line', mood === 'book' && !dark ? mix(tone, '#2b4fcb', .18) : mix(tone, '#ffffff', mood === 'book' ? .2 : .22));
  }
  // How far a score is from level, -1 to 1. Within a quarter pawn is level.
  const lean = (cp) => (cp === null ? 0 : Math.sign(cp) * Math.tanh(Math.max(0, Math.abs(cp) - 25) / 170));
  const paintScore = (cp) => paint('off', Math.abs(lean(cp)), lean(cp) < 0 ? 'down' : 'up');
  const SEVERE = { slip: .15, bad: .55, awful: 1 }, severe = (q) => (q ? SEVERE[q.key] ?? .55 : .55); // a blunder burns brighter than an inaccuracy
  // A mistake turns the page at once instead of fading, and jolts the board. At most twice a second when stepping
  // through moves (flashing can be harmful), and not at all with reduced motion.
  let lastJolt = 0;
  function jolt(strength, el, always) {
    const now = performance.now(); if ((!always && now - lastJolt < 500) || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return; lastJolt = now;
    const root = document.documentElement; root.classList.add('snap'); setTimeout(() => root.classList.remove('snap'), 150);
    el.el.style.setProperty('--jolt', 4 + 8 * strength + 'px'); el.el.classList.remove('jolt'); void el.el.offsetWidth; el.el.classList.add('jolt');
  }
  // Where a move comes from: the library's author, the engine, or both.
  const hasLibrary = (b) => !!b.library || (!!b.any && OB.BUILTIN.some((x) => x.library && x.side === b.side));
  // Marks. One vocabulary for the board, the move list and the panel: how good a move was, whose it is, how usual it is.
  const mark = (q) => `<i class="mk ${q.key}" role="img" aria-label="${esc(q.label)}" title="${esc(q.label)}" data-i="${q.icon}"></i>`;
  const LIB = '<i class="mk lib" role="img" aria-label="in the library" title="In the library"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.2C6.6 3.2 4.6 2.9 2.5 3v9c2.1-.1 4.1.2 5.5 1.2 1.4-1 3.4-1.3 5.5-1.2V3c-2.1-.1-4.1.2-5.5 1.2zM8 4.4v8.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></i>';
  const isTop = (epd, san) => { const q = OB.grade(epd, san); return !!q && q.key === 'best'; };
  const inLibrary = (b, epd, san) => hasLibrary(b) && OB.libraryMoves(epd).includes(san);
  const named = (b, epd, san, extra) => { const q = OB.grade(epd, san); return `<span class="mv"><b>${esc(san)}</b>${q && (extra || good(q)) ? mark(q) : ''}${inLibrary(b, epd, san) ? LIB : ''}</span>`; };
  const good = (q) => !!q && (q.key === 'best' || q.key === 'fine');
  // How usual a move is among real players: 3 the most common, 2 a common one, 1 uncommon; null with too few games to say.
  const USUAL = { 3: 'the most common move here', 2: 'a common move here', 1: 'an uncommon move here' };
  function usual(epd, san) {
    const g = OB.games(epd); if (!g) return null;
    const list = [...g].sort((a, b) => b[1] - a[1]), all = list.reduce((a, x) => a + x[1], 0); if (all < 100) return null;
    const mine = g.get(san) || 0, share = mine / all, rows = list.filter((x) => x[0] !== san).map(([m, c]) => ({ san: m, share: c / all }));
    rows.splice(list.filter((x) => x[0] !== san && x[1] > mine).length, 0, { san, share, hit: true });
    const at = rows.findIndex((x) => x.hit), shown = at < 4 ? rows.slice(0, 4) : [...rows.slice(0, 3), rows[at]];
    return { level: at === 0 ? 3 : share >= .1 ? 2 : 1, share, rows: shown, gap: at > 3 };
  }
  const share = (x) => (x < .01 ? '<1%' : pct(x));
  // The most played moves in a position, with the one that was played picked out.
  const usualChart = (u) => `<ol class="usual">${u.rows.map((x, i) => `<li class="${x.hit ? 'hit' : ''}${x.hit && u.gap ? ' gap' : ''}"><b>${esc(x.san)}</b><span class="track"><i style="width:${Math.max(1, 100 * x.share / u.rows[0].share)}%"></i></span><span class="n">${share(x.share)}</span></li>`).join('')}</ol>`;
  const gauge = (level) => `<svg class="gauge" viewBox="0 0 12 12" role="img" aria-label="${USUAL[level]}"><title>${USUAL[level][0].toUpperCase() + USUAL[level].slice(1)}</title>${[0, 1, 2].map((i) => `<rect x="${.5 + i * 4}" y="${8 - i * 3.5}" width="3" height="${4 + i * 3.5}" rx=".6" opacity="${i < level ? 1 : .3}"/>`).join('')}</svg>`;
  // "Book moves only": the opponent never leaves the book, and a good move of yours outside it is taken back.
  const BOOK_ONLY = 'off-book:book-only'; let bookOnly = false;
  try { bookOnly = localStorage.getItem(BOOK_ONLY) === '1'; } catch (e) { /* storage is blocked */ }
  const bookSwitch = (short) => `<label class="switch"${short ? ' title="Your opponent stays in the book, and good moves outside it are taken back."' : ''}><input type="checkbox" data-bookonly${bookOnly ? ' checked' : ''}><i aria-hidden="true"></i><span><b>Book moves only</b>${short ? '' : ' <span class="muted small">Your opponent stays in the book, and good moves outside it are taken back.</span>'}</span></label>`;
  main.addEventListener('change', (e) => { if (!e.target.matches('[data-bookonly]')) return; bookOnly = e.target.checked; try { localStorage.setItem(BOOK_ONLY, bookOnly ? '1' : '0'); } catch (err) { /* storage is blocked */ } });
  let leave = () => {}; // tears down the current screen

  // ---------- Openings ----------
  const results = () => { const l = [...OB.runs('any-w'), ...OB.runs('any-b')].filter(OB.finished).sort((a, b) => a.t - b.t).slice(-20), n = (k) => l.filter((r) => r.r === k).length; return l.length ? `Last ${plural(l.length, 'game')}: ${n('won')} won, ${n('through')} through the opening, ${l.length - n('won') - n('through')} ended by a mistake.` : ''; };
  function home() {
    const now = Date.now(), rows = OB.books().map((b) => {
      const tree = OB.tree(b.id), cards = OB.cardsFor(b.id), runs = OB.runs(b.id).filter(OB.finished).slice(-10);
      return { b, tree, cards, runs, due: OB.dueCount(cards, now), clean: runs.filter(OB.clean).length, won: runs.filter((r) => r.r === 'won').length };
    });
    const due = rows.reduce((s, r) => s + r.due, 0), started = rows.filter((r) => r.cards.size), dueIn = rows.filter((r) => r.due).length;
    const row = ({ b, tree, cards, runs, due, clean, won }) => `<li class="op">
      ${OB.miniTree(tree, cards)}
      <div><h2>${esc(b.name)}</h2><p class="muted small">${b.about ? esc(b.about) + ' ' : ''}${plural(tree.leaves.length, 'line')}.${b.pgn && !b.about ? ` <a href="#/edit/${b.id}">Edit</a>` : ''}</p></div>
      <div class="stat">${runs.length ? `<div class="num">${clean} of ${runs.length}</div><div class="muted small">recent games clean${won ? `, ${won} won` : ''}${due ? `, ${due} due` : ''}</div>` : `<div class="muted small">${cards.size ? (due ? `${due} due` : 'No finished games yet') : 'Not started'}</div>`}</div>
      <div class="btns"><a class="btn" href="#/play/${b.id}" aria-label="Practice ${esc(b.name)}">Practice</a><a class="btn quiet" href="#/progress/${b.id}" aria-label="Progress for ${esc(b.name)}">Progress</a></div></li>`;
    main.innerHTML = `<section class="lead"><div><h1>${!started.length ? 'Practice the opening against real players\' moves' : due ? `${plural(due, 'position')} due in ${plural(dueIn, 'opening')}` : 'Nothing is due right now'}</h1>
      <p class="muted">${!started.length ? 'Slip, and it stops, shows you why, and starts again. When they slip and you punish it, you\'ve won the opening. What you miss comes back sooner.' : due ? 'These are the positions you missed, or haven\'t seen for a while.' : 'Everything you\'ve practiced is on schedule. Start something new, or play a line anyway.'}</p></div>
      ${due ? '<a class="btn go" href="#/play/due">Practice what\'s due</a>' : ''}</section>
      <section class="any"><div><h2>Play any opening</h2><p class="muted small">Real players' moves from move one, whatever opening comes up. ${results()}</p></div>
        <div class="btns"><a class="btn go" href="#/play/any">Mix of both</a><a class="btn" href="#/play/any-w">As White</a><a class="btn" href="#/play/any-b">As Black</a></div></section>
      ${bookSwitch()}
      ${[['w', 'You play White'], ['b', 'You play Black']].map(([s, t]) => `<h2 class="side-h">${t}</h2><ul style="list-style:none;margin:0;padding:0">${rows.filter((r) => r.b.side === s).map(row).join('')}</ul>`).join('')}
      <div class="foot"><a class="btn" href="#/add">Add an opening</a><button class="btn quiet" id="exp">Back up progress</button><button class="btn quiet" id="imp">Restore a backup</button><input type="file" id="file" accept=".json,application/json" hidden aria-label="Backup file"><span id="msg" role="status" class="small"></span></div>${OB.syncState ? `<p class="muted small" style="margin-top:10px">${OB.syncState === 'on' ? 'Your progress is shared between your devices through your Claude account.' : 'Your other devices can\'t be reached right now. Progress is saved on this one and shared later.'}</p>` : ''}`;
    $('#exp').onclick = async () => { const file = `off-book-${new Date().toISOString().slice(0, 10)}.json`; if (OB.hosted) { if (!await OB.saveFile(file, OB.exportData())) $('#msg').textContent = 'This view can\'t save files. Open it on claude.ai to back up.'; return; } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([OB.exportData()], { type: 'application/json' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $('#imp').onclick = () => $('#file').click();
    $('#file').onchange = async (e) => { try { const n = OB.importData(await e.target.files[0].text()); home(); $('#msg').textContent = `Restored ${plural(n, 'run')}.`; } catch (err) { $('#msg').textContent = err.message; } };
  }

  // ---------- Practice ----------
  // "due" mixes openings; an id sticks to one; a node limits it to one branch.
  function play(id, nodeIndex) {
    const mixed = id === 'due', any = /^any/.test(id), timers = new Set(); let alive = true, last = {}, first = true;
    let book, tree, board, target, node, run, scored, rest, lastMove, praised, okays, turn = 0, first0, edge, slip, free, staying, right = 0, asked, voice = null, hope = null; // voice: where the melody is (js/tune.js). hope: your score if you now play the best move; what comess have got
    leave = () => { closeStudy(); paint(); alive = false; turn++; timers.forEach(clearTimeout); }; OB.engine.warm();
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) f(); }, ms); timers.add(t); };
    const under = nodeIndex !== undefined && !mixed ? OB.tree(id).nodes[nodeIndex] : undefined;

    function choose() {
      const now = Date.now(); let oid = id === 'any' ? (Math.random() < .5 ? 'any-w' : 'any-b') : id;
      if (mixed) {
        const pool = OB.books().map((b) => [b.id, OB.dueCount(OB.cardsFor(b.id), now)]).filter((x) => x[1]);
        if (!pool.length) return null;
        let r = Math.random() * pool.reduce((s, x) => s + x[1], 0); oid = (pool.find((x) => (r -= x[1]) < 0) || pool[0])[0];
      }
      const t = OB.tree(oid), leaf = OB.pickLine(t, OB.cardsFor(oid), now, { under, last: last[oid], rest, dueOnly: mixed }); rest = undefined;
      return leaf && { oid, leaf };
    }

    // replay: the same line again because you asked for it, not recorded.
    function start(pick, { replay } = {}) {
      if (!pick) { main.innerHTML = '<section class="lead"><div><h1>All caught up</h1><p class="muted">Nothing is due right now. Misses come back within minutes, solid lines after days.</p></div><a class="btn go" href="#/">Back to openings</a></section>'; return; }
      timers.forEach(clearTimeout); timers.clear(); demo++; turn++; okays = [];
      const newBook = !book || book.id !== pick.oid;
      book = OB.book(pick.oid); tree = OB.tree(pick.oid); target = pick.leaf; last[pick.oid] = target; node = tree.root; scored = !replay;
      run = first0 = { t: Date.now(), o: book.id, p: '', m: [], d: 0 }; edge = slip = null; free = false; staying = !!replay; right = 0; voice = hope = null; asked = null; ended = '';
      if (newBook || first) {
        main.innerHTML = `<div class="play"><div id="b"></div><div><h1>${esc(book.name)}</h1><div class="state"><span class="muted" id="var"></span><span id="where"></span></div><div id="say" class="say" role="status" aria-live="polite"></div><div class="moves" id="mv" aria-label="Moves so far"></div>
          <div class="under"><form class="type" id="ty"><input type="text" id="san" aria-label="Type a move" placeholder="Or type a move, e.g. Nf3" autocomplete="off" autocapitalize="off" spellcheck="false"></form>${bookSwitch(true)}</div>
          <details class="key"><summary>What the marks mean</summary><ul><li>${mark({ key: 'best', icon: '★', label: '' })}the engine's best move</li><li>${mark({ key: 'fine', icon: '✓', label: '' })}a good move</li>${hasLibrary(book) ? `<li>${LIB}a move from the library</li>` : ''}<li>${gauge(3)}their most common move</li><li>${gauge(2)}a common one</li><li>${gauge(1)}an uncommon one</li></ul></details></div></div>`;
        board = new OB.Board($('#b'), { side: book.side, onMove: played });
        $('#ty').onsubmit = typed; first = false;
      }
      board.badge(null); board.set(tree.root.fen); seeBoard(); lastMove = ''; praised = null;
      // Play the opening's own moves: one by one on the first line, at once after that.
      const intro = OB.path(target).filter((n) => n.auto); if (!intro.length) return next();
      if (!newBook) { say('', replay ? 'Same line again' : 'New line', ''); go(intro[intro.length - 1]); return next(); }
      board.live = false; say('', 'Setting up the opening', '');
      intro.forEach((n, i) => later(() => { go(n); draw(); if (i === intro.length - 1) later(next, 200); }, 200 + i * 170));
    }

    const kids = () => node.kids.filter((k) => k.live);
    // On a phone the buttons are below the board: bring it back when something is about to happen on it.
    const seeBoard = () => { if (board.el.getBoundingClientRect().top < 0) board.el.scrollIntoView({ block: 'start' }); };
    function say(cls, title, body, btns, quiet) { // quiet: the screen shows it already, so the title is only read out
      const s = $('#say'); s.className = 'say ' + cls;
      s.innerHTML = `<h2${quiet ? ' class="sr"' : ''}>${title}</h2>${quiet ? body : `<p class="muted">${body || ''}</p>`}${btns ? `<div class="btns">${btns.map(([t, , go], i) => `<button class="btn${go ? ' go' : ''}" data-b="${i}">${t}</button>`).join('')}</div>` : ''}`;
      const w = $('[data-why]', s); if (w) w.onclick = whyGood;
      if (btns) btns.forEach(([, f], i) => { $(`[data-b="${i}"]`, s).onclick = f; });
    }
    // The page's color says how it's going: blue in book, a little brighter with every right move; dark once you're out of it,
    // greener the better you stand and redder the worse; red for a mistake, green for a win. Same thing in words under the title.
    function mood(end, how = endHow) {
      if (end) { ended = end; endHow = how; }
      // They left the book after a move of yours that has no score yet: ask for one, and color the page when it's there.
      const mine = node.yours ? node : node.parent;
      if (!end && node.off && edge === null && mine && mine.parent && asked !== mine && OB.engine.ok()) { asked = mine; OB.engine.quick(mine.fen).then((v) => { const s = v === null ? null : -v; if (alive && asked === mine && edge === null && !ended) { edge = s; if (s !== null && !shut) mood(); } }); }
      if (end) paint(end, how); else if (node.off) paintScore(edge); else paint('book', Math.min(1, right / 8));
      $('#where').innerHTML = end ? '' : node.off ? `<span class="chip out">Out of book${edge === null ? '' : `, ${standing(true)}`}</span>` : onShelf() ? `<span class="chip lib">${LIB}In the library</span>` : '<span class="chip in">In book</span>';
    }
    // Are we in the library's data? On your turn: does it have a move for you here. On theirs: did it have your last move.
    function onShelf() {
      if (!hasLibrary(book)) return false; const yourTurn = (node.ply % 2 === 0) === (book.side === 'w');
      return yourTurn || !node.parent ? OB.libraryMoves(node.epd).length > 0 : OB.libraryMoves(node.parent.epd).includes(node.san);
    }
    // The other moves you could have played: the rest of your book's, the library's, and the engine's first choice.
    function besides(epd, san) {
      const top = OB.goodMoves(epd)[0], list = new Set([...(node.off ? [] : kids().map((k) => k.san)), ...(hasLibrary(book) ? OB.libraryMoves(epd) : []), ...(top && !isTop(epd, san) ? [top] : [])]); list.delete(san);
      return list.size ? `You could also play ${[...list].map((m) => named(book, epd, m)).join(' or ')}` : '';
    }
    // Your turn. The board shows their move; this shows how usual it is, how you've done here, and what else your last move could have been.
    function yourTurn(note, btns) {
      const theirs = node.parent && !node.auto && !node.yours, u = theirs && usual(node.parent.epd, node.san), c = OB.cardsFor(book.id).get(node.epd), tries = c && !node.off ? c.recent.slice(-5) : [];
      const why = praised ? `<button type="button" class="link" data-why>Why ${esc(praised.san)}?</button>` : '';
      const spoken = `${theirs ? `They played ${esc(node.san)}${OB.blame(node) ? `, ${OB.blame(node)}` : ''}${u ? `, ${USUAL[u.level]}` : ''}. ` : ''}Your move.`;
      const rows = [note, [lastMove, why].filter(Boolean).join('. ')].filter(Boolean).map((x) => `<p class="aside">${x}</p>`);
      say('turn', spoken, `${praised ? `<p class="sr">Your ${esc(praised.san)} was ${praised.label}.</p>` : ''}<div class="cap"><h3>${u ? 'What people play here' : theirs ? 'Too few games here to compare' : 'Your move'}</h3>${tries.length ? `<span class="tries" role="img" aria-label="Your last tries here: ${tries.map((x) => (x ? 'right' : 'wrong')).join(', ')}" title="Your last tries here">Your tries ${tries.map((x) => `<i class="${x ? 'ok' : 'no'}"></i>`).join('')}</span>` : ''}</div>${u ? usualChart(u) : ''}${rows.join('')}`, btns, true);
    }
    // Book positions, and how many right moves of yours it takes to get to each.
    const known = () => tree.moods || (tree.moods = new Map([[tree.root.epd, 0], ...tree.nodes.filter((n) => n.parent && n.live).map((n) => [n.epd, OB.path(n).filter((x) => x.yours).length])]));
    // The same reactions on the analysis board. Book moves always count as right.
    function feel(n, g, mine, brd, still) {
      const inIt = known().has(n.epd); n.voice = n.parent.voice || null;
      const sing = (event, how) => { const x = OB.tune(n.voice, event, how); n.voice = x.v; OB.sound(...x.play); };
      if (!mine) {
        Promise.all([OB.engine.quick(n.parent.fen), OB.engine.quick(n.fen)]).then(([was, now]) => {
          n.slipped = was !== null && now !== null && OB.win(now) - OB.win(-was) > SLIP; if (still()) sing(n.slipped ? 'slip' : 'ask', { cp: now });
        }); return true;
      }
      if (!inIt && !g) return false;
      const cp = scoreOf(n.parent.fen, n.san);
      if (!inIt && !good(g)) { jolt(severe(g), brd); sing('miss', { cp, how: severe(g) }); return true; }
      if (n.end === 'mate') sing('win'); else sing('answer', { cp, best: inIt ? !g || g.key !== 'fine' : g.key === 'best', gift: !!n.parent.slipped });
      return true;
    }
    // The same colors on the analysis board. score: from your side, or null while it's unknown.
    function studyMood({ n, g, score, hidden }) {
      const mine = n.parent && (n.ply % 2 === 1) === (book.side === 'w');
      if (n.end === 'mate') paint(mine ? 'won' : 'miss', 1);
      else if (known().has(n.epd)) paint('book', Math.min(1, known().get(n.epd) / 8));
      else if (!hidden && mine && g && !good(g)) paint('miss', severe(g));
      else if (hidden) paint('off'); else if (score !== null) paintScore(score);
    }
    const standing = (short) => short && Math.abs(edge) < 5000 ? (Math.abs(edge) < 30 ? 'even' : `${edge > 0 ? '+' : '−'}${(Math.abs(edge) / 100).toFixed(1)} for you`) : OB.evalWords(edge, book.side).replace(book.side === 'w' ? 'White is' : 'Black is', 'you\'re').replace(book.side === 'w' ? 'White has' : 'Black has', 'you have');
    function draw() {
      mood();
      $('#var').textContent = node.name === book.name ? '' : node.name.startsWith(book.name + ': ') ? node.name.slice(book.name.length + 2) : node.name;
      const path = OB.path(node), pairs = Math.ceil(path.length / 2);
      $('#mv').style.setProperty('--rows', Math.max(6, Math.ceil(pairs / 2)));
      $('#mv').innerHTML = Array.from({ length: pairs }, (_, i) => `<div><span class="no">${i + 1}.</span>${path.slice(2 * i, 2 * i + 2).map(listed).join('')}</div>`).join('');
      const u = node.parent && !node.yours && !node.auto && usual(node.parent.epd, node.san); board.heard(u || OB.fault(node) ? node.to : null, u ? gauge(u.level) : '', OB.fault(node));
    }
    // A move in the list: yours with how good it was and whose, theirs with how usual it was.
    function listed(n) {
      if ((n.ply % 2 === 1) !== (book.side === 'w')) { const u = !n.auto && usual(n.parent.epd, n.san), f = OB.fault(n); return `<u><span>${esc(n.san)}</span>${u ? gauge(u.level) : ''}${f ? mark(f) : ''}</u>`; }
      const q = n.q || OB.praise(n) || OB.grade(n.parent.epd, n.san); return `<u><b>${esc(n.san)}</b>${n.auto || !q ? '' : mark(q)}${!n.auto && inLibrary(book, n.parent.epd, n.san) ? LIB : ''}</u>`;
    }
    function next() {
      draw(); board.live = false;
      if (node.off) return offBook();
      if (!kids().length) return finish();
      const yours = (node.ply % 2 === 0) === (book.side === 'w');
      if (yours) {
        board.live = true; if (!OB.goodMoves(node.epd).length) OB.engine.ponder(node.fen); listen();
        const aim = wanted();
        // Any of your book's moves will do, and which one isn't given away. Except when you asked for a place that only one of
        // them leads to: a branch you chose, or something due further on. Then it's named, and not scored.
        const fork = !any && kids().length > 1 && aim && aim !== kids()[0], cards = OB.cardsFor(book.id), isDue = (n) => { const c = cards.get(n.epd); return !!c && c.due <= Date.now(); };
        const goal = !fork ? '' : under && under !== node && OB.within(under, node) ? 'your branch' : mixed && !isDue(node) && OB.path(target).some((n) => n.yours && n.ply > aim.ply && isDue(n.parent)) ? 'what\'s due' : '';
        if (goal) hinted(aim);
        yourTurn(goal ? `Play ${named(book, node.epd, aim.san)} to get to ${goal}` : '');
      } else {
        if (!node.parent) say('', 'You have Black.', 'White moves first.');
        const now = turn, stray = strays();
        const theirs = stray || reply(), then = stray ? stray.after : theirs.fen; scan(node.fen, then);
        later(() => { if (now !== turn) return; if (!stray) { go(theirs); return next(); }
          land(stray); next(); }, node.parent ? 420 : 700);
      }
    }
    const wanted = () => kids().find((k) => OB.within(target, k));
    const others = (n) => kids().filter((k) => k !== n).map((k) => esc(k.san)).join(' or ');
    const hinted = (n) => { run.g = run.g || []; if (!run.g.includes(n.ply)) run.g.push(n.ply); };
    // A move picked as often as real players pick it, from [san, games] pairs.
    const sample = (list) => { let k = Math.random() * list.reduce((s, x) => s + x[1], 0); return (list.find((x) => (k -= x[1]) < 0) || list[0])[0]; };
    const verbose = (san) => new window.ChessLib.Chess(node.fen).move(san);
    // Real players leave your book too, as often as the game data says. Not on a replay, on the way to a branch you chose,
    // or while this line is heading for a position you recently missed.
    function strays() {
      const g = OB.games(node.epd); if (!g || bookOnly || staying || !OB.engine.ok() || (under && OB.within(under, node) && under !== node)) return null;
      const tree = OB.tree(book.id); if (!any && tree.leaves.length === 1 && node.ply < 6) return null; // one added line: its first moves are the opening
      const all = [...g.values()].reduce((a, b) => a + b, 0); if (all < 100) return null;
      const cards = OB.cardsFor(book.id), now = Date.now();
      if (OB.within(target, node) && OB.path(target).some((n) => n.yours && n.ply > node.ply && OB.shaky(cards.get(n.parent.epd), now))) return null;
      const off = [...g].filter(([san]) => !kids().some((k) => k.san === san)), n = off.reduce((s, x) => s + x[1], 0);
      return n && Math.random() < n / all ? verbose(sample(off)) : null;
    }
    // Puts their move on the board: back into your book if it leads there.
    function land(m) { const b = inBook(OB.epd(m.after)); if (b) rejoin(b, m); else go(offNode(node, m)); }
    // The opponent follows the scheduled line. If you branched off with another book move, reschedule from here.
    function reply() {
      if (!OB.within(target, node)) target = OB.pickLine(tree, OB.cardsFor(book.id), Date.now(), { under: node });
      let n = target; while (n.parent !== node) n = n.parent; return n;
    }
    function go(n) { node = n; board.set(n.fen, n); }
    function record() { if (scored) OB.putRun(run); if (!OB.storageOk) warn(); }

    function typed(e) {
      e.preventDefault(); const f = $('#san'), v = f.value.trim(); if (!v || !board.live) return;
      const fix = v.replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O').replace(/^o-o-o$/i, 'O-O-O').replace(/^o-o$/i, 'O-O');
      let m = null; for (const t of [fix, fix[0].toUpperCase() + fix.slice(1)]) { try { m = board.chess.move(t); board.chess.undo(); break; } catch (err) { m = null; } }
      if (m) { f.value = ''; f.setCustomValidity(''); played(m); } else { f.setCustomValidity(`${v} isn't a legal move here.`); f.reportValidity(); f.oninput = () => f.setCustomValidity(''); }
    }

    async function played(m) {
      const hit = kids().find((k) => k.san === m.san); let q = OB.grade(node.epd, m.san);
      if (hit) {
        const gift = track(m); right++; chime(gift, !q || q.key !== 'fine');
        const praise = OB.praise(hit) || (good(q) ? q : null);
        cheer(m, praise, besides(node.epd, m.san));
        go(hit); board.badge(m.to, praise || { key: 'book', icon: '≡' });
        run.p = OB.path(hit).map((n) => n.san).join(' '); record(); return next();
      }
      const now = ++turn;
      if (!q && OB.engine.ok()) {
        board.live = false; board.set(m.after, m); say('', `Checking ${esc(m.san)}`, '');
        q = await OB.engine.judge(node.fen, m); if (now !== turn) return;
      }
      const strict = bookOnly && !node.off; // already out of it: that round goes on as it was
      if (good(q) && OB.engine.ok() && !strict) {
        let score = null;
        if (!OB.whyLine(node.fen, m.san)) { // graded ahead of time, but without a score
          board.live = false; board.set(m.after, m); say('', `Checking ${esc(m.san)}`, ''); score = await OB.engine.after(m.after); if (now !== turn) return;
        }
        return carryOn(m, q, score);
      }
      if (node.off) return q ? offWrong(m, q) : stuck();
      const best = wanted() || kids()[0], all = kids().map((k) => esc(k.san)).join(' or ');
      const eco = OB.ecoLookup(OB.epd(m.after)), called = eco ? `${eco.exact ? 'It\'s the' : 'It leads toward the'} ${esc(eco.name)}.` : '';
      board.set(node.fen, node.parent ? node : null);
      // Book moves only, or no engine to play on with: take a good move back and let them look again.
      if (good(q)) { hinted(best); board.live = true; board.badge(m.to, q); return say('fine', `${esc(m.san)} is ${q.label}, but not ${any ? 'in your openings' : 'your book move'}`, `${called} It isn't counted as a miss. Try again from here.`); }
      wrong(m, q, best, all, called, eco && !q);
    }
    // The link that explains your last move, for the closing screens.
    const about = () => (praised ? `<button type="button" class="link" data-why>Why ${esc(praised.san)}?</button>` : '');
    function cheer(m, praise, extra) {
      praised = praise && OB.why(node.fen, m.san, true) ? { from: node, san: m.san, label: praise.label, to: m.to, q: praise } : null;
      lastMove = extra;
    }

    // ---- Out of the book: any good move carries on, with the engine answering, until a mistake or a way back in. ----
    function offNode(parent, m) {
      const epd = OB.epd(m.after), eco = OB.ecoLookup(epd), ply = parent.ply + 1;
      return { off: true, parent, san: m.san, from: m.from, to: m.to, fen: m.after, epd, ply, kids: [], live: true, note: '', name: eco && eco.exact ? eco.name : parent.name, yours: (ply % 2 === 1) === (book.side === 'w') };
    }
    // The book position this is, if the moves have led back into the book and it goes on from here.
    function inBook(epd) {
      if (!tree.byEpd) { tree.byEpd = new Map(); for (const n of tree.nodes) if (n.parent && !tree.byEpd.has(n.epd) && n.kids.some((k) => k.live)) tree.byEpd.set(n.epd, n); }
      return tree.byEpd.get(epd);
    }
    function rejoin(n, m) {
      node = n; board.set(n.fen, m); lastMove = '';
      // A fresh record: the moves up to here weren't the book's, so they earn nothing.
      run = { t: Math.max(Date.now(), run.t + 1), o: book.id, p: '', m: [], d: 0, s: n.ply };
    }
    function carryOn(m, q, score) {
      const at = node, book1 = !any && !at.off && kids().length ? wanted() || kids()[0] : null, top = OB.goodMoves(at.epd)[0];
      if (book1) okays.push({ from: at, san: m.san, q, better: book1.san, book: true }); else if (q.key !== 'best' && top && top !== m.san) okays.push({ from: at, san: m.san, q, better: top });
      const gift = track(m); if (edge === null) edge = score; cheer(m, q, '');
      const back = inBook(OB.epd(m.after));
      if (back) { right++; rejoin(back, m); } else { node = offNode(at, m); node.q = q; board.set(node.fen, node); }
      board.badge(m.to, q); if (back || !settled()) { chime(gift, q.key === 'best'); next(); }
    }
    async function offBook() {
      if (new window.ChessLib.Chess(node.fen).isGameOver()) return over();
      if ((node.ply % 2 === 0) === (book.side === 'w')) {
        board.live = true; OB.engine.ponder(node.fen); listen();
        return yourTurn('', [['Next game', () => start(choose())]]);
      }
      const now = ++turn, t = Date.now(), g = OB.games(node.epd), real = g && [...g.values()].reduce((a, b) => a + b, 0) >= 100;
      OB.engine.quick(node.fen); const m = real ? verbose(sample([...g])) : await OB.engine.human(node.fen);
      if (now !== turn) return; if (!m) return stuck();
      scan(node.fen, m.after);
      later(() => { if (now !== turn) return; land(m); next(); }, Math.max(0, 420 - (Date.now() - t)));
    }
    // Follows who's ahead. edge: your score after your last move. slip: the opponent's costliest move so far.
    function track(m) {
      let gift = !!node.slipped;
      const line = OB.whyLine(node.fen, m.san), top = OB.goodMoves(node.epd)[0], best = top && OB.whyLine(node.fen, top);
      if (best && edge !== null && node.parent) { const cost = OB.win(best.score) - OB.win(edge); if (cost > SLIP) gift = true; if (cost > .06 && (!slip || cost > slip.cost)) slip = { cost, san: node.san, no: OB.moveNo(node) }; }
      edge = line ? line.score : null; return gift;
    }
    // The sounds follow the score: js/tune.js decides what each event sounds like from where the melody is.
    function sing(event, how) { const x = OB.tune(voice, event, how); voice = x.v; OB.sound(...x.play); }
    const chime = (gift, best) => sing('answer', { cp: edge !== null ? edge : best ? hope : null, best, gift });
    const scoreOf = (fen, san) => { const l = OB.whyLine(fen, san); return l ? l.score : null; };
    // Did they just slip? If so you hear it, and it's on you to find out why.
    const SLIP = .07;
    // Looks at their move while it's on its way, so a slip is heard as it lands.
    function scan(before, after) { if (stored(after) === null) { OB.engine.quick(before); OB.engine.quick(after); OB.engine.ponder(after); } }
    const stored = (fen) => { const top = OB.goodMoves(OB.epd(fen))[0], line = top && OB.whyLine(fen, top); return line ? line.score : null; };
    async function listen() {
      const at = node; hope = stored(at.fen); if (!voice && hope !== null) voice = OB.tune(null, 'ask', { cp: hope }).v; if (!at.parent || at.auto) return;
      const hear = (event, cp) => { if (alive && node === at && board.live && !shut) sing(event, { cp }); }; // too late for a sound if you've moved on already
      let now = hope, was = edge;
      if (now === null || was === null) { // compare like with like: both from the quick look
        if (!OB.engine.ok()) return hear('ask', now);
        was = await OB.engine.quick(at.parent.fen); now = await OB.engine.quick(at.fen); if (was !== null) was = -was;
      }
      if (node === at && hope === null) hope = now;
      if (now === null || was === null) return hear('ask', now);
      at.slipped = OB.win(now) - OB.win(was) > SLIP; hear(at.slipped ? 'slip' : 'ask', now);
    }
    const WON = 150, MOVES = 12; // clearly ahead, in centipawns; and where the opening is over if nothing happens
    // After a good move of yours out of book, or at the end of a book line: is the opening decided? -> true if it stopped the game.
    const playOn = ['Keep playing', () => { free = true; ended = ''; turn++; lastMove = ''; praised = null; board.live = false; say('', 'Playing on', ''); offBook(); }];
    function settled() {
      if (free || new window.ChessLib.Chess(node.fen).isGameOver()) return false;
      const you = edge === null ? '' : standing();
      const more = [playOn];
      if (edge !== null && edge >= WON) {
        result('won');
        const why = slip ? `Their ${esc(slip.no)} was ${slip.cost > .2 ? 'a blunder' : slip.cost > .1 ? 'a mistake' : 'an inaccuracy'}, and you made it count. ` : '';
        ending('good', 'You won the opening', `${why}${you[0].toUpperCase() + you.slice(1)}. ${about()}`, more); mood('won', 1); sing('win'); return true;
      }
      if (Math.ceil(node.ply / 2) >= MOVES) { result('through'); sing('rest', { cp: edge }); ending('good', 'You\'re through the opening', `${MOVES} moves without a mistake${you ? `, and ${you}` : ''}. ${about()}`, more); return true; }
      return false;
    }
    const result = (r) => { if (first0.r) return; first0.r = r; // the first result stands, whatever happens if you keep playing
      if (scored) OB.putRun(first0); if (!OB.storageOk) warn(); };
    function over() {
      const c = new window.ChessLib.Chess(node.fen), won = c.isCheckmate() && node.yours;
      result(won ? 'won' : c.isCheckmate() ? 'lost' : 'through');
      ending('good', won ? 'Checkmate. You win.' : c.isCheckmate() ? 'Checkmate. They win.' : 'The game is a draw', about()); if (c.isCheckmate()) { mood(won ? 'won' : 'miss', 1); if (!won) jolt(1, board, true); sing(won ? 'win' : 'miss', { cp: won ? 2000 : -2000, how: 1 }); } else sing('rest', { cp: 0 });
    }
    const stuck = () => { board.set(node.fen, node); ending('other', 'The engine stopped', 'It can\'t judge moves in this browser right now, so this line ends here.'); };
    const replayBtn = () => ['Replay this line', () => start({ oid: book.id, leaf: target }, { replay: true })];
    // The analysis board lies over the finished round, which stays as it was underneath.
    let shut = null, sans = []; // sans: the finished round's moves, a mistake included
    const closeStudy = () => { if (shut) shut(); };
    function study(from, line, at) {
      const d = document.documentElement, color = [d.dataset.mood, parseInt(d.style.getPropertyValue('--much')) / 100, d.dataset.lean];
      demo++; const under = $('.play'), over = document.createElement('div'), was = document.activeElement; over.className = 'play study'; under.hidden = true; under.after(over);
      const close = OB.analyze(over, { fen: tree.root.fen, game: sans, from, line, at, side: book.side, onBack: () => { history.back(); setTimeout(closeStudy, 400); }, library: hasLibrary(book) ? OB.libraryMoves : null, onMood: studyMood,
onFeel: feel });
      const popped = () => closeStudy(); window.addEventListener('popstate', popped); history.pushState({ study: 1 }, ''); // so the browser's Back button returns here too
      shut = () => { shut = null; window.removeEventListener('popstate', popped); close(); over.remove(); under.hidden = false; paint(...color); if (was && was.isConnected) was.focus({ preventScroll: true }); };
      window.scrollTo(0, 0);
    }
    const studyBtn = ['Analyze', () => study()];
    let ended = '', endHow = 1; // how the round ended, for the page's color
    let again = null; // redraws the closing screen after a look at why
    function ending(cls, title, body, more = []) {
      again = () => { const m = ended; ending(cls, title, body, more); if (m) mood(m); }; ended = ''; sans = OB.path(node).map((n) => n.san); draw(); board.set(node.fen, node.parent ? node : null);
      board.live = false;
      say(cls, title, body, [['Next game', () => start(choose()), 1], studyBtn, ...more, replayBtn()]);
      recap(again);
      $('[data-b="0"]').focus({ preventScroll: true });
    }
    // The good-but-not-best moves of this line, each next to what was better.
    function recap(back) {
      if (!okays.length) return;
      const el = document.createElement('div'); el.className = 'recap';
      el.innerHTML = `<h3>${okays.some((o) => o.q.key !== 'best') ? 'Moves worth comparing' : 'Where you left your book'}</h3><ul>${okays.map((o, i) => {
        const p = o.from.ply + 1, no = p % 2 ? `${(p + 1) / 2}.` : `${p / 2}...`, top = OB.goodMoves(o.from.epd)[0];
        const cell = (label, san) => `<span class="vs"><span class="muted">${label}</span> ${named(book, o.from.epd, san, true)}</span>`;
        return `<li><span class="mv you"><b>${no}${esc(o.san)}</b>${mark(o.q)}</span>${o.book ? cell('book', o.better) : ''}${top && top !== o.san && top !== o.better ? cell('best', top) : ''}${!o.book ? cell('best', o.better) : ''}${versus(o) ? `<button type="button" class="link" data-ok="${i}">Compare</button>` : ''}</li>`; }).join('')}</ul>`;
      $('#say .btns').before(el);
      el.onclick = (e) => { const b = e.target.closest('[data-ok]'); if (!b) return; compare(okays[+b.dataset.ok], back); };
    }
    const versus = (o) => OB.versus(o.from.fen, o.san, o.better);
    function compare(o, back, mine) {
      const v = versus(o), side = mine ? v.mine : v.better;
      explain({ from: o.from, why: { steps: side.steps, text: v.text }, title: `${esc(o.better)} or ${esc(o.san)}?`, badge: mine ? o.q : null },
        [[`Play out ${esc(mine ? o.better : o.san)}`, () => compare(o, back, !mine)], ['Back', () => { demo++; back(); }, 1]]);
    }
    function offWrong(m, q) {
      result('lost');
      const at = node, top = OB.goodMoves(at.epd)[0], b = new window.ChessLib.Chess(at.fen).move(top);
      const bad = OB.why(at.fen, m.san, false, top), fine = OB.why(at.fen, top, true);
      missed({ at, m, q, bad, fine, top, arrows: [b], title: `${esc(m.san)} is ${q.label}`, body: `<span class="answer">Play ${named(book, at.epd, top)}</span>`, cls: 'miss', replay: replayBtn() });
    }
    // Ends the run on a book position: record it and show the answer. uncounted: a known move we have no analysis for.
    function wrong(m, q, best, all, called, uncounted) {
      if (!uncounted) { run.m.push(best.ply); run.p = OB.path(best).map((n) => n.san).join(' '); record(); result('lost'); }
      rest = node.epd; // next: a fresh pick, not this line until you get it right
      const top = OB.goodMoves(node.epd)[0], also = q && top && !kids().some((k) => k.san === top) ? `The engine's first choice is ${named(book, node.epd, top)}.` : '';
      missed({ at: node, m, q, bad: q && OB.why(node.fen, m.san, false, best.san), fine: OB.why(node.fen, best.san, true), top: best.san, arrows: kids(), cls: uncounted ? 'other' : 'miss',
        title: uncounted ? `${esc(m.san)} is a known move, but not in this book. The move is ${all}.` : `${esc(m.san)} is ${q ? q.label : 'off the book'}`,
        body: (uncounted ? '' : `<span class="answer">Play ${kids().map((k) => named(book, node.epd, k.san)).join(' or ')}</span>`) + [called, uncounted ? 'It isn\'t counted as a miss.' : '', best.note && kids().length > 1 ? `${esc(best.san)}: ${esc(best.note[0].toLowerCase() + best.note.slice(1))}` : esc(best.note), also].filter(Boolean).join(' '),
        replay: ['Replay this line', () => start({ oid: book.id, leaf: OB.within(target, best) ? target : OB.pickLine(tree, OB.cardsFor(book.id), Date.now(), { under: best }) }, { replay: true })] });
    }
    // The screen after a mistake: the move, the better one, and any okay moves before it.
    function missed(x) {
            const { at, m, q, bad, fine, top } = x, again = () => missed(x), nextBtn = ['Next game', () => start(choose()), 1], back = ['Back', () => { demo++; again(); }];
      sans = [...OB.path(at).map((n) => n.san), m.san];
      board.live = false; board.badge(null); board.set(at.fen, at.parent ? at : null); board.arrows(x.arrows); board.mark('bad', [m.from, m.to]); if (q) board.badge(m.to, q);
      if (x.cls === 'miss') { if (!x.felt) { jolt(severe(q), board, true); sing('miss', { cp: scoreOf(at.fen, m.san), how: severe(q) }); } x.felt = true; mood('miss', severe(q)); }
      const showBad = () => explain({ from: at, why: bad, title: `Why ${esc(m.san)} is ${q.label}`, badge: q }, [...(fine ? [[`Why ${esc(top)} is better`, showFine]] : []), nextBtn, back]);
      const showFine = () => explain({ from: at, why: fine, title: `Why ${esc(top)}${bad ? ' is better' : ''}` }, [...(bad ? [[`Why not ${esc(m.san)}`, showBad]] : []), nextBtn, back]);
      say(x.cls, x.title, x.body, [nextBtn, ...(bad || fine ? [['Show why', bad ? showBad : showFine]] : []), studyBtn, x.replay]);
      recap(again); $('[data-b="0"]').focus({ preventScroll: true });
    }
    // Plays an engine line out on the board, with what it shows in words. Step through it with the moves or arrows.
    let demo = 0;
    function explain({ from, why, title, badge, live }, btns) { // live: the round is still on, so no analysis yet
      const mine = ++demo, st = why.steps; let at = 0; seeBoard();
      // A mistake gets redder as its punishment plays out; a book move gets bluer; anything else goes by the evaluation.
      const wrongMove = badge && /slip|bad|awful/.test(badge.key), line = OB.whyLine(from.fen, st[0].san), inIt = known().get(OB.epd(st[0].fen));
      const tune = OB.tuneLine(stored(from.fen), line ? line.score : 0, st.length, wrongMove, severe(badge));
      const tint = () => { if (wrongMove) paint('miss', severe(badge) + (1 - severe(badge)) * at / Math.max(1, st.length - 1)); else if (inIt !== undefined) paint('book', Math.min(1, (inIt + at) / 8)); else paintScore(line ? line.score : null); };
      board.live = false; board.badge(null);
      say('why', title, esc(why.text), live ? btns : [...btns, ['Analyze from here', () => study(from.ply, st.map((x) => x.san), at)]]);
      const bar = document.createElement('div'); bar.className = 'steps';
      bar.innerHTML = `<button type="button" data-s="-1" aria-label="Back one move">‹</button><button type="button" data-s="1" aria-label="Forward one move">›</button>${st.map((x, i) => { const p = from.ply + 1 + i; return `<button type="button" data-i="${i}">${p % 2 ? (p + 1) / 2 + '. ' : i ? '' : p / 2 + '... '}${esc(x.san)}</button>`; }).join('')}`;
      $('#say .btns').before(bar);
      const show = (i) => { at = Math.max(0, Math.min(st.length - 1, i)); board.set(st[at].fen, st[at]); if (badge && !at) board.badge(st[0].to, badge); tint(); if (!at && wrongMove) jolt(severe(badge), board);
OB.sound(...tune[at]); bar.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-current', +b.dataset.i === at)); bar.querySelector('[data-s="-1"]').disabled = !at; bar.querySelector('[data-s="1"]').disabled = at === st.length - 1; };
      bar.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; demo++; show(b.dataset.i ? +b.dataset.i : at + +b.dataset.s); };
      const auto = () => { if (demo !== mine) return; if (at < st.length - 1) { show(at + 1); later(auto, 1100); } };
      board.set(from.fen, from.parent ? from : null); later(() => { if (demo === mine) { show(0); later(auto, 1100); } }, 350);
    }
    // For a good move you just played. The line can give away your next moves, so those stop counting.
    function whyGood() {
      const p = praised, here = node; if (!p) return;
      const why = OB.why(p.from.fen, p.san, true); let n = p.from, told = false;
      for (const x of why.steps) { n = n.kids.find((k) => k.san === x.san); if (!n) break; if (n.yours && n.ply > here.ply && OB.within(n, here)) { hinted(n); told = true; } }
      const done = !board.live && /good/.test($('#say').className), was = done && again;
      explain({ from: p.from, why: told ? { ...why, text: why.text + ' This shows your next move too, so that one won\'t count.' } : why, title: `Why ${esc(p.san)} is ${p.label}`, badge: p.q, live: !done },
        [[done ? 'Back' : 'Back to the game', () => { demo++; board.set(here.fen, here.parent ? here : null); if (done) was(); else next(); }, 1]]);
    }
    // The book line is done. Play on until the opening is decided.
    async function finish() {
      run.d = 1; record();
      const mine = (node.ply % 2 === 1) === (book.side === 'w');
      if (mine && edge === null && OB.engine.ok()) { // no analysis of this move yet: a book you added
        const now = ++turn, at = node.parent, m = new window.ChessLib.Chess(at.fen).move(node.san);
        say('', 'Checking the position', ''); await OB.engine.judge(at.fen, m); if (now !== turn) return;
        const line = OB.whyLine(at.fen, node.san); edge = line ? line.score : await OB.engine.after(node.fen); if (now !== turn) return;
      }
      if (bookOnly && mine && settled()) return;
      if (OB.engine.ok() && !bookOnly) { if (!mine || !settled()) { offBook(); } return; }
      const n = OB.path(node).filter((x) => x.yours).length; result('through'); sing('rest', { cp: edge });
      ending('good', run.s ? 'You made it to the end of the line' : `Clean run, ${n === 1 ? 'your one move' : `all ${n} moves`}`, !scored ? 'Replays don\'t change your stats.' : about(), OB.engine.ok() ? [playOn] : []);
    }
    start(choose());
  }

  // ---------- Progress ----------
  function progress(id) {
    const books = [...OB.books(), OB.book('any-w'), OB.book('any-b')]; if (!OB.book(id)) id = (books.map((b) => [b, OB.runs(b.id).length]).sort((a, b) => b[1] - a[1])[0][0]).id;
    const book = OB.book(id), tree = OB.tree(id), all = OB.runs(id), done = all.filter(OB.finished);
    let upto = all.length, sel = null, cards;
    const clean = done.slice(-20).filter(OB.clean).length, won = done.slice(-20).filter((r) => r.r === 'won').length, lastN = Math.min(20, done.length);
    main.innerHTML = `<div class="bar"><h1>${esc(book.name)}</h1><div style="display:flex;gap:12px;align-items:end;flex-wrap:wrap"><div><label for="pick">Opening</label><select id="pick">${books.map((b) => `<option value="${b.id}"${b.id === id ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div><a class="btn go" href="#/play/${id}">Practice</a></div></div>
      ${all.length ? `<dl class="stats"><div><dt>Runs</dt><dd>${all.length}</dd></div>${lastN ? `<div><dt>No mistakes, last ${lastN}</dt><dd>${pct(clean / lastN)}</dd></div><div><dt>Openings won, last ${lastN}</dt><dd>${won}</dd></div>` : ''}<div><dt>Positions seen</dt><dd>${OB.cardsFor(id).size} of ${new Set(tree.nodes.filter((n) => n.yours).map((n) => n.parent.epd)).size}</dd></div><div><dt>Due now</dt><dd>${OB.dueCount(OB.cardsFor(id), Date.now())}</dd></div></dl>` : `<p class="muted" style="margin-bottom:20px">No runs yet. This is the whole book; it fills with color as you practice.</p>`}
      <section class="panel"><h2>Your book as a tree</h2><p class="muted small">Large dots are your moves, colored by how often you got them right in your last 10 tries. Thicker lines are ones you've played more. Select a move for details.</p>
        <div class="legend">${OB.BANDS.map((b) => `<span><i style="background:var(${b[1]})"></i>${b[2]}</span>`).join('')}<span><i style="border:1.5px solid var(--ink2)"></i>Not seen</span></div>
        <div class="treewrap"><div class="scroll" id="tree"></div><div id="det"></div></div>
        ${all.length > 1 ? `<div class="time"><label for="when" class="small">Look back</label><input type="range" id="when" min="1" max="${all.length}" value="${all.length}"><output for="when" id="out"></output></div>` : ''}</section>
      ${all.length ? `<div class="two"><section class="panel"><h2>Moves right on the first try</h2><p class="muted small">Over your last 10 runs. Grey dots are single runs.</p><div class="chart" id="c1"></div></section>
      <section class="panel"><h2>How deep you stay on book</h2><p class="muted small">Chance of reaching each move without a miss, over your last ${Math.min(50, all.length)} runs.</p><div class="chart" id="c2"></div></section></div>
      <section class="panel" style="margin-top:24px"><h2>Your weakest positions</h2><div class="tw" id="weak"></div></section>` : ''}`;
    $('#pick').onchange = (e) => { location.hash = '#/progress/' + e.target.value; };
    const host = $('#tree');
    const paint = (reveal) => {
      cards = OB.cards(tree, all.slice(0, upto)); const x = host.scrollLeft, y = host.scrollTop, focus = host.contains(document.activeElement);
      host.innerHTML = OB.bigTree(tree, cards, sel); host.scrollLeft = x; host.scrollTop = y;
      if (focus) host.firstElementChild.focus({ preventScroll: true });
      if (reveal && sel) { const a = host.querySelector(`[data-i="${sel.i}"]`).getBoundingClientRect(), b = host.getBoundingClientRect(); if (a.left < b.left + 30) host.scrollLeft -= b.left + 60 - a.left; if (a.right > b.right - 30) host.scrollLeft += a.right - b.right + 60; if (a.top < b.top) host.scrollTop -= b.top - a.top + 20; if (a.bottom > b.bottom) host.scrollTop += a.bottom - b.bottom + 20; }
      if ($('#out')) $('#out').textContent = upto === all.length ? `Now, after ${upto} runs` : `After run ${upto}, ${new Date(all[upto - 1].t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
    };
    const mini = new OB.Board((() => { $('#det').innerHTML = '<div id="mb"></div><div id="info" style="margin-top:12px"></div>'; return $('#mb'); })(), { side: book.side, mini: true });
    const common = (n) => {
      const u = !n.yours && !n.auto && n.parent && usual(n.parent.epd, n.san);
      return u ? `<h3 class="small" style="margin:12px 0 6px">What people play here</h3>${usualChart(u)}` : '';
    };
    const quality = (n) => {
      const q = n.yours && OB.grade(n.parent.epd, n.san); if (!q) return '';
      const others = OB.goodMoves(n.parent.epd).filter((x) => x !== n.san).slice(0, 4);
      return `<p class="small" style="margin-top:6px">${OB.praise(n) ? `Marked ${esc(n.mark)} in the book. ` : ''}${mark(q)} ${q.label[0].toUpperCase() + q.label.slice(1)}${inLibrary(book, n.parent.epd, n.san) ? `, and in the library ${LIB}` : ''}.${others.length ? ` Also good: ${others.map(esc).join(', ')}.` : ''}</p>`;
    };
    const detail = () => {
      const n = sel || tree.root; mini.set(n.fen, n.parent ? n : null);
      const c = n.yours ? cards.get(n.parent.epd) : null;
      $('#info').innerHTML = !n.parent ? '<p class="muted small">Starting position</p>' : `<h2>${esc(OB.moveNo(n))}</h2><p class="muted small">${esc(n.name)}</p>${n.auto ? '<p class="small" style="margin-top:6px">Played for you. Practice starts after the opening moves.</p>' : ''}${n.yours ? `<p class="small" style="margin-top:6px">${c ? `Right ${c.ok} of ${plural(c.seen, 'time')}.${c.seen > 10 ? ` Last 10: ${pct(OB.rate(c))}.` : ''}` : 'Not seen yet.'}</p>` : ''}${common(n)}${quality(n)}${n.note ? `<p class="small" style="margin-top:6px">${esc(n.note)}</p>` : ''}<p style="margin-top:12px"><a class="btn" href="#/play/${id}/${n.i}">Practice this branch</a></p>`;
    };
    const select = (n, reveal) => { sel = n; paint(reveal); detail(); };
    host.onclick = (e) => { const g = e.target.closest('[data-i]'); if (g) select(tree.nodes[+g.dataset.i]); };
    host.onkeydown = (e) => {
      const live = (n) => n.kids.filter((k) => k.live), d = e.key; if (!/^Arrow/.test(d)) return; e.preventDefault();
      if (!sel) return select(live(tree.root)[0], true);
      if (d === 'ArrowRight' && live(sel)[0]) select(live(sel)[0], true);
      if (d === 'ArrowLeft' && sel.parent.parent) select(sel.parent, true);
      if (d === 'ArrowUp' || d === 'ArrowDown') { const row = tree.nodes.filter((n) => n.live && n.ply === sel.ply), k = row[row.indexOf(sel) + (d === 'ArrowUp' ? -1 : 1)]; if (k) select(k, true); }
    };
    if ($('#when')) $('#when').oninput = (e) => { upto = +e.target.value; paint(); detail(); };
    paint(); detail();
    if (!all.length) return;

    const pts = [], tally = [];
    all.forEach((r) => {
      const x = OB.runNodes(tree, r).filter((k) => !k.repeat); if (!x.length) return; // a restart that tested nothing new
      tally.push([x.filter((k) => k.ok).length, x.length]);
      const w = tally.slice(-10), y = w.reduce((a, b) => a + b[0], 0) / w.reduce((a, b) => a + b[1], 0), [ok, n] = tally[tally.length - 1];
      pts.push({ y, dot: ok / n, tip: `<b>${pct(y)}</b> over the last ${w.length}<br>Run ${tally.length}: ${ok} of ${n} right, ${new Date(r.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` });
    });
    if (pts.length) OB.lineChart($('#c1'), pts, { xLabel: 'Run', ticks: OB.ticks(pts.length), label: `First-try accuracy by run, now ${pct(pts[pts.length - 1].y)}` });
    const sv = OB.survival(tree, all.slice(-50));
    if (sv.length) OB.lineChart($('#c2'), sv.map((s) => ({ y: s.s, tip: !s.n ? `Move ${s.move} is played for you` : `<b>${pct(s.s)}</b> still on book after move ${s.move}<br>Move ${s.move} itself: ${s.pass} of ${s.n} right` })), { xLabel: 'Your move number', ticks: OB.ticks(sv.length), label: `Chance of staying on book, ${sv.map((s) => `move ${s.move} ${pct(s.s)}`).join(', ')}` });
    const seen = new Set(), weak = tree.nodes.filter((n) => n.yours && cards.has(n.parent.epd) && !seen.has(n.parent.epd) && seen.add(n.parent.epd)).map((n) => ({ n, c: cards.get(n.parent.epd) })).filter((x) => OB.rate(x.c) < 1).sort((a, b) => OB.rate(a.c) - OB.rate(b.c) || b.c.lapses - a.c.lapses).slice(0, 8);
    $('#weak').innerHTML = weak.length ? `<table><thead><tr><th>Position</th><th>Your move</th><th>Last 10 tries</th><th>Misses in all</th><th></th></tr></thead><tbody>${weak.map(({ n, c }) => `<tr><td>${esc(n.parent.parent ? OB.lineText(n.parent) : 'Start')}</td><td><b>${esc(n.san)}</b></td><td>${pct(OB.rate(c))}</td><td>${c.lapses}</td><td><a href="#/play/${id}/${n.i}">Practice</a></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="margin-top:8px">No recent misses.</p>';
  }

  // ---------- Add or edit ----------
  function edit(id) {
    const old = id && OB.book(id); if (id && (!old || !id.startsWith('my-'))) return void (location.hash = '#/add');
    main.innerHTML = `<h1 style="margin-bottom:8px">${old ? 'Edit opening' : 'Add an opening'}</h1><p class="muted" style="margin-bottom:24px;max-width:70ch">Paste a PGN with variations, such as a Lichess study export, or write one line of moves per row. Rows that start the same way are joined into one tree. {Comments} are shown when you miss that move.</p>
      <form class="form" id="f"><div><label for="nm">Name</label><input type="text" id="nm" required maxlength="80" value="${old ? esc(old.name) : ''}"></div>
      <fieldset><legend>You play</legend><div class="seg"><label><input type="radio" name="s" value="w"${!old || old.side === 'w' ? ' checked' : ''}> White</label><label><input type="radio" name="s" value="b"${old && old.side === 'b' ? ' checked' : ''}> Black</label></div></fieldset>
      <div><label for="pgn">Moves</label><textarea id="pgn" required spellcheck="false" placeholder="e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4&#10;e4 e5 Nc3 Nf6 f4 exf4 e5 Ng8">${old ? esc(old.pgn) : ''}</textarea><p id="chk" class="small muted" role="status" style="margin-top:6px;min-height:1.5em"></p></div>
      <div class="btns"><button class="btn go">Save opening</button><a class="btn quiet" href="#/">Cancel</a>${old ? '<button type="button" class="btn quiet" id="del">Delete opening and its stats</button>' : ''}</div></form>`;
    const side = () => $('[name=s]:checked').value;
    const check = () => { const c = $('#chk'), v = $('#pgn').value; if (!v.trim()) { c.textContent = ''; return null; } try { const t = OB.buildTree(v, side()); c.className = 'small muted'; c.textContent = `${plural(t.leaves.length, 'line')}, ${plural(t.nodes.filter((n) => n.yours).length, 'move')} to learn.`; return t; } catch (e) { c.className = 'small err'; c.textContent = e.message; return null; } };
    let t; $('#pgn').oninput = () => { clearTimeout(t); t = setTimeout(() => $('#pgn') && check(), 250); }; main.querySelectorAll('[name=s]').forEach((r) => { r.onchange = check; }); check();
    $('#f').onsubmit = (e) => { e.preventDefault(); if (!check()) return $('#pgn').focus(); OB.putBook({ id: old ? id : 'my-' + Date.now().toString(36), name: $('#nm').value.trim() || 'My opening', side: side(), pgn: $('#pgn').value }); location.hash = '#/'; if (!OB.storageOk) warn(); };
    if (old) $('#del').onclick = () => { const b = $('#del'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good? This can\'t be undone'; b.classList.add('err'); return; } OB.deleteBook(id); location.hash = '#/'; };
  }

  const warn = () => { if (OB.syncState !== 'on') document.getElementById('warn').hidden = false; };

  function route() {
    leave(); leave = () => {};
    const [, view, id, n] = location.hash.split('/');
    document.querySelectorAll('.top nav a').forEach((a) => { if (a.dataset.v === (view === 'progress' ? 'progress' : view === 'play' ? '' : 'home')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (view === 'play' && (id === 'due' || id === 'any' || OB.book(id))) play(id, n !== undefined && OB.tree(id).nodes[+n] ? +n : undefined);
    else if (view === 'progress') progress(id);
    else if (view === 'add') edit(); else if (view === 'edit') edit(id); else home();
    if (!OB.storageOk) warn();
    window.scrollTo(0, 0);
  }
  // Something new from another device: redraw the pages that show it, but never disturb a round or a form.
  OB.onSync = () => { if (OB.syncState === 'on') document.getElementById('warn').hidden = true; if (/^#?(\/|\/progress.*)?$/.test(location.hash)) { const y = window.scrollY; route(); window.scrollTo(0, y); } };
  window.addEventListener('hashchange', () => { route(); main.focus({ preventScroll: true }); });
  route();
})(window.OB = window.OB || {});
