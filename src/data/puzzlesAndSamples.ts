import type { MistakeDrill } from '../types/chess';

export const CURATED_DRILLS: MistakeDrill[] = [
  {
    id: 'drill-scholars-mate-defense',
    // After 1.e4 e5 2.Bc4 Nc6 3.Qh5 — Black MUST defend f7 without hanging e5!
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    playerColor: 'b',
    setupLastMove: { from: 'd1', to: 'h5' },
    playedBadMoveSan: 'Nf6??',
    bestMoveUci: 'g7g6',
    bestMoveSan: 'g6',
    acceptableMovesUci: ['g7g6', 'd8e7'],
    theme: 'Anti-Trap Defense',
    difficulty: 'Beginner',
    eloTarget: '500–1000 ELO',
    prompt:
      "White just played 3.Qh5, threatening Scholar's Mate on f7! Many Chess.com beginners play 3...Nf6?? and get mated instantly. Find the clean refutation.",
    explanation:
      '3...g6! blocks the f7 checkmate threat AND attacks White’s Queen. Note why 3...g6 beats 3...Nh6: if White retreats 4.Qf3 (renewing mate on f7!), you calmly play 4...Nf6 followed by ...Bg7 and take over the initiative.',
    sourceLabel: 'Chess.com Essential Defense',
    createdAt: 1700000001,
  },
  {
    id: 'drill-punish-wayward-queen-e5',
    // After 1.e4 e5 2.Qh5 — Black must defend e5 first (Nc6!), not g6?? Qxe5+ winning the rook!
    fen: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2',
    playerColor: 'b',
    setupLastMove: { from: 'd1', to: 'h5' },
    playedBadMoveSan: 'g6??',
    bestMoveUci: 'b8c6',
    bestMoveSan: 'Nc6',
    acceptableMovesUci: ['b8c6'],
    theme: 'Anti-Trap Defense',
    difficulty: 'Beginner',
    eloTarget: '400–950 ELO',
    prompt:
      'Careful! White brought the Queen out early with 2.Qh5 attacking your undefended e5 pawn. Why is 2...g6?? a blunder here, and what should you play first?',
    explanation:
      '2...Nc6! defends the e5 pawn while developing a knight! Playing 2...g6?? prematurely allows 3.Qxe5+ forking your King and h8 Rook.',
    sourceLabel: 'Chess.com #1 Beginner Trap',
    createdAt: 1700000002,
  },
  {
    id: 'drill-fried-liver-polerio',
    // After 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 — Black's only move is d5!
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
    playerColor: 'b',
    setupLastMove: { from: 'f3', to: 'g5' },
    playedBadMoveSan: 'h6??',
    bestMoveUci: 'd7d5',
    bestMoveSan: 'd5',
    acceptableMovesUci: ['d7d5'],
    theme: 'Counter-Strike Defense',
    difficulty: 'Intermediate',
    eloTarget: '800–1400 ELO',
    prompt:
      'White played 4.Ng5! double-attacking f7 with Knight and Bishop. Find the ONLY principled move that blocks the c4-f7 diagonal immediately.',
    explanation:
      '4...d5! intercepts the Italian bishop’s diagonal! After 5.exd5, remember to play 5...Na5! (not 5...Nxd5?! 6.Nxf7 Fried Liver) and Black gets tremendous piece activity.',
    sourceLabel: 'Two Knights Defense Survival',
    createdAt: 1700000003,
  },
  {
    id: 'drill-royal-knight-fork',
    // White has Nc7+ forking Ke8, Ra8, Qd8? Let's craft a clean midgame royal fork!
    // FEN: r2qk2r/ppp2ppp/2np1n2/2b1N3/2B1P3/2N5/PPPP1PPP/R1BQK2R w KQkq - 0 7 -> Nxf7 forks Qd8 & Rh8! Or even cleaner:
    // FEN: r1b1k2r/ppp1qppp/2n5/3nN3/3P4/2B5/PPP2PPP/R2QK2R w KQkq - 0 10 -> Nxc6 wins or let's make a pure royal fork!
    // Pure royal fork: White Knight on d5 can jump to c7+ forking King e8, Queen d8/a8 Rook!
    // FEN: r2qkbnr/ppp2ppp/2n5/3Np3/4P3/5N2/PPPP1PPP/R1BQKB1R w KQkq - 2 5 -> Nxc7+! Qxc7?? (wait Qd8 defends c7!). Remove Qd8 to f6:
    // FEN: r3kbnr/ppp2ppp/2n2q2/3Np3/4P3/5N2/PPPP1PPP/R1BQKB1R w KQkq - 2 6 -> Nxc7+ forks Ke8 and Ra8, or Nxd5? Wait f6 queen doesn't guard c7! Even better: Queen on b5 or d6? If Black King on e8 and Queen on a5:
    // FEN: r3kbnr/pp3ppp/2p5/q2Np3/4P3/5N2/PPP2PPP/R1BQK2R w KQkq - 0 8 -> Bd2 attacks Qa5, wait Nc7+ Qxc7! No, put Black Queen on e7 and Rook on a8 with c7 undefended:
    // Ke8, Qe7, Ra8 -> Nc7+ forks Ke8, Qe7? Wait c7 knight attacks e8, e6, d5, a6, a8! YES! A knight on c7 attacks e8 (King) AND a8 (Rook), and if Black Queen is on d5? No, knight on c7 attacks e8, a8, e6, d5, b5, a6! Put Black King on e8 and Black Queen on e6!
    fen: 'r3kbnr/ppp2ppp/4q3/3Np3/4P3/5N2/PPPP1PPP/R1BQK2R w KQkq - 2 6',
    playerColor: 'w',
    setupLastMove: { from: 'd8', to: 'e6' },
    bestMoveUci: 'd5c7',
    bestMoveSan: 'Nxc7+',
    acceptableMovesUci: ['d5c7'],
    theme: 'Knight Fork',
    difficulty: 'Beginner',
    eloTarget: '600–1200 ELO',
    prompt:
      'Black carelessly moved the Queen to e6. Spot the devastating Royal Family Fork for White!',
    explanation:
      'Nxc7+! simultaneously checks the King on e8, attacks the Queen on e6, and attacks the Rook on a8! Black must move the King and loses the Queen next move.',
    sourceLabel: 'Tactical Pattern: Royal Fork',
    createdAt: 1700000004,
  },
  {
    id: 'drill-back-rank-mate',
    // Classic back-rank checkmate with Rook sacrifice / direct strike:
    // Black has Kg8 behind f7,g7,h7 pawns, no luft! White has Re1 and Qc3? If Black has no rook on back rank:
    // FEN: 6k1/5ppp/1q2p3/3pP3/3P4/2Q2N2/5PPP/4R1K1 w - - 0 24 -> Re8# is checkmate! Wait let's make it a 2-move deflection back-rank mate so it's super satisfying!
    // Black has r5k1 / 5ppp / ... White has Qa4 (attacks a8) or Re8+ Rxe8 Rxe8#!
    fen: '3r2k1/5ppp/2q1p3/2p5/4P3/2P2Q2/5PPP/3R2K1 w - - 0 24',
    playerColor: 'w',
    bestMoveUci: 'd1d8',
    bestMoveSan: 'Rxd8+',
    acceptableMovesUci: ['d1d8'],
    theme: 'Back-Rank Weakness',
    difficulty: 'Beginner',
    eloTarget: '700–1250 ELO',
    prompt:
      'Black’s King is trapped behind its own f7-g7-h7 pawns and Black’s Queen on c6 is overloaded guarding d8! Finish the game.',
    explanation:
      'Rxd8+! wins on the spot — after 1...Qe8 (only legal block), 2.Rxe8# is checkmate! Always give your own king "luft" (h3 or g3) in rook endgames so this never happens to you.',
    sourceLabel: 'Tactical Pattern: Back-Rank Mate',
    createdAt: 1700000005,
  },
  {
    id: 'drill-exploit-absolute-pin',
    // Black knight on f6 is pinned to the Queen or King!
    // FEN: r2qk2r/ppp2ppp/2np1n2/4p1B1/2B1P1b1/2NP1N2/PPP2PPP/R2QK2R w KQkq - 2 7 -> Nd5! piles up on pinned f6 knight!
    fen: 'r2qkb1r/ppp2ppp/2np1n2/4p1B1/4P3/2NP1N2/PPP2PPP/R2QKB1R w KQkq - 0 6',
    playerColor: 'w',
    bestMoveUci: 'c3d5',
    bestMoveSan: 'Nd5',
    acceptableMovesUci: ['c3d5', 'd3d4'],
    theme: 'Pressure the Pinned Piece',
    difficulty: 'Intermediate',
    eloTarget: '1000–1500 ELO',
    prompt:
      'Golden Rule of Chess: "Don’t immediately trade a pinned piece — pile up more attackers on it!" Find White’s strongest positional-tactical jump.',
    explanation:
      'Nd5! puts a second attacker on the pinned f6 knight. Black cannot easily unpin without allowing Nxf6+ gxf6, shattering Black’s kingside pawn shield.',
    sourceLabel: 'Positional Rule: Pile on the Pin',
    createdAt: 1700000006,
  },
  {
    id: 'drill-greek-gift-bxh7',
    // Classic Greek Gift sacrifice!
    // White: Bd3, Nf3, Qd1, e5 pawn blocking f6! Black: Kg8, pawns f7, g7, h7, e6, d5, no Nf6 defender!
    // Verify: 1.Bxh7+ Kxh7 2.Ng5+ Kg8 3.Qh5 threatening Qh7#; if 2...Kg6 3.Qg4/h4!
    fen: 'r1bq1rk1/pppn1ppp/4p3/3pP3/3P4/3B1N2/PPP2PPP/R1BQK2R w KQ - 2 8',
    playerColor: 'w',
    setupLastMove: { from: 'f6', to: 'd7' },
    bestMoveUci: 'd3h7',
    bestMoveSan: 'Bxh7+',
    acceptableMovesUci: ['d3h7'],
    theme: 'Greek Gift Sacrifice',
    difficulty: 'Intermediate',
    eloTarget: '1200–1700 ELO',
    prompt:
      'Black retreated the f6 knight to d7, leaving h7 defended ONLY by the King while your e5 pawn blocks defenders! Unleash the classic attacking sacrifice.',
    explanation:
      'Bxh7+!! (The Greek Gift!) After 1...Kxh7 2.Ng5+ Kg8 (or 2...Kg6 3.h4!), 3.Qh5 threatens unstoppable checkmate on h7 and forces decisive material losses.',
    sourceLabel: 'Attacking Pattern: Greek Gift',
    createdAt: 1700000007,
  },
  {
    id: 'drill-discovered-check-win-queen',
    // White Bishop on b5, White Pawn/Knight on e5 blocking White Rook e1 to Ke8, and attacking Black Qd8?
    // Even cleaner: White Rook on d1 aligned with Black Queen on d7, and White Bishop on b5 can give discovered attack Bxc6+!
    // Look! White Rd1, Bb5; Black Qd7, Nc6, Ke8!
    // If White plays Bxc6!! -> attacks Qd7 with Rd1 AND captures Nc6! If ...Qxc6, Rd8+ or wait if Bb5xc6 isn't check, Black could move Qd7. Make Bb5 move WITH CHECK!
    // Put White Bishop on d4 blocking White Rd1 to Black Qd7, and Black King on g8 -> Bxh7+! Kxh7 Qxd7 wins the Queen cleanly!
    // Let's verify: White Queen on d1 or Rook on d1 + Queen behind? No, White Rd1 + Qd2? Even simpler: White Rd1, Bishop d3, Black Queen d7, Black King g8 with h7 pawn undefended!
    // Check: 1.Bxh7+! Kxh7 2.Qxd7 (or Rxd7) wins Black's Queen for a Bishop (+6 points)! Make sure Qd7 has no check when Kxh7.
    fen: 'r4rk1/pppq1ppp/2n1p3/3p4/3P4/3B1N2/PPPQ1PPP/3R2K1 w - - 0 14',
    playerColor: 'w',
    bestMoveUci: 'd3h7',
    bestMoveSan: 'Bxh7+',
    acceptableMovesUci: ['d3h7'],
    theme: 'Discovered Attack',
    difficulty: 'Intermediate',
    eloTarget: '1100–1600 ELO',
    prompt:
      'Notice the X-ray alignment down the d-file: your Rook & Queen sit directly behind your d3 Bishop, pointing straight at Black’s undefended Queen on d7!',
    explanation:
      'Bxh7+! clears the d-file WITH CHECK! Black is forced to respond to the check (1...Kxh7 or 1...Kh8), and 2.Qxd7 wins Black’s Queen cleanly.',
    sourceLabel: 'Tactical Pattern: Discovered Check',
    createdAt: 1700000008,
  },
  {
    id: 'drill-king-pawn-opposition',
    // Essential King + Pawn Endgame! White: Ke4, Pe3; Black: Ke6!
    //Wait: if White has Ke5, Pd4? No: classic Opposition!
    // White: Kd4, Pd3; Black: Kd6 -> if White plays e4? No:
    // White: Ke4, Pe3; Black: Ke7! White to move MUST take the opposition with Ke5! (NOT e4?? Ke6! draw!).
    // Let's double check K+P endgame theory!
    // White: Ke4, Pawn e3; Black: Ke7.
    // If White plays 1.Ke5! (seizing direct opposition WITH the pawn behind the King!), 1...Kf7 2.Kd6! or 1...Kd7 2.Kf6! — White reaches the 6th rank in front of the pawn and promotes by force!
    // Whereas if White carelessly pushes 1.e4??, Black plays 1...Ke6! seizing the opposition and holding a dead draw!
    fen: '8/4k3/8/8/4K3/4P3/8/8 w - - 0 1',
    playerColor: 'w',
    playedBadMoveSan: 'e4??',
    bestMoveUci: 'e4e5',
    bestMoveSan: 'Ke5',
    acceptableMovesUci: ['e4e5'],
    theme: 'Endgame Opposition',
    difficulty: 'Intermediate',
    eloTarget: '1000–1700 ELO',
    prompt:
      '80% of club players throw away this winning endgame by pushing 1.e4?? (allowing 1...Ke6! draw). Remember the #1 King + Pawn rule: King IN FRONT of the pawn!',
    explanation:
      '1.Ke5! takes direct opposition in front of your pawn and wins by force! Whether Black steps left (1...Kd7 2.Kf6!) or right (1...Kf7 2.Kd6!), you outflank Black’s King and escort the e-pawn to promotion.',
    sourceLabel: 'Endgame Mastery: Opposition',
    createdAt: 1700000009,
  },
  {
    id: 'drill-deflection-overload',
    // Black Queen on f6 guards BOTH Qxg7# and Rxe8+? Let's construct a crisp 100% tactical overload!
    // White: Qe4 (threatens Qxh7#), Re1; Black: Kg8, Rf8, Qf6? Wait Qf6 guards h8/g7.
    // Classic overload: Black Rf8 guards e8 AND f7! No, Black King g8, pawns g7, h7. Black Rook c8?
    // Look at this gem: White has Qh6 (threatening Qg7#), Re1! Black has Kg8, pawns f7, h7, Queen f6? No, Black has Rg8? If Black has Qf8 guarding g7 AND e8:
    // FEN: 4q1k1/5ppp/8/8/8/6Q1/5PPP/4R1K1 w - - 0 1 -> 1.Rxe8+ Qxe8 is guarded! Wait: put White Queen on e5? No:
    // White: Qc3 (eyes g7!), Re1! Black: Kg8, pawns f7, h7 (g7 missing!), Black Queen on f8 (sole defender of g7# AND sole defender of e8)!
    // Check!! FEN: 5qk1/5p1p/6p1/8/8/2Q5/5PPP/4R1K1 w - - 0 1
    // Wait: on g6 is a pawn, so Qc3 attacks f6/g7! If pawn is on g6, Qc3 eyes h8! Put White Bishop or Queen on f6? No, Queen on d4 eyes h8!
    // Check FEN: 5qk1/5p1p/6p1/8/3Q4/8/5PPP/4R1K1 w - - 0 1 -> 1.Qh8+ Kxh8 doesn't work without bishop. Add White Bishop on b2!!
    // WAIT A SECOND! White Bb2 + Qd4 battery on the a1-h8 diagonal! Black has Kg8, f7, g6, h7, and Black's f6 pawn is missing — Black Queen is on g7? No, Black Queen is on f6? Then Qxf6 wins. Put Black Knight on f6? No:
    // Classic deflection: Black Queen on e7 guards e8#? Check:
    // FEN: 6k1/4qppp/8/8/8/2Q5/5PPP/4R1K1 w - - 0 1 -> 1.Rxe7! wins the Queen immediately because if Black hadn't played that, wait Qe7 is just hanging! Put Qc7!
    // YES!! Black Queen on c7 guards c8 AND... wait White Rook on e1 threatens Re8#!! And Black Rook is on c8!!
    // CHECK THIS POSITION:
    // White: Qc3, Re1, Kg1, pawns f2, g2, h2.
    // Black: Rc8, Qd7 (guards e8!), Kg8, pawns f7, g7, h7!
    // Wait: if White plays 1.Qxc8+!! Qxc8 2.Re8+ Qxe8... wait Qd7 guards BOTH c8 and e8? No, Qd7 is on d7 so after 1.Qxc8+ Qxc8, Qc8 STILL guards e8!
    // What if Black Rook is on f8 and Black Queen is on d8? No! Put Black Rook on a8 and Black Queen on d8:
    // 1.Qxa8! Qxa8 2.Re8+ Qxe8... Qa8 doesn't guard e8! After 1.Qxa8 Qxa8, 2.Re8+ Qxe8 -> Black loses Rook + Queen for Queen + Rook (Wait: White gave Q for R, then R for Q = White won a FULL ROOK!!).
    // LET'S COUNT THAT!
    // Start: White has Q + R (14 pts). Black has Q + R (14 pts).
    // 1.Qxa8! (-Q +R -> White took Black's a8 Rook!). If Black recaptures 1...Qxa8, then 2.Re8+! Qxe8 isCHECKMATE!! Wait: Black has Kg8 and f7,g7,h7! After 1...Qxa8 2.Re8+ Qxe8 — Black has a Queen on e8, NOT mated, wait White has NO pieces left to take e8! Aha! Good thing we checked!! Add a SECOND White Rook on e2, OR put White's Bishop/Pawn guarding e8, OR just have 2.Re8# be checkmate because Qa8 CANNOT reach e8!!
    // WAIT A SECOND!!
    // Can a Queen on a8 reach e8?!
    // a8 -> b8 -> c8 -> d8 -> e8! YES, along the 8th rank!
    // Put a Black pawn or piece on c8/d7? Put a Black Bishop on c8!!
    // CHECK THIS:
    // Black: Ra8, Bc8 (blocks the 8th rank!!), Qd7 (guards a8? No, Qd7 doesn't guard a8, Qd6? Qa6? Qd8 guards a8 AND e8, wait Bc8 blocks d8-a8!).
    // What square guards BOTH e8 AND c6? d7!!
    // Look at Black Queen on d7:
    // - Black has Kg8, pawns f7, g7, h7 (back rank weak!).
    // - Black has Nc6 (undefended except by Qd7!).
    // - White has Qc3 (or Bb5) attacking Nc6, AND Re1 eyeing e8#!
    // CHECK EVERY VARIATION:
    // White: Re1, Qf3 (attacks c6), Kg1, pawns f2,g2,h2.
    // Black: Qd7 (sole defender of c6 AND sole defender of e8#!), Nc6, Kg8, pawns a6, b7, f7, g7, h7.
    // White plays 1.Qxc6!!
    // - If 1...Qxc6, 2.Re8+ Qxe8 (wait Qc6 doesn't guard e8! From c6, Queen attacks c-file, 6th rank, a8-h1 diagonal — NOT e8!! So 2.Re8# IS CHECKMATE!!).
    // - Therefore Black CANNOT recapture 1...Qxc6, and White wins a completely FREE Knight (+3) while keeping an overwhelming game!
    fen: '6k1/1p1q1ppp/p1n5/8/8/5Q2/5PPP/4R1K1 w - - 0 22',
    playerColor: 'w',
    bestMoveUci: 'f3c6',
    bestMoveSan: 'Qxc6',
    acceptableMovesUci: ['f3c6'],
    theme: 'Overloaded Defender',
    difficulty: 'Intermediate',
    eloTarget: '1100–1600 ELO',
    prompt:
      'Black’s Queen on d7 looks solid, defending both the c6 Knight and the e8 back-rank checkmate square. How do you exploit this overloaded defender?',
    explanation:
      'Qxc6! wins a clean Knight on the spot! Black’s Queen is overloaded: if 1...Qxc6??, then 2.Re8+ Qxe8 is IMPOSSIBLE because c6 doesn’t cover e8 — 2.Re8# is instant checkmate!',
    sourceLabel: 'Tactical Pattern: Overloaded Piece',
    createdAt: 1700000010,
  },
];

export interface SampleClubGame {
  id: string;
  title: string;
  subtitle: string;
  userColor: 'w' | 'b';
  eloLabel: string;
  pgn: string;
}

export const SAMPLE_CLUB_GAMES: SampleClubGame[] = [
  {
    id: 'sample-850-italian',
    title: 'Club Rapid: Italian Game Blunders & Tactics',
    subtitle: 'Play through a realistic ~900 ELO Chess.com Rapid game with early center tension and missed forks.',
    userColor: 'w',
    eloLabel: '~900 ELO',
    pgn: `[Event "Chess.com Live Rapid"]
[Site "Chess.com"]
[Date "2026.11.18"]
[White "You (Climber)"]
[Black "ClubOpponent91"]
[Result "0-1"]
[WhiteElo "895"]
[BlackElo "912"]
[TimeControl "600"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3 Nxe4 8. O-O Nxc3 9. bxc3 Bxc3 10. Qb3 Bxa1 11. Bxf7+ Kf8 12. Bg5 Ne7 13. Re1 d5 14. Bxe7+ Qxe7 15. Rxe7 Kxe7 16. Qxd5 Rd8 17. Qg5+ Kxf7 18. Qxd8 Bf5 19. Qxc7+ Kg8 20. Qxb7 Re8 21. Ng5 Re1# 0-1`,
  },
  {
    id: 'sample-1250-caro',
    title: 'Club Blitz: Caro-Kann Counterattack',
    subtitle: 'Review Black’s defense against an aggressive kingside push and find the missed knockout blows.',
    userColor: 'b',
    eloLabel: '~1250 ELO',
    pgn: `[Event "Chess.com Live Blitz"]
[Site "Chess.com"]
[Date "2026.11.24"]
[White "TacticalStorm"]
[Black "You (Climber)"]
[Result "1-0"]
[WhiteElo "1270"]
[BlackElo "1245"]
[TimeControl "300"]

1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. O-O Nc6 7. c3 Qb6 8. dxc5 Bxc5 9. b4 Be7 10. Be3 Qc7 11. Bd4 Nxd4 12. cxd4 Bxb4 13. Qa4+ Qc6 14. Qxb4 Ne7 15. Bb5 O-O 16. Bxc6 Nxc6 17. Qxb7 Rfc8 18. Nbd2 Rab8 19. Qa6 Rb6 20. Qxc8+ 1-0`,
  },
  {
    id: 'sample-1500-qg',
    title: 'Tournament Rapid: Queen’s Gambit Pin & Conversion',
    subtitle: 'High-instructional middlegame showing strong buildup, one critical inaccuracy, and endgame technique.',
    userColor: 'w',
    eloLabel: '~1520 ELO',
    pgn: `[Event "Chess.com Rapid Arena"]
[Site "Chess.com"]
[Date "2026.11.29"]
[White "You (Climber)"]
[Black "SolidPositional"]
[Result "1-0"]
[WhiteElo "1515"]
[BlackElo "1540"]
[TimeControl "600"]

1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O Nxc3 12. Rxc3 e5 13. dxe5 Nxe5 14. Nxe5 Qxe5 15. f4 Qe4 16. Bd3 Qxe3+ 17. Kh1 Bf5 18. Bxf5 Qb6 19. Bxh7+ Kxh7 20. Qh5+ Kg8 21. Rh3 f6 22. Qh7+ Kf7 23. Rd1 Rad8 24. Qh5+ Kg8 25. Rxd8 Rxd8 26. Qe2 Qd4 27. Qe6+ Kf8 28. Rh8# 1-0`,
  },
];
