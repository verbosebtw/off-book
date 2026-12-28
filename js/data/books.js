// The built-in opening books.
// start: the moves that make the opening. The app plays them for you, up to where the opponent goes another way.
// Format: bare moves, one line per row, or numbered PGN with variations. !! and ! marks show as badges. Rows that share moves merge into one tree.
// {Comments} attach to the move before them and are shown when you miss that move.
// Rule kept by test/test.mjs: your side has exactly one book move in every position,
// unless the book says multi: true.
(function (OB) {
  OB.BUILTIN = [
{ id: 'italian', start: 'e4 e5 Nf3 Nc6 Bc4', name: 'Italian Game', side: 'w', about: 'Fast development and pressure on f7, with 4.Ng5 against the Two Knights.', pgn: `
e4 e5 Nf3 Nc6 Bc4 {Aims at f7 and clears the way to castle.} Bc5 c3 {Prepares d4 and gives the bishop a retreat on c2.} Nf6 d3 {The slow Giuoco Pianissimo: protect e4 first, push d4 later.} d6 O-O O-O Re1 a6 a4 {Stops ...b5 and gains queenside space.} Ba7 h3 {Takes g4 away from Black's bishop and knight.} h6 Nbd2 Re8 Nf1 {The knight heads for g3, eyeing f5.} Be6 Bxe6 Rxe6 Ng3
e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d5 exd5 Nxd5 O-O O-O Re1 {Hits e5, which lost its pawn support when the center opened.} Bg4 h3 Bh5 Nbd2
e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Qe7 O-O d6 d4 {Black has protected e5, so take the center right away.} Bb6 h3 Nf6 Re1 O-O a4
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Attacks f7 twice. Black has to respond.} d5 exd5 Na5 Bb5+ {Keeps the bishop and the extra pawn for now.} c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5 Bd6 d4 {Supports the knight on e5.} exd3 Nxd3 Qc7 b3
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 {The Fried Liver: a knight for a king hunt.} Kxf7 Qf3+ {Checks and hits d5, so the king must step to e6.} Ke6 Nc3 Nb4 Bb3 {Guards c2 and keeps the pin on d5.} c6 a3 Na6 Nxd5 cxd5 d4
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3 Ne7 d4 {Open the center while the king stands in it.} c6 dxe5 {Takes a pawn and keeps the king stuck on e6.} Qe8 Be3 b5 Bb3
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nd4 c3 b5 Bf1 {Looks odd, but every other retreat costs time or material.} Nxd5 cxd4 Qxg5 Bxb5+ Kd8 O-O
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 b5 Bf1 {The same retreat works against the Ulvestad.} Nd4 c3 Nxd5 cxd4 Qxg5 Bxb5+ Kd8 O-O
e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5 Bxf7+ {Safer than taking with the knight, which walks into ...Bxf2+.} Ke7 Bb3 Rf8 O-O d6 Nc3 Qe8 Nd5+ Kd8 c3
e4 e5 Nf3 Nc6 Bc4 Be7 d4 {Black is passive, so take the center in one go.} exd4 Nxd4 d6 O-O Nf6 Nc3 O-O h3
e4 e5 Nf3 Nc6 Bc4 Be7 d4 d6 O-O Nf6 Nc3 O-O h3
e4 e5 Nf3 Nc6 Bc4 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7 O-O O-O h3
e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 {Don't take on e5: 4.Nxe5 Qg5 is Black's trap.} exd4 O-O c6 d3 d5 exd5 cxd5 Bb5+
` },
{ id: 'ruy', start: 'e4 e5 Nf3 Nc6 Bb5', name: 'Ruy Lopez', side: 'w', about: 'The classical test of 1...e5. Long-term pressure on the center.', pgn: `
e4 e5 Nf3 Nc6 Bb5 {Pressures the knight that defends e5.} a6 Ba4 Nf6 O-O {Black can take on e4, but White wins the pawn back with a lead in development.} Be7 Re1 b5 Bb3 d6 c3 {Prepares d4 and saves the bishop from ...Na5.} O-O h3 {Prevents ...Bg4 before playing d4.} Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 Nb3
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 {The Breyer: Black reroutes to d7, White takes the center.} Nbd7 Nbd2 Bb7 Bc2 Re8 Nf1 Bf8 Ng3
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Bb7 d4 Re8 Nbd2 Bf8 a4 h6 Bc2 exd4 cxd4 Nb4 Bb1
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5 Nxd5 Nxe5 {Accept the Marshall pawn; from here it is about accurate defence.} Nxe5 Rxe5 c6 d4 Bd6 Re1 Qh4 g3 Qh3 Be3 Bg4 Qd3 Rae8 Nd2
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 {Open the center instead of winning the pawn back at once.} b5 Bb3 d5 dxe5 Be6 c3 Be7 Nbd2 {Challenges the knight on e4.} O-O Bc2
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6 c3 Bc5 Nbd2 O-O Bc2
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O b5 Bb3 Bb7 Re1 Bc5 c3 d6 d4
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O b5 Bb3 Bc5 c3 d6 a4 {Hits b5 before Black finishes development.} Rb8 d4 Bb6 axb5 axb5 Na3
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 c3 Bd7 d4 g6 O-O Bg7
e4 e5 Nf3 Nc6 Bb5 a6 Ba4 b5 Bb3 Na5 O-O d6 d4 Nxb3 axb3 f6 Nc3
e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 {The Berlin: play in the center while the knight is loose.} Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8 Nc3
e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Bc5 c3 O-O d4 Bb6 Bg5 h6 Bh4
e4 e5 Nf3 Nc6 Bb5 Bc5 c3 Nf6 O-O O-O d4 Bb6 Bg5
e4 e5 Nf3 Nc6 Bb5 f5 d3 {Solid: hold e4 and let Black open lines around their own king.} fxe4 dxe4 Nf6 O-O
e4 e5 Nf3 Nc6 Bb5 d6 d4 Bd7 Nc3 Nf6 O-O Be7 Re1 exd4 Nxd4
e4 e5 Nf3 Nc6 Bb5 Nd4 Nxd4 exd4 O-O Bc5 d3 c6 Ba4
e4 e5 Nf3 Nc6 Bb5 g6 c3 Bg7 d4 exd4 cxd4
` },
{ id: 'london', start: 'd4 d5 Bf4 / d4 Nf6 Bf4', name: 'London System', side: 'w', about: 'The same solid setup against almost everything.', pgn: `
d4 d5 Bf4 {Bishop out first, before e3 locks it in.} Nf6 e3 c5 c3 {Holds d4 so that ...cxd4 can be met by exd4.} Nc6 Nd2 e6 Ngf3 Bd6 Bg3 {Let Black take: hxg3 opens the h-file for you.} O-O Bd3 b6 Ne5 {The London outpost. f4 comes next.} Bb7 f4
d4 d5 Bf4 Nf6 e3 c5 c3 Qb6 Qb3 {Meet the queen with your own.} c4 Qc2 Bf5 Qxf5 {The bishop is free. If ...Qxb2, then Qc8 is mate.} Qxb2 Qc8#
d4 d5 Bf4 Nf6 e3 c5 c3 Qb6 Qb3 c4 Qc2 Nc6 b3 {Break up the pawn chain. Now ...Bf5 is a real threat because the knight covers d8.} cxb3 axb3
d4 d5 Bf4 Nf6 e3 c5 c3 Qb6 Qb3 c4 Qc2 g6 b3
d4 d5 Bf4 Nf6 e3 c5 c3 cxd4 exd4 Nc6 Nd2 Bf5 Ngf3 e6 Qb3 {With Black's bishop gone from c8, b7 is weak.}
d4 d5 Bf4 c5 e3 cxd4 exd4 Nc6 c3 Nf6 Nd2 Bf5 Ngf3 e6 Qb3
d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 Bd6 Bg3
d4 d5 Bf4 Nf6 e3 Bf5 c4 {Black's bishop has left the queenside, so switch to c4 and Qb3.} c6 Nc3 e6 Qb3 Qb6 c5
d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3 Nc6 Nbd2
d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3
d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 {Gives the bishop a home on h2 if Black plays ...Nh5 or ...e5.} c5 c3 Nc6 O-O
d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 Nbd7 O-O Qe8 c4 e5 Bh2
d4 Nf6 Bf4 d5 e3 c5 c3 Nc6 Nd2
d4 Nf6 Bf4 e6 e3 b6 Nf3 Bb7 Bd3 Be7 h3 O-O O-O
d4 Nf6 Bf4 c5 e3 Qb6 Nc3 {A gambit: if Black takes b2, Nb5 threatens Nc7+.} Qxb2 Nb5
` },
{ id: 'qg', start: 'd4 d5 c4', name: "Queen's Gambit", side: 'w', about: 'Exchange Variation, the Slav, and every way to take or refuse on c4.', pgn: `
d4 d5 c4 {Offers a wing pawn to pull Black's d-pawn off the center.} e6 Nc3 Nf6 cxd5 {The Exchange Variation: a clear structure and an easy plan.} exd5 Bg5 c6 e3 Be7 Bd3 O-O Qc2 Nbd7 Nge2 {Keeps f3 free for the pawn, preparing e4.} Re8 O-O Nf8 f3
d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Nbd7 e3 {Not Nxd5: 6...Nxd5 7.Bxd8 Bb4+ wins a piece for Black.} c6 Bd3 Be7 Qc2 O-O Nge2
d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Bf5 Qf3 {Hits the bishop and threatens to wreck Black's pawns on f6.} Bg6 Bxf6 Qxf6 Qxf6 gxf6
d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 {The bishop on g2 will bear down on the isolated d-pawn.} Nf6 Bg2 Be7 O-O O-O dxc5 Bxc5 Bg5 d4 Bxf6 Qxf6 Nd5
d4 d5 c4 e6 Nc3 Be7 cxd5 exd5 Bf4 {With ...Be7 played, the bishop is better on f4 than g5.} c6 e3 Bf5 g4
d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 {Stops ...b5, so the pawn on c4 falls.} Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2
d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7 O-O
d4 d5 c4 c6 Nf3 Nf6 Nc3 a6 e3 b5 b3 Bg4 Be2
d4 d5 c4 dxc4 Nf3 {Prevents ...e5 before regaining the pawn.} Nf6 e3 e6 Bxc4 c5 O-O a6 Bb3 Nc6 Nc3
d4 d5 c4 dxc4 Nf3 Nf6 e3 Bg4 Bxc4 e6 h3 Bh5 Nc3
d4 d5 c4 dxc4 Nf3 b5 a4 {Break the chain straight away.} c6 e3 e6 axb5 cxb5 b3
d4 d5 c4 e5 dxe5 d4 Nf3 {Avoid 4.e3, which runs into 4...Bb4+ and the Lasker Trap.} Nc6 g3 Bg4 Bg2 Qd7 O-O
d4 d5 c4 Nc6 Nc3 dxc4 Nf3 Nf6 e4 Bg4 Be3
d4 d5 c4 Nf6 cxd5 Nxd5 Nf3 e6 e4 Nf6 Nc3
d4 d5 c4 Bf5 cxd5 Bxb1 Qa4+ {The point: check first, then take the bishop.} c6 Rxb1 Qxd5 Nf3
` },
{ id: 'polish', start: 'b4', name: 'Polish Opening', side: 'w', about: '1.b4: grab queenside space, aim the bishop at e5, and leave their preparation behind.', pgn: `
b4 e5 Bb2 {Hits e5. You trade your wing pawn for Black's center pawn.} Bxb4 Bxe5 Nf6 e3 O-O Nf3 d5 c4 {Your extra center pawn goes to work before Black's lead in development tells.} c5 cxd5 Nxd5 Be2 Nc6 Bb2 Bf5 O-O
b4 e5 Bb2 Bxb4 Bxe5 Nf6 e3 O-O Nf3 Nc6 Bb2 d5 Be2 Re8 O-O
b4 e5 Bb2 Nf6 Bxe5 Bxb4 e3
b4 e5 Bb2 d6 c4 {e5 is guarded, so gain space instead.} Nf6 e3 Be7 Nc3 O-O Nf3
b4 e5 Bb2 d6 c4 Nf6 e3 g6 Nf3 Bg7 d3 {Holds back ...e4.}
b4 e5 Bb2 f6 b5 {Saves the pawn from ...Bxb4 and cramps Black's queenside.} d5 e3 Be6 d4 {Hit the center: ...f6 has weakened it.} e4 Ne2
b4 e5 Bb2 f6 b5 a6 a4 axb5 axb5 Rxa1 Bxa1
b4 e5 Bb2 e4 e3 Nf6 a3 d5 c4 {Attack the pawn chain at d5.}
b4 e5 Bb2 e4 e3 d5 c4
b4 e5 Bb2 d5 Bxe5 Nc6 Bb2 Nxb4 Nf3 Nf6 e3
b4 e5 Bb2 Nc6 b5 {Chases the only defender of e5.} Nd4 e3 {Kick it again before collecting on e5.} Ne6 Bxe5
b4 e5 Bb2 Nc6 b5 Nce7 Bxe5
b4 d5 Bb2 Nf6 Nf3 Bf5 e3 e6 b5 {With ...e6 played, the b4 pawn is attacked. Push it.} Nbd7 Be2 Bd6 c4
b4 d5 Bb2 Nf6 Nf3 e6 b5 Nbd7 e3 Bd6 c4 O-O Nc3
b4 d5 Bb2 Nf6 Nf3 g6 e3 Bg7 c4 c6 cxd5 cxd5 Be2 O-O O-O
b4 d5 Bb2 Bf5 e3 e6 b5 Nf6 Nf3
b4 d5 Bb2 Bf5 e3 Nf6 Nf3 e6 b5
b4 d5 Bb2 Qd6 a3 {Protects b4 and keeps the bishop's diagonal open.} a5 b5 e5 d4
b4 d5 Bb2 Nc6 b5 Na5 e3 Nf6 Nf3
b4 e6 Bb2 Bxb4 Bxg7 {Taking on b4 left g7 loose, and the rook in the corner falls.}
b4 e6 Bb2 Nf6 b5 {Moves the pawn out of the f8 bishop's reach.} d5 e3 c5 c4 Bd6 Nf3
b4 e6 Bb2 Nf6 b5 a6 a4 axb5 axb5 Rxa1 Bxa1 d5 e3
b4 e6 Bb2 Nf6 b5 b6 e3 Bb7 Nf3 Be7 Be2 O-O O-O
b4 e6 Bb2 d5 Nf3 Nf6 b5
b4 Nf6 Bb2 g6 c4 Bg7 e3 O-O Nf3 d6 d4 {The Sokolsky setup: pawns on b4, c4 and d4 hold plenty of space.} Nbd7 Be2 e5 dxe5
b4 Nf6 Bb2 d5 Nf3
b4 Nf6 Bb2 e6 b5
b4 Nf6 Bb2 e5 Bxe5 Bxb4 e3
b4 c5 bxc5 {A wing pawn for a center pawn is a fine trade.} e5 e3 Bxc5 Nf3 Nc6 d4 exd4 exd4
b4 c5 bxc5 e6 Nf3 Bxc5 d4 {Take the center with tempo on the bishop.} Bb6 e3 Nf6 c4
b4 c5 bxc5 Qa5 Nc3 Qxc5 e4 {Black's queen moved twice. Use the time to take the center.}
b4 c6 Bb2 a5 b5 cxb5 e4 {The Schühler Gambit: open lines while Black's pieces are at home.}
b4 c6 Bb2 Qb6 a3 a5 c4 {If ...axb4, then c5 gains time on the queen.} axb4 c5
b4 a5 b5 Nf6 Bb2 g6 Nf3 Bg7 e3
b4 f5 Bb2 Nf6 e3 e6 a3 Be7 c4
b4 Nc6 b5 {Gain time on the knight.} Nd4 e3
` },
{ id: 'caro', start: 'e4 c6', name: 'Caro-Kann Defense', side: 'b', about: 'A sturdy answer to 1.e4 that keeps the light-squared bishop active.', pgn: `
e4 c6 {Supports ...d5 without shutting in the c8 bishop.} d4 d5 Nc3 dxe4 Nxe4 Bf5 {Develops with tempo, outside the pawn chain.} Ng3 Bg6 h4 h6 {Makes room on h7. Otherwise h5 traps the bishop.} Nf3 Nd7 {Controls e5 before White's knight can jump in.} h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bf4 Ngf6 O-O-O Be7
e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bd2 Ngf6 O-O-O Be7
e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7 Bd3 e6 O-O Ngf6
e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Nc5 b6 {Kick the knight; b7 is no longer hanging.} Nb3 e6
e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6
e4 c6 d4 d5 e5 Bf5 {Bishop out before ...e6. That is the point of the Caro-Kann.} Nf3 e6 Be2 c5 {Attack the base of the pawn chain.} Be3 cxd4 Nxd4 Ne7 O-O Nbc6 Bb5 a6
e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6 c3 cxd4 cxd4 Nge7
e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2 c5 h4 h5 {Stops h5 and hits g4.} Nf4 Bh7
e4 c6 d4 d5 e5 Bf5 h4 h5 {Stops g4 and h5 from trapping the bishop. 4...e6? 5.g4 is trouble.} c4 e6 Nc3 Ne7
e4 c6 d4 d5 e5 Bf5 h4 h5 Bd3 Bxd3 Qxd3 e6
e4 c6 d4 d5 e5 Bf5 Bd3 Bxd3 Qxd3 e6 Nf3 Qb6 O-O Qa6 {Offers a queen trade; without your light bishop, a6 is a great square.}
e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 {Get the bishop out, then play ...e6.} Qb3 Qd7 Nd2 e6 Ngf3 Bxf3 Nxf3 Bd6
e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Bb4 cxd5 Nxd5 Bd2 Nc6 Bd3 Be7 O-O O-O
e4 c6 d4 d5 f3 e6 {Taking on e4 helps White open the f-file. Hold d5 instead.} Nc3 Bb4 Bf4 Ne7 Qd3 b6
e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d3 Nf6
e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 g3 Nf6 Bg2
e4 c6 Nf3 d5 Nc3 Bg4 h3 Bxf3 Qxf3 e6
e4 c6 d3 d5 Nd2 e5 {White gave up the center, so take it.} Ngf3 Bd6 g3 Nf6 Bg2 O-O O-O Re8
e4 c6 c4 d5 exd5 cxd5 cxd5 Nf6 Nc3 Nxd5 Nf3 Nc6
e4 c6 c4 d5 exd5 cxd5 d4 Nf6 Nc3 e6
` },
{ id: 'najdorf', start: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', name: 'Sicilian Najdorf', side: 'b', about: 'The sharpest fight for a win against 1.e4, plus the main anti-Sicilians.', pgn: `
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 {Keeps pieces off b5, so ...e5 and ...b5 become possible.} Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7 g4 b5 {A race: your pawns run at their king too.} g5 b4 Ne2 Ne8
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nf3 Be7 Bc4 O-O O-O Be6
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 {Avoids doubled f-pawns: now the queen can recapture on f6.} f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5 Bxf6 Nxf6 g5 Nd7 f5 Nc5
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3 Be6
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 {Blunts the bishop on c4.} Bb3 b5 O-O Be7 Qf3 Qc7 Qg3 O-O Bh6 Ne8
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 f3 e5 Nb3 Be6 Be3 Be7
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3 e5 Nde2 h5 {White wants g4. Don't allow it.} g3 Be6 Bg2 Nbd7
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 f4 e5 Nf3 Nbd7 a4 Be7 Bd3 O-O
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 g3 e5 Nde2 Be7 Bg2 O-O
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 g3 e5 Nb3 Be7 Bg2 O-O
e4 c5 Nf3 d6 Bb5+ Bd7 {Simplest: trade the bishop White wanted to trade.} Bxd7+ Qxd7 O-O Nc6 c3 Nf6 Re1 e6 d4 cxd4 cxd4 d5
e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3 g6 d4 cxd4 Nxd4 Bg7 Be3 Nf6
e4 c5 Nf3 d6 c3 Nf6 Be2 g6 {Taking e4 loses the knight to 5.Qa4+.} O-O Bg7
e4 c5 c3 Nf6 {Hits e4 now that Nc3 is not available to defend it.} e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7
e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6 Nf3 Nge7 O-O O-O
e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4
e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4 e6 {Blocks the bishop's diagonal to f7 and prepares ...Nge7.}
e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 a6 {Covers b5, where White's pieces want to land.} O-O Nf6
` },
{ id: 'french', start: 'e4 e6', name: 'French Defense', side: 'b', about: 'Counterattack the pawn chain with ...c5. Winawer against 3.Nc3.', pgn: `
e4 e6 d4 d5 e5 c5 {Hit the base of the chain at d4.} c3 Nc6 Nf3 Qb6 {A third attacker eyeing d4, and b2 as well.} Be2 cxd4 cxd4 Nh6 {Heading to f5 for more pressure on d4.} Nc3 Nf5
e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 {Stops b4 and fixes a hole on b3.} Nbd2 Na5
e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4 Bd7 {Don't grab d4 yet: 7...Nxd4? 8.Nxd4 Qxd4 9.Bb5+ wins the queen.} O-O Nxd4 Nxd4 Qxd4 Nc3 a6
e4 e6 d4 d5 Nc3 Bb4 {Pins the knight and renews the threat to e4.} e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4 Qc7 {Lets g7 go in return for White's center.} Qxg7 Rg8 Qxh7 cxd4 Ne2 Nbc6 f4 dxc3 Qd3 Bd7
e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Nf3 Nbc6 a4 Qa5 Bd2 Bd7
e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 a4 Nbc6 Nf3 Qa5
e4 e6 d4 d5 Nc3 Bb4 exd5 exd5 Bd3 Nc6 a3 Bxc3+ bxc3 Nge7
e4 e6 d4 d5 Nc3 Bb4 a3 Bxc3+ bxc3 dxe4 Qg4 Nf6 Qxg7 Rg8 Qh6 Nbd7
e4 e6 d4 d5 Nc3 Bb4 Nge2 dxe4 a3 Be7 Nxe4 Nf6
e4 e6 d4 d5 Nc3 Bb4 Bd2 dxe4 Qg4 Nf6 Qxg7 Rg8 Qh6 Qxd4 O-O-O Bf8 {Hits the queen and covers the king.}
e4 e6 d4 d5 Nd2 c5 {With the knight on d2, d4 is less defended.} exd5 exd5 Ngf3 Nc6 Bb5 Bd6 dxc5 Bxc5 O-O Ne7 Nb3 Bd6
e4 e6 d4 d5 Nd2 c5 Ngf3 cxd4 exd5 Qxd5 Bc4 Qd6 O-O Nf6 Nb3 Nc6 Nbxd4 Nxd4 Nxd4 a6
e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O Bg5 Bg4
e4 e6 d4 d5 exd5 exd5 Bd3 Nc6 c3 Bd6
e4 e6 d4 d5 exd5 exd5 c4 Nf6 Nc3 Bb4
e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O Re1 b5 {White goes for your king, so you gain space on the other wing.}
e4 e6 Nf3 d5 Nc3 Nf6 e5 Nfd7 d4 c5
` },
{ id: 'kid', start: 'd4 Nf6 c4 g6', name: "King's Indian Defense", side: 'b', about: 'Let White build a center, then hit it with ...e5 and ...f5.', pgn: `
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 {White can't profit from taking: ...dxe5 and ...Nxe4 follow.} O-O Nc6 {Asks the d-pawn a question.} d5 Ne7 Ne1 Nd7 {Clears the way for ...f5.} Nd3 f5 Bd2 Nf6 f3 f4 {Lock the center, then storm the king with ...g5.}
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7 Be3 f5 f3 f4 Bf2 g5
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 b4 Nh5 {Eyes f4 and frees the f-pawn.} Re1 f5 Ng5 Nf6
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Nd2 a5 {Slows down b4.} a3 Nd7 Rb1 f5 b4 Kh8
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 dxe5 dxe5 Qxd8 Rxd8 Bg5 Re8 {Steps out of the pin and guards e5.}
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 d5 a5 {Holds c5 for a knight.} Bg5 h6 Bh4 Na6
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 Be3 Ng4 Bg5 f6 Bh4 Nc6
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O h3 e5 d5 Na6 Be3 Nh5
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 Nh5 {Against the Sämisch, f4 is weak and ...f5 comes fast.} Qd2 f5 O-O-O Nd7
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 Nge2 c6 Qd2 Nbd7
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 {Four pawns abreast: strike from the side.} d5 e6 Be2 exd5 cxd5 Bg4
d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Be2 O-O Bg5 Na6 {...e5 at once drops a pawn to the pin, so prepare it.} Qd2 e5 d5 c6
d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5 e4 c6 h3 Qb6
d4 Nf6 Bf4 g6 e3 Bg7 Nf3 d6 h3 O-O Be2 c5 c3 Nc6
` },
// Your chess.com library, then lines for White moves it doesn't cover. Where the two differ, both moves are book moves.
{ id: 'elephant', start: 'e4 e5 Nf3 d5', name: 'Elephant Gambit', side: 'b', multi: true, about: '1.e4 e5 2.Nf3 d5. Your chess.com library, with extra lines for the White moves it leaves out.', library: `
1. e4 e5 2. Nf3 (2. d4 exd4 3. Qxd4 Nc6 4. Qe3 Nf6 5. Nc3 Bb4 6. Bd2 O-O 7.
O-O-O (7. a3 Bxc3 8. Bxc3 Nxe4!! 9. Qxe4 Re8 $19) 7... Re8 8. Bc4 Na5 9. Bd3
d5! 10. f3?? 10... d4 $19) 2... d5 3. exd5 (3. Nxe5 Nf6 4. d4 (4. exd5 Qxd5 5.
d4 (5. Nf3 Nc6 6. Nc3 Qa5 7. Bc4 (7. d4 Bg4 8. Bd2 (8. Be2 O-O-O 9. O-O) 8...
O-O-O 9. Be2) 7... Bg4 8. O-O O-O-O 9. d3 Ne5 10. Bd2 Nxc4 11. dxc4 Qh5 12. h3)
5... Nc6 6. Bc4? (6. Nxc6 Qxc6 7. Nc3 (7. c4?! 7... Bg4! 8. f3 O-O-O!! 9. fxg4
(9. Nc3 Bb4!! 10. Be2 Rhe8!! 11. O-O Bc5!! 12. fxg4 (12. Kh1 Bxd4!! 13. fxg4
Bxc3 14. Qc2 Bd4 $10) 12... Rxd4 $19) (9. Be3 Bb4+ 10. Nc3 Rhe8!! 11. Kf2
Rxe3!! 12. Kxe3 Bc5!! 13. Ne2 Qe6+ 14. Kf2 Ne4+!! 15. fxe4 Qf6+ 16. Kg1 (16.
Ke3 Bxe2 17. Bxe2 Rxd4 $19) (16. Ke1 Bb4+ 17. Nc3 Bxd1) 16... Rxd4!! 17. h3)
9... Bb4+! 10. Nc3 Rhe8+! 11. Kf2 Rxd4!! 12. Qxd4
Bc5 $19) (7. Be3 Bg4 8. f3 (8. Qd2 O-O-O 9. Nc3 (9. f3 Nd5!!
10. Bf2 Bd6!! 11. fxg4 Rhe8+ 12. Be2 Nf4 13. Nc3 Nxg2+ 14. Kd1 Ne3+!! 15. Bxe3
Qxh1+ 16. Qe1 Qxe1+ 17. Kxe1 Rxe3 $19) 9... Bb4 10. f3 Nd5!! 11. Bb5 Qb6!! 12.
O-O Bxc3 13. bxc3 Qxb5 14. fxg4 Qc4 $17) 8... O-O-O!! 9. fxg4 Bb4+! 10. c3 (10.
Nd2 Rhe8) (10. Kf2 Rhe8! 11. Qf3 Qxc2+ 12. Be2 Ne4+ 13. Kg1 Qxb2) 10... Rhe8!!
11. cxb4 (11. Qc1 Nxg4!! 12. cxb4 Qxc1+ 13. Ke2 Rxe3#) (11. Be2 Qxg2! 12. Rg1
Qxh2 13. cxb4 (13. Kd2 Nd5!! 14. Bg5 (14. Rh1 Qd6!! 15. cxb4 (15. Bg5 f6 16.
Bh4 Qf4+ 17. Kc2 Ne3+ 18. Kb3 Nxd1) 15... Nxe3) 14... Nxc3!! 15. Bxd8 (15. bxc3
Rxd4+ 16. Kc2 Rxd1) (15. Nxc3 Rxd4+) 15... Nxd1+ 16. Kxd1 Rxe2) 13... Rxe3)
11... Rxe3+ 12. Kf2 Qe4 13. Kg1 Nxg4 14. h3 Re2!! 15. hxg4 Qe3+ 16. Kh2 Rd6 17.
g5 Qf4+ 18. Kg1 Qf2+ 19. Kh2 Re4 20. Qf3 Rh4+ 21. Qh3+ Rxh3+ 22. Kxh3 Rd5! $19)
7... Bb4 8. Bd2 (8. Qf3 Qxf3 9. gxf3 Bf5 10. Kd1 O-O-O 11. Be3 c5 $10) (8. Be2?
8... Bxc3+ 9. bxc3 Qxc3+ 10. Bd2 Qxd4 $15) (8. Qd3 O-O! 9. Bd2 (9. Qc4 Qb6 10.
Be3 Be6 11. Qd3 (11. Qb5 Ne4 12. a3 Bxc3+ 13. bxc3 Nxc3 14. Qxb6 axb6 $15)
11... Bg4 12. f3 Rfe8!! 13. O-O-O Bxc3 14. bxc3 Qa5!! 15. fxg4 Rxe3!! 16. Qxe3
Qa3+ 17. Kb1 (17. Kd2 Re8 18. Qd3 Ne4+ 19. Ke1 Nc5+) 17... Nd5! $19) 9... Re8+
10. Be2 Bxc3 11. Qxc3 Qxg2 12. O-O-O Rxe2) 8... O-O! 9. f3 (9. Ne2 Bd6 10. Bf4
Bxf4 11. Nxf4 Re8+ 12. Be2 g5! 13. d5 Qb6 14. Nd3 Bg4 15. f3 Nxd5!! 16. fxg4
Ne3 17. Qd2 Rad8 18. Rc1 Nxg2+ 19. Kf1 Ne3+ 20. Ke1 Qc6 21. Rg1 Qh6 $19) (9.
Qf3 Re8+ 10. Be2 Bxc3 11. Bxc3 (11. Qxc3 Qxg2 12. Rf1 Rxe2+!! 13. Kxe2 Bg4+ 14.
Ke1 Re8+ 15. Be3 Nd5 16. Qd3 (16. Qd2 Qf3 17. c4 Nxe3 18. fxe3 Rxe3+ 19. Qxe3
Qxe3#) 16... Rxe3+!! 17. fxe3 Nb4 18. Qc3 (18. Qd2 Nxc2+ 19. Qxc2 Qxc2 $19)
18... Qe2#) (11. bxc3 Bg4 $19 12. Qxc6 Rxe2+ 13. Kf1 bxc6 14. f3 Bxf3!! 15.
gxf3 Rxd2) 11... Rxe2+!! 12. Kxe2 (12. Qxe2 Bg4 13. Qd3 Qxg2 14. Rf1 Re8+ 15.
Kd2 Qxh2 16. Rae1 Qf4+ 17. Re3 Nd5 $19) 12... Bg4 $19) 9... Re8+ 10. Kf2 Qb6
11. Be3 Rxe3!! 12. Kxe3 c5! 13. Kf2 cxd4 14. Na4 Qa5 15. b3 Bd7 $19) (6. Nc3
Bb4 7. Bc4 (7. Nxc6 Qxc6 8. Bd2? (8. Qe2+ Ne4! 9. Bd2?! 9... Bxc3! 10. Bxc3
O-O! 11. Qb5? (11. Qd3 Re8 12. Be2 Nxc3 13. Qxc3 Qxg2 $19) (11. Qf3 Be6 12.
O-O-O (12. Bd3 Bd5 $15) 12... Bxa2) 11... Qf6! 12. f3 Qh4+! 13. g3 (13. Ke2
Bg4!! 14. fxg4 Rfe8 15. Kd3 Qxg4 16. Be2 Nf2+ 17. Kd2 Qf4+ 18. Ke1 Nxh1 $19)
13... Nxg3 14. Rg1 Nf5+ 15. Kd2 Qf2+ 16. Be2 Qe3+ $19) 8... O-O!) 7... Qxg2 8.
Bxf7+ Ke7 9. Rf1 Nxe5 10. dxe5 Kxf7 11. exf6 Bxc3+ 12. bxc3 Bg4 $19) 6... Qxg2!
7. Bxf7+ (7. Qf3 Qxf3 8. Nxf3 Bg4 $17) 7... Ke7 8. Rf1 Nxe5 9. dxe5 Kxf7 10.
exf6 Bg4 $18 11. Qd4 Rd8!! 12. Qc4+ Kg6 13. Nc3 Bb4!! 14. Qxb4 Rhe8+ 15. Be3
Rxe3+!! 16. fxe3 Qd2#) 4... Nxe4 5. Bd3 (5. Nc3? 5... Bb4 $15 6. Bd2 Nxd2 7.
Qxd2 O-O 8. Bd3 c5 9. dxc5 Re8 $19) 5... Bd6 6. Qh5 (6. O-O O-O 7. f3 (7. Nd2
f5 8. c4 Be6 9. cxd5 Bxd5) (7. c4 c5 8. cxd5 Nf6! 9. Nc4 cxd4 10. Bg5 Be7! $15
11. Bxf6 Bxf6 12. Be4 Na6 $15) (7. Re1 f5 8. f3 Nc6!! 9. Nxc6 (9. fxe4 fxe4 10.
Bf1 (10. Be2) (10. Nxc6 bxc6 11. Be2 Qh4 12. g3 (12. h3 Qf2+ 13. Kh1 Qg3 14.
Kg1 Qh2#) 12... Bxg3!! 13. hxg3 Qxg3+ 14. Kh1 Rf2) 10... Qf6 11. Nxc6 (11. Be3
Nxe5 12. dxe5 Qxe5 13. g3 Rf3 14. Nd2 Rxg3+!! 15. hxg3 Qxg3+ 16. Bg2 Bh3 17.
Qe2 Qh2+ 18. Kf1 Rf8+ 19. Bf2 (19. Qf2 Rxf2+ 20. Bxf2 Qxg2+ 21. Ke2 Qg4+ $19)
19... Qxg2#) 11... Qf2+ 12. Kh1 Bg4!! 13. Qxg4 (13. Be3 Qh4 14. Ne7+ Kh8 15.
Bg1 Bxd1) 13... Qxf1+!! 14. Rxf1 Rxf1#) (9. f4 Be6) 9... bxc6!! 10. fxe4 fxe4
11. Bf1 Qh4 12. g3 Bxg3!! 13. hxg3 Qxg3+ 14. Bg2 (14. Kh1 Rf2 15. Qh5 Bg4 16.
Qxg4 Rh2#) 14... Rf2) 7... Nc5!! 8. Be2 Ne6 9. c3 c5 $17) 6... O-O 7. O-O c5 8.
c3 cxd4 9. cxd4 Nc6 10. f4 (10. Be3 Nxe5 11. dxe5 g6 12. Qe2 Bxe5 $17) 10...
Nxd4 $18) (3. Nc3 d4 4. Ne2 f6! 5. Ng3 Be6 6. d3 g6! 7. Be2 (7. c3 c5 8. cxd4
cxd4 9. Be2 Nh6!) 7... Nh6! 8. O-O Nf7 9. c3 c5 10. cxd4 cxd4 11. Nh4 (11. Nd2
Nd7 12. f4 exf4 13. Rxf4 Bh6 $17) 11... Nd7 12. f4 exf4 13. Bxf4 g5) (3. d3
Nc6! 4. exd5 Qxd5 5. Nc3 Qd6 6. g3 (6. Ne4 Qe7 7. g3 Bg4 8. Bg2 f5 9. Nc3 O-O-O
10. O-O e4 $19) 6... Bf5 7. Bg2 Qd7 8. O-O O-O-O 9. Re1 f6 10. Be3 Bh3 11. Bh1
h5 12. Ne4 Nh6 13. Nc5 Bxc5 14. Bxc5 b6 15. Be3 Nf5) 3... e4 4. Qe2 (4. Nd4
Qxd5 5. Nb3 Qe5 6. Nc3 Nf6 7. Qe2 Nc6 8. d4 (8. g3) 8... exd3 9. Qxe5+ Nxe5 10.
Bxd3 Nxd3+ 11. cxd3 Bf5 $17) (4. Ne5 Qxd5 5. d4 exd3 6. Nxd3 Nc6 7. Nc3 Qa5 8.
Bd2 Bf5 $10 9. Be2 O-O-O 10. O-O Nf6 11. Bf3 Nd4 12. Re1 Bd6 $15) 4... Nf6 5.
d3 (5. Nc3 Be7 6. Nxe4 O-O 7. Nxf6+ (7. d3 Qxd5 8. g3 Bf5 9. Bg2 (9. Nxf6+ Bxf6
10. Bg2 Qd7 $14)) 7... Bxf6 8. Qd1 Qxd5 9. Be2 c5 10. O-O Nc6 11. d3 Bf5 12.
Be3 (12. c3 Rfd8 $10)) 5... Qxd5 6. Nbd2 Nc6 7. dxe4 (7. Nxe4 Be6! 8. Neg5 (8.
g3 O-O-O 9. Bg2 Nxe4 10. dxe4 Qc5 11. Be3 Qb4+ 12. c3 Qxe4 13. O-O Bc4 $10)
8... O-O-O 9. Nxe6 Re8 10. Be3 Qxe6 11. g3 Nd5 12. Bg2 Bb4+ 13. c3 Nxc3!! 14.
bxc3 Bxc3+) 7... Qe6 8. Qc4 (8. e5 Nd7 9. Nb3 Ndxe5 10. Nxe5 Nxe5 11. Nd4 Qe7
12. Bf4 f6 13. O-O-O Bg4 14. f3 Bd7 15. Nb5 O-O-O 16. Nxa7+ Kb8 17. Nb5 Qe6)
8... Qe7 9. Bd3 (9. Be2 Be6 10. Qb5 O-O-O 11. O-O a6 12. Qa4 Qb4! 13. Qxb4 Nxb4
14. c3 Nxa2 15. Rd1 Nxc1 16. Raxc1 Bc5 17. e5 Nd5 18. Ne4 Nf4 19. Bf1 Bb6 20.
g3 Nh3+ 21. Kg2 Bf5 22. Bd3 Rxd3!! 23. Rxd3 Bxe4) (9. c3 Be6 10. Qa4 O-O-O 11.
Bb5 Bd7 12. O-O a6 (12... Kb8!? 13. Re1 a6 14. Bxc6 Bxc6 15. Qc2 b6) 13. Bxa6
(13. Be2 g5! 14. Nxg5 Rg8 15. f4 h6 16. Ngf3 Ng4 17. h3 (17. Kh1 Ne3 18. Rf2
Ne5 19. Qa3 N5g4 $19) 17... Ne3 18. Rf2 Bxh3 19. Bf1 Qf6 $19) 13... Na7 14.
Bxb7+ Kxb7 15. Qc2 $16) 9... Be6 10. Qb5 (10. Qa4 O-O-O 11. O-O Qb4 12. Qxb4
(12. Bb5! 12... Bd7 13. Qxb4 (13. c3 Qxa4 14. Bxa4 Ng4 15. h3 Nge5 16. Nxe5
Nxe5 17. Bxd7+ Rxd7 18. f4 Bc5+ 19. Kh2 Nd3 $17) 13... Nxb4 14. Bxd7+ Rxd7 15.
c3 Nd3! 16. b3 (16. e5 Ng4 17. Nb3 Ngxe5 18. Nxe5 Nxe5 $15) 16... Bd6) 12...
Nxb4 13. Ng5 Nxd3 14. cxd3 Rxd3 15. Nxe6 fxe6 16. f3 Bc5+ 17. Kh1 Rf8! 18. Nb3
Nxe4 19. Nxc5 Nxc5 $19) 10... O-O-O 11. O-O a6 12. Qa4 Qb4 13. Qxb4 Nxb4 $10
14. a3 Nxd3 *
`, pgn: `
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Qe2 Nf6 {Guards e4 and eyes d5.} Nc3 Be7 {Unpins the file and gets ready to castle.} d6 Bxd6 Nxe4 O-O
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Qe2 Nf6 {Guards e4 and eyes d5.} d3 Qxd5 Nfd2 Nc6 {Development with ideas of ...Nd4, hitting the queen and c2.} Nc3 Qe6
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Nd4 Qxd5 Nb5 Qe5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Ng1 Nf6 d4 Nxd5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Ng1 Nf6 c4 c6 {Offer a pawn to open lines while White is undeveloped.} dxc6 Nxc6
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Ng1 Nf6 Nc3 Nxd5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Bb5+ c6 {Blocks with a threat: White's bishop and knight are both attacked.} dxc6 bxc6
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} d4 dxe4 Nxe5 Bd6 Bc4 Bxe5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} d4 dxe4 dxe5 Qxd1+ {Trade queens first, then take the knight on f3.} Kxd1 exf3
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Nc3 d4 Nb1 Bd6
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Nc3 d4 Nd5 c6 {The knight has no way back.} Nxe5 cxd5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Nc3 d4 Nb5 a6 Na3 Bxa3
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Bb5+ c6 {Both the bishop and the e4 pawn are attacked.} exd5 cxb5
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Bb5+ c6 {Both the bishop and the e4 pawn are attacked.} Ba4 dxe4 Nxe5 Qg5 {Forks the knight and g2.}
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Bb5+ c6 {Both the bishop and the e4 pawn are attacked.} Be2 dxe4 Nxe5 Qg5 {The same fork.}
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} Bc4 dxc4 Nxe5 Qd4 {Hits the knight and threatens mate on f2.} Ng4 Be6
1. e4 e5 Nf3 d5 {Counterattack e4 instead of defending e5.} exd5 e4 {The Paulsen: chase the knight and cramp White.} Qe2 {The critical test, pinning the e-pawn.} Nf6 {Guards e4 and eyes d5.} Nc3 Be7 {Unpins the file and gets ready to castle.} Nxe4 Nxd5 {You're a pawn down, but White's queen and king share the open e-file.} d3 O-O c3 c5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Nf6 Nc3 Be7 Nxe4 Nxd5 Qd1 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Nf6 Nc3 Be7 Nxe4 Nxd5 d3 O-O Qd1 c5
1. e4 e5 Nf3 d5 exd5 e4 Nd4 Qxd5 Nb3 Nf6 Nc3 Qe5
1. e4 e5 Nf3 d5 Nxe5 Bd6 {Attack the knight and develop.} d4 dxe4 Bc4 Bxe5 Qh5 {Threatens Qxf7 mate and the bishop.} Qe7 {Covers f7 and e5 together.} Qxe5 Qxe5 dxe5 Nc6
1. e4 e5 Nf3 d5 Nxe5 Bd6 d4 dxe4 Bc4 Bxe5 dxe5 Qxd1+ {White's king can't castle now, and e5 is weak.} Kxd1 Nc6
1. e4 e5 Nf3 d5 Nxe5 Bd6 d4 dxe4 Nc3 Bxe5 dxe5 Qxd1+ Nxd1 Nc6
1. e4 e5 Nf3 d5 Nxe5 Bd6 d4 dxe4 Nc4 Nf6
1. e4 e5 Nf3 d5 Nxe5 Bd6 d4 dxe4 Qe2 Nf6
1. e4 e5 Nf3 d5 Nxe5 Bd6 Nf3 dxe4 {With tempo on the knight again.} Nd4 Be5
1. e4 e5 Nf3 d5 Nxe5 Bd6 exd5 Bxe5 {White has two pawns, you have a knight.} Qe2 Qe7
1. e4 e5 Nf3 d5 Nxe5 Bd6 exd5 Bxe5 d4 Bd6
1. e4 e5 Nf3 d5 Nc3 d4 Ne2 Nc6
1. e4 e5 Nf3 d5 Nc3 d4 Nd5 c6 {The knight has no way back.} Nxe5 Bd6
1. e4 e5 Nf3 d5 Nxe5 Bd6 d4 dxe4 Nc4 Nf6 Nxd6+ Qxd6
1. e4 e5 Nf3 d5 d3 dxe4 dxe4 Qxd1+ {White's king is stuck in the center and you have easy play.} Kxd1 Nc6
1. e4 e5 Nf3 d5 d3 dxe4 Nxe5 Nf6
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 {Gives up the e4 pawn to castle fast. The engine prefers ...Nf6, but Black scores just as well with this in real games.} Qxe4 Nf6 {Hits the queen, and castling is next.} Qa4+ c6 {Gives a second pawn for quick development. ...Bd7 is as sound, but wins less often.} dxc6 Nxc6
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qe2 O-O {White's queen and king are on the file your rook is heading for.} Nc3 Re8
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qd4 O-O Nc3 Nbd7 {Heading for b6, to win back d5.}
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qc4 O-O Be2 Nxd5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qc4 Nxd5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qd3 Nxd5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qd3 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Qe5 O-O {White's queen will have to move again.} Nc3 c6
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Qxe4 Nf6 Bb5+ Nbd7 Qe2 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Nd4 Nf6 Nc3 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Nd4 Qxd5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Ng1 Nf6 Nc3 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Nc3 exf3 {The e-file isn't pinned any more, so the knight is free to take.} Qxf3 Nf6
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 d3 exf3 {...Be7 broke the pin, so you can take the knight.} Qxf3 Nf6
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Ne5 Nf6 Nc3 O-O
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 Ne5 Qxd5
1. e4 e5 Nf3 d5 exd5 e4 Qe2 Be7 c4 exf3 {...Be7 broke the pin, so you can take the knight.} Qxf3 Nf6
` },
  ];
  // library: moves that came from someone else's collection. They're part of the book, and labeled as theirs (OB.markLibrary).
  for (const b of OB.BUILTIN) if (b.library) b.pgn = b.library + b.pgn;
})(window.OB = window.OB || {});
