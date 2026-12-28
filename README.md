# Off Book

Spaced repetition for chess openings. Runs entirely in the browser; progress stays in localStorage. Published as a page on claude.ai, it is also shared between your devices through a private store in your account (`js/sync.js`; the page declares `db`, `user` and `downloads`).

**Run it:** open `index.html`, or run `node tools/build.mjs` to get `off-book.html`, the whole app in one file.
Progress belongs to the file you opened, so pick one and stick with it, or move it with Back up / Restore.

## How it works

- Every position where it's your move is a card. The opponent follows a line picked by weighted chance: how often people really play it (`js/data/freq.js`) times how much you need the practice. While something you recently missed is due, 25% of lines are set aside for that, however rare it is. Never the same line twice in a row.
- Right when due: 10 minutes, 1 day, 3 days, then growing. A miss makes it due immediately.
- A wrong move ends the run: you see the answer, then a new line is picked by the same weighted chance. The position you just missed gets no extra weight for that one pick, then comes back more often. "Replay this line" repeats it on purpose and isn't scored.
- The moves that make the opening are played for you (`start` in `js/data/books.js`), and every line starts just after them. In openings you add, that's the first moves all lines share, up to three each.
- Your moves are graded Best, Good, Inaccuracy, Mistake or Blunder, from Stockfish 19 analysis done ahead of time (`js/data/grades.js`). The cutoffs are chess.com's: how much winning chance the move gives up.
- Best or Good but not your book move: you play on, out of book. That position earns no credit and no miss. If the game comes back to a book position, the book takes over again.
- Every game ends in one of three ways. **A mistake** (inaccuracy or worse): it shows the best move, plus what was better than each merely good move you played out of book. **You won the opening**: after your move you're at least 1.5 pawns ahead. **Through the opening**: 12 moves with neither. "Keep playing" goes on past the last two.
- The opponent plays like 1600 to 2200 Lichess players in blitz, rapid and classical: from real move counts where there are at least 100 games (`js/data/freq.js`), including moves outside your book. Elsewhere Stockfish stands in, choosing at random with chances fitted to real games (`OB.HUMAN`, `TASTE` in `js/engine.js`): it matches how often those players err, and which kinds of moves they like.
- Once a round is over, "Analyze" opens a free board on it (`js/analyze.js`): move either side, step through the game and side lines, and see Stockfish's top three lines, live to depth 24 or 15 seconds. From "Show why" or "Compare" it opens on the position you're looking at. It never touches your stats, and isn't offered mid-round.
- During a round the page's color shows how it's going (`mood` in `js/app.js`, `data-mood` in `css/app.css`): blue in book, brighter with each right move up to eight; dark out of book, shading to green or red with the evaluation after your last move, level within a quarter pawn; red for a mistake, green for a win. The line under the title says the same in words. "Show why", "Compare" and the analysis board use the same colors for the move you're looking at. The point is to feel it: a mistake turns the page red at once and jolts the board, a blunder more than an inaccuracy (`jolt`). At most two jolts a second when stepping, and none with reduced motion.
- Sound (`js/tune.js` picks the notes, `js/sound.js` plays them as sine waves) follows the evaluation. Home is D, and it means a won opening (+1.5). The melody climbs only as high as your score allows, a step per 0.3 pawns, and comes down when the score does. Until you're ahead (+0.7) the notes are the half-whole diminished scale over a low A, so nothing settles. Their move asks with a neighboring note and yours answers. When they slip, the question climbs toward what there is to win and hangs. The move that takes the advantage resolves it, A7 to D; one that only narrows a deficit lands on B minor. Your mistake cracks and falls as far as the score does. The speaker button in the header mutes it.
- "Book moves only" (home page and practice screen) turns off everything outside the book: the opponent plays only book moves, a good move of yours outside it is taken back without a miss or credit, and the round ends where the book line does. Anything worse than good is still a mistake. Switched on when you're already out of book, it starts with the next round.
- A book can hold someone else's collection in `library`, next to its own `pgn` lines. The Elephant's is the chess.com library. Moves from it carry a purple book mark (`LIB`), and the analysis board lists them.
- Where your book has several moves, any of them is right and none is named beforehand. The exception is a round that asked for a place only one of them leads to (a branch you chose, or something due further on): that move is named and not scored.
- Older iPhones: without `color-mix()` (iOS before 16.2) `mixed()` in `js/app.js` works out the page colors; without WebAssembly SIMD (before 16.4) Stockfish can't start, so rounds stay in the book and there is no analysis engine.
- The practice screen says each thing once. How good your move was: the mark on the piece. How usual theirs was: the gauge on the piece (`gauge`, 3 bars for the most common move, 2 for 10% of games or more, 1 below that) and the chart of what people play there (`usual`, `usualChart`, from 100 games up). Where you are: one label (library, in book, out of book with the evaluation). The panel on your turn is `yourTurn()`; the sentence it replaces is still there for screen readers. The move list repeats the marks for looking back (`listed`).
- Practicing one opening, the opponent always plays into it. "Play any opening" starts from move one with all your books for that color; any good move is fine.
- A position is one card per color, so general play and single openings count toward each other.
- "Show why" plays out the engine's line for a mistake, the book move, or a good move you just made, and says what it shows (`js/data/why.js`, `js/why.js`). Mid-line it can reveal your next move, which then earns no credit.
- Positions without grades (openings you add, anything out of book) are judged live by Stockfish in the browser (`js/engine.js`). If it can't run, the app stays inside the book: a good move outside it is taken back, an unknown one ends the run, and the opponent plays only book moves.
- Replaying a finished line doesn't change stats.

## Changing the books

The built-in moves were checked with Stockfish 19 (lite, depth 14 to 21). The Polish and the Elephant are deliberately offbeat; the Elephant is objectively about a pawn worse for Black.

Built-in books are in `js/data/books.js`: one line of moves per row, `{comments}` shown on a miss.
Add your own in the app, or there. Then:

    node test/test.mjs     # legal moves, one answer per position, scheduler checks
    node tools/grade.mjs <stockfish-19-lite-single.js>   # grade new positions (npm i stockfish)
    node tools/why.mjs <stockfish-19-lite-single.js>     # lines behind "Show why"
    node tools/freq.mjs <stockfish-19-lite-single.js> [positions]   # real move counts (Lichess opening explorer); stop and rerun any time
    node tools/engine.mjs <npm stockfish folder>         # the engine inside the app
    node tools/build.mjs   # rebuild off-book.html

## Credits

- [Stockfish 19](https://stockfishchess.org) through [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0 (`js/vendor/stockfish-COPYING.txt`). It's embedded in `off-book.html`, so anyone you give that file to must get it under the GPL's terms, source included.
- [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause
- Opening names from [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0
- Pieces by Colin M.L. Burnett, CC BY-SA 3.0
- Schibsted Grotesk, SIL Open Font License
