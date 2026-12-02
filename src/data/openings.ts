import type { OpeningCourse } from '../types/chess';

export interface OpeningBookEntry {
  moves: string;
  name: string;
  eco: string;
}

/**
 * Prefix-matched book lines (SAN space-separated) sorted longest-match-first at runtime
 * so Play Coach & Game Review accurately recognize standard opening theory.
 */
export const OPENING_BOOK_LINES: OpeningBookEntry[] = [
  { moves: 'e4', name: "King's Pawn Opening", eco: 'B00' },
  { moves: 'e4 e5', name: 'Open Game', eco: 'C20' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4', name: 'Italian Game', eco: 'C50' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5', name: 'Italian Game: Giuoco Piano', eco: 'C53' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4', name: 'Italian Game: Giuoco Piano Center Attack', eco: 'C54' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3', name: 'Italian Game: Giuoco Pianissimo', eco: 'C54' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6', name: 'Italian Game: Two Knights Defense', eco: 'C55' },
  { moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5', name: 'Two Knights Defense: Polerio Defense', eco: 'C58' },
  { moves: 'e4 e5 Nf3 Nc6 Bb5', name: 'Ruy Lopez (Spanish Game)', eco: 'C60' },
  { moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', name: 'Ruy Lopez: Morphy Defense', eco: 'C78' },
  { moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6', name: 'Ruy Lopez: Berlin Defense', eco: 'C65' },
  { moves: 'e4 e5 Nf3 Nc6 d4', name: 'Scotch Game', eco: 'C44' },
  { moves: 'e4 e5 Nf3 Nf6', name: "Petrov's Defense", eco: 'C42' },
  { moves: 'e4 e5 Nc3', name: 'Vienna Game', eco: 'C25' },
  { moves: 'e4 e5 Nc3 Nf6 f4', name: 'Vienna Gambit', eco: 'C29' },
  { moves: 'e4 e5 f4', name: "King's Gambit", eco: 'C30' },
  { moves: 'e4 c5', name: 'Sicilian Defense', eco: 'B20' },
  { moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', name: 'Open Sicilian', eco: 'B50' },
  { moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', name: 'Sicilian Defense: Najdorf Variation', eco: 'B90' },
  { moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', name: 'Sicilian Defense: Dragon Variation', eco: 'B70' },
  { moves: 'e4 c5 Nf3 Nc6', name: 'Sicilian Defense: Old Sicilian', eco: 'B30' },
  { moves: 'e4 c5 c3', name: 'Sicilian Defense: Alapin Variation', eco: 'B22' },
  { moves: 'e4 c6', name: 'Caro-Kann Defense', eco: 'B10' },
  { moves: 'e4 c6 d4 d5', name: 'Caro-Kann Defense: Main Line', eco: 'B12' },
  { moves: 'e4 c6 d4 d5 e5 Bf5', name: 'Caro-Kann Defense: Advance Variation', eco: 'B12' },
  { moves: 'e4 c6 d4 d5 exd5 cxd5', name: 'Caro-Kann Defense: Exchange Variation', eco: 'B13' },
  { moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', name: 'Caro-Kann Defense: Classical Variation', eco: 'B18' },
  { moves: 'e4 e6', name: 'French Defense', eco: 'C00' },
  { moves: 'e4 e6 d4 d5', name: 'French Defense: Normal Variation', eco: 'C00' },
  { moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3', name: 'French Defense: Advance Variation', eco: 'C02' },
  { moves: 'e4 e6 d4 d5 Nc3 Nf6', name: 'French Defense: Classical', eco: 'C11' },
  { moves: 'e4 d5', name: 'Scandinavian Defense', eco: 'B01' },
  { moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5', name: 'Scandinavian Defense: Main Line', eco: 'B01' },
  { moves: 'e4 d6 d4 Nf6 Nc3 g6', name: 'Pirc Defense', eco: 'B07' },
  { moves: 'd4', name: "Queen's Pawn Opening", eco: 'D00' },
  { moves: 'd4 d5 c4', name: "Queen's Gambit", eco: 'D06' },
  { moves: 'd4 d5 c4 e6', name: "Queen's Gambit Declined", eco: 'D30' },
  { moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5', name: "Queen's Gambit Declined: Orthodox", eco: 'D53' },
  { moves: 'd4 d5 c4 c6', name: 'Slav Defense', eco: 'D10' },
  { moves: 'd4 d5 c4 dxc4', name: "Queen's Gambit Accepted", eco: 'D20' },
  { moves: 'd4 d5 Bf4', name: 'London System', eco: 'D00' },
  { moves: 'd4 d5 Bf4 Nf6 e3', name: 'London System: Solid Setup', eco: 'D00' },
  { moves: 'd4 Nf6 Bf4', name: 'London System vs Indian', eco: 'A45' },
  { moves: 'd4 Nf6 c4 g6 Nc3 Bg7', name: "King's Indian Defense", eco: 'E60' },
  { moves: 'd4 Nf6 c4 e6 Nc3 Bb4', name: 'Nimzo-Indian Defense', eco: 'E20' },
  { moves: 'c4', name: 'English Opening', eco: 'A10' },
  { moves: 'Nf3', name: 'Réti Opening', eco: 'A04' },
];

export function detectOpeningFromMoves(sanMoves: string[]): OpeningBookEntry | null {
  if (sanMoves.length === 0) return null;
  const joined = sanMoves.join(' ');
  let bestMatch: OpeningBookEntry | null = null;
  for (const entry of OPENING_BOOK_LINES) {
    if (joined === entry.moves || joined.startsWith(entry.moves + ' ')) {
      if (!bestMatch || entry.moves.length > bestMatch.moves.length) {
        bestMatch = entry;
      }
    }
  }
  return bestMatch;
}

export function isExactBookPosition(sanMoves: string[]): OpeningBookEntry | null {
  if (sanMoves.length === 0) return null;
  const joined = sanMoves.join(' ');
  for (const entry of OPENING_BOOK_LINES) {
    if (entry.moves === joined || entry.moves.startsWith(joined + ' ')) {
      return entry;
    }
  }
  return null;
}

export const OPENING_COURSES: OpeningCourse[] = [
  {
    id: 'italian-giuoco',
    name: 'Italian Game: Giuoco Piano',
    eco: 'C54',
    forColor: 'w',
    difficulty: 'Essential',
    recommendedElo: '400–1600 ELO',
    tagline: 'Rapid development, fast castling, and direct pressure on Black’s f7 square and center.',
    corePlan: [
      'Control the center with e4 and build an ideal pawn duo with c3 + d4.',
      'Target the weak f7 pawn with your light-squared bishop on c4.',
      'Castle kingside early and bring your rook to e1.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'Stake a claim in the center and open diagonals for both your Queen and Bishop.' },
      { san: 'e5', uci: 'e7e5', why: 'Black mirrors central control and blocks e4-e5.' },
      { san: 'Nf3', uci: 'g1f3', why: 'Develop with tempo! Your knight attacks the undefended e5 pawn while preparing kingside castling.' },
      { san: 'Nc6', uci: 'b8c6', why: 'Black naturally defends e5 while developing a minor piece.' },
      { san: 'Bc4', uci: 'f1c4', why: 'Develops the bishop to its most active diagonal, eyeing f7—the weakest square around Black’s uncastled king.' },
      { san: 'Bc5', uci: 'f8c5', why: 'Black develops actively to c5 and prepares to castle.' },
      { san: 'c3', uci: 'c2c3', why: 'Prepares the powerful d2-d4 central strike so you can recapture on d4 with a pawn!' },
      { san: 'Nf6', uci: 'g8f6', why: 'Black counterattacks your e4 pawn while finishing kingside development.' },
      { san: 'd3', uci: 'd2d3', why: 'Solidifies e4 calmly (Giuoco Pianissimo), keeping a rock-solid structure before castling and maneuvering.' },
      { san: 'O-O', uci: 'e8g8', why: 'Black tucks the king safely away.' },
      { san: 'O-O', uci: 'e1g1', why: 'Your king is safe, your rook is ready for Re1, and you have a harmonious, blunder-resistant middlegame!' },
    ],
  },
  {
    id: 'london-system',
    name: 'The London System',
    eco: 'D00',
    forColor: 'w',
    difficulty: 'Essential',
    recommendedElo: '500–1800 ELO',
    tagline: 'A universal, ultra-reliable setup you can play against almost anything Black tries.',
    corePlan: [
      'Develop your dark-squared bishop to f4 BEFORE playing e3 so it isn’t locked inside.',
      'Build the pyramid pawn structure (c3, d4, e3) — rock-solid against central tactics.',
      'Plant a knight on e5 and launch a clean kingside attack.',
    ],
    steps: [
      { san: 'd4', uci: 'd2d4', why: 'Controls the center with a protected pawn — safer and less chaotic than 1.e4.' },
      { san: 'd5', uci: 'd7d5', why: 'Black contests the center directly.' },
      { san: 'Bf4', uci: 'c1f4', why: 'The signature London move: bring the bishop outside the pawn chain BEFORE playing e3!' },
      { san: 'Nf6', uci: 'g8f6', why: 'Black develops the knight and controls e4.' },
      { san: 'e3', uci: 'e2e3', why: 'Supports d4 and opens the diagonal for your f1-bishop.' },
      { san: 'c5', uci: 'c7c5', why: 'Black challenges your d4 centerpiece immediately.' },
      { san: 'c3', uci: 'c2c3', why: 'Completes the famous London Pyramid (c3-d4-e3)! If Black captures cxd4, you recapture exd4 keeping symmetry and open lines.' },
      { san: 'Nc6', uci: 'b8c6', why: 'Black increases pressure on d4.' },
      { san: 'Nd2', uci: 'b1d2', why: 'Develops without blocking your c3 pawn and supports both e4 and f3.' },
      { san: 'e6', uci: 'e7e6', why: 'Black opens the dark-squared bishop to prepare castling.' },
      { san: 'Ngf3', uci: 'g1f3', why: 'Both knights coordinate toward the powerhouse e5 outpost!' },
    ],
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit (Classical)",
    eco: 'D53',
    forColor: 'w',
    difficulty: 'Intermediate',
    recommendedElo: '900–2200 ELO',
    tagline: 'World champions’ favorite: pressure Black’s center from move 2 and squeeze for space.',
    corePlan: [
      'Offer the c4 wing pawn to deflect Black’s central d5 pawn (it’s not a real sacrifice — you win it right back if taken!).',
      'Develop Nc3, Nf3, and Bg5 to pin the f6 knight and pile pressure on d5.',
      'Use central space and open c-file for long-term positional dominance.',
    ],
    steps: [
      { san: 'd4', uci: 'd2d4', why: 'Occupies d4 and controls e5 and c5.' },
      { san: 'd5', uci: 'd7d5', why: 'Black stands firm in the center.' },
      { san: 'c4', uci: 'c2c4', why: 'The Queen’s Gambit! Attacks d5 from the flank. If 2...dxc4, e3 or Qa4+ easily regains the pawn with full central control.' },
      { san: 'e6', uci: 'e7e6', why: 'Queen’s Gambit Declined: Black reinforces d5 with a pawn.' },
      { san: 'Nc3', uci: 'b1c3', why: 'Adds more pressure onto d5 and fights for e4.' },
      { san: 'Nf6', uci: 'g8f6', why: 'Black defends d5 and prevents e4.' },
      { san: 'Bg5', uci: 'c1g5', why: 'Pins the defender of d5 against Black’s Queen!' },
      { san: 'Be7', uci: 'f8e7', why: 'Black breaks the pin calmly and prepares kingside castling.' },
      { san: 'e3', uci: 'e2e3', why: 'Now that your dark-squared bishop is already outside on g5, e3 solidly defends c4 and unlocks f1!' },
      { san: 'O-O', uci: 'e8g8', why: 'Black castles to safety.' },
      { san: 'Nf3', uci: 'g1f3', why: 'Natural development — next comes Bd3 and O-O with a rich, commanding position.' },
    ],
  },
  {
    id: 'vienna-game',
    name: 'Vienna Game & Gambit',
    eco: 'C29',
    forColor: 'w',
    difficulty: 'Tactical',
    recommendedElo: '800–1700 ELO',
    tagline: 'A lethal Chess.com climb weapon: improved King’s Gambit without early Queen check risks.',
    corePlan: [
      'Play Nc3 first to guard e4 and hold back Nf3 so your f-pawn is free to launch!',
      'Strike with f4 to undermine e5 and open the f-file right after castling.',
      'Punish greedy opponents who accept the gambit with e4-e5, kicking their knight backward.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'Classic central control.' },
      { san: 'e5', uci: 'e7e5', why: 'Black enters an open e4-e5 battle.' },
      { san: 'Nc3', uci: 'b1c3', why: 'The Vienna move! Defends e4 while keeping the f-pawn unblocked for a fast f2-f4.' },
      { san: 'Nf6', uci: 'g8f6', why: 'The most common Chess.com reply — Black develops naturally.' },
      { san: 'f4', uci: 'f2f4', why: 'The Vienna Gambit! Note that 3...exf4? is bad for Black because 4.e5! forces the f6 knight back to g8!' },
      { san: 'd5', uci: 'd7d5', why: 'Black’s only principled counterstrike in the center!' },
      { san: 'fxe5', uci: 'f4e5', why: 'Capture e5 with tempo on Black’s f6 knight.' },
      { san: 'Nxe4', uci: 'f6e4', why: 'Black jumps into the center to equalize activity.' },
      { san: 'Nf3', uci: 'g1f3', why: 'Prevents ...Qh4+ and develops cleanly toward castling and d3.' },
    ],
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez (Spanish Game)',
    eco: 'C78',
    forColor: 'w',
    difficulty: 'Intermediate',
    recommendedElo: '1100–2200 ELO',
    tagline: 'Timeless grandmaster chess: apply indirect pressure on e5 while castling fast.',
    corePlan: [
      'Pressure the c6 knight that guards Black’s e5 pawn.',
      'Castle on move 5 and use Re1 + c3 + d4 to take over the center.',
      'Keep your Spanish bishop alive on a4/b3 where it slices toward f7.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'Takes central space.' },
      { san: 'e5', uci: 'e7e5', why: 'Symmetrical answer.' },
      { san: 'Nf3', uci: 'g1f3', why: 'Attacks e5 and prepares fast kingside castling.' },
      { san: 'Nc6', uci: 'b8c6', why: 'Defends e5.' },
      { san: 'Bb5', uci: 'f1b5', why: 'The Ruy Lopez! Pressures the defender of e5 and clears the back rank to castle.' },
      { san: 'a6', uci: 'a7a6', why: 'Morphy’s Defense — asks your bishop its intentions immediately.' },
      { san: 'Ba4', uci: 'b5a4', why: 'Maintains the pin/pressure along the diagonal.' },
      { san: 'Nf6', uci: 'g8f6', why: 'Black develops and attacks your e4 pawn.' },
      { san: 'O-O', uci: 'e1g1', why: 'King safety first! Notice if 5...Nxe4, 6.Re1 or 6.d4 recovers the pawn effortlessly against an uncastled king.' },
      { san: 'Be7', uci: 'f8e7', why: 'Black prepares to castle and threatens ...Nxe4 for real now.' },
      { san: 'Re1', uci: 'f1e1', why: 'Defends e4 with your rook while freeing c3 + d4 next!' },
    ],
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defense',
    eco: 'B12',
    forColor: 'b',
    difficulty: 'Essential',
    recommendedElo: '600–2000 ELO',
    tagline: 'The cleanest, most blunder-proof defense against 1.e4 — with an active light-squared bishop!',
    corePlan: [
      'Support d7-d5 with c6 so you maintain a healthy central pawn.',
      'Unlike the French Defense, develop your light-squared bishop OUTSIDE the pawn chain to f5 before playing e6!',
      'Attack White’s pawn chain base (d4) with ...c5 and ...Nc6.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'White opens with the most popular move on Chess.com.' },
      { san: 'c6', uci: 'c7c6', why: 'The Caro-Kann! Quietly prepares ...d5 supported by a pawn.' },
      { san: 'd4', uci: 'd2d4', why: 'White grabs full central space.' },
      { san: 'd5', uci: 'd7d5', why: 'Immediately challenge e4 in the center!' },
      { san: 'e5', uci: 'e4e5', why: 'Advance Variation — White gains space and tries to cramp you.' },
      { san: 'Bf5', uci: 'c8f5', why: 'Key move! Get your light-squared bishop out to f5 BEFORE playing ...e6!' },
      { san: 'Nf3', uci: 'g1f3', why: 'White develops naturally.' },
      { san: 'e6', uci: 'e7e6', why: 'Now lock down the light squares safely and open the diagonal for your f8 bishop.' },
      { san: 'Be2', uci: 'f1e2', why: 'White prepares kingside castling.' },
      { san: 'c5', uci: 'c6c5', why: 'Strike at d4 — the base of White’s pawn chain! Black already has terrific counterplay.' },
    ],
  },
  {
    id: 'sicilian-dragon',
    name: 'Sicilian Defense: Dragon Setup',
    eco: 'B70',
    forColor: 'b',
    difficulty: 'Tactical',
    recommendedElo: '1000–2100 ELO',
    tagline: 'Play for the win as Black against 1.e4 with unbalanced structure and a laser-beam g7 bishop.',
    corePlan: [
      'Trade your flank c-pawn for White’s central d-pawn, giving you 2 central pawns vs 1.',
      'Fianchetto your dark-squared bishop on g7 where it breathes fire across the long diagonal.',
      'Generate heavy counterplay down the half-open c-file with ...Rc8 and ...Nc6.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'White opens 1.e4.' },
      { san: 'c5', uci: 'c7c5', why: 'The Sicilian! Fights for d4 from the flank and avoids symmetry.' },
      { san: 'Nf3', uci: 'g1f3', why: 'White prepares d2-d4.' },
      { san: 'd6', uci: 'd7d6', why: 'Controls e5 so White cannot push e4-e5 with tempo.' },
      { san: 'd4', uci: 'd2d4', why: 'White opens the center.' },
      { san: 'cxd4', uci: 'c5d4', why: 'Trade flank pawn for central pawn and open the c-file for your rook!' },
      { san: 'Nxd4', uci: 'f3d4', why: 'White centralizes the knight.' },
      { san: 'Nf6', uci: 'g8f6', why: 'Develops with tempo by attacking White’s undefended e4 pawn!' },
      { san: 'Nc3', uci: 'b1c3', why: 'White defends e4.' },
      { san: 'g6', uci: 'g7g6', why: 'The Dragon! Prepares ...Bg7 and ...O-O with an explosive, dynamic middlegame.' },
    ],
  },
  {
    id: 'scandinavian-main',
    name: 'Scandinavian Defense',
    eco: 'B01',
    forColor: 'b',
    difficulty: 'Essential',
    recommendedElo: '500–1500 ELO',
    tagline: 'Force the game onto YOUR turf on Move 1 — minimal memorization, crystal-clear structure.',
    corePlan: [
      'Eliminate White’s e4 pawn immediately on move 1 so White can’t play their favorite Italian/Vienna traps.',
      'Tuck the Queen safely to a5 (or d6/d8) and build an unbreakable c6 + e6 pawn wall.',
      'Develop Bf5/Bg4 before e6, castle, and pressure d4.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'White hopes for their favorite e4-e5 lines.' },
      { san: 'd5', uci: 'd7d5', why: 'Scandinavian! Forces White out of e4-e5 prep on Move 1.' },
      { san: 'exd5', uci: 'e4d5', why: 'White captures.' },
      { san: 'Qxd5', uci: 'd8d5', why: 'Recapture centrally — White must spend Nc3 to chase the Queen.' },
      { san: 'Nc3', uci: 'b1c3', why: 'White develops with tempo on the Queen.' },
      { san: 'Qa5', uci: 'd5a5', why: 'Safe outpost on a5 eyeing the c3 knight and a5-e1 diagonal.' },
      { san: 'd4', uci: 'd2d4', why: 'White claims the center.' },
      { san: 'Nf6', uci: 'g8f6', why: 'Develops cleanly and controls e4.' },
      { san: 'Nf3', uci: 'g1f3', why: 'White develops kingside.' },
      { san: 'Bf5', uci: 'c8f5', why: 'Develop the light-squared bishop actively before playing ...c6 and ...e6!' },
    ],
  },
  {
    id: 'kings-indian',
    name: "King's Indian Defense",
    eco: 'E60',
    forColor: 'b',
    difficulty: 'Intermediate',
    recommendedElo: '900–2100 ELO',
    tagline: 'Dynamic, aggressive counterattacking weapon against 1.d4, 1.c4, and the London.',
    corePlan: [
      'Allow White early central pawns while you castle rapidly behind a kingside fianchetto (...Nf6, ...g6, ...Bg7, ...O-O).',
      'Strike back at White’s center with ...e5 or ...c5 once your king is safe!',
      'Launch a classic kingside pawn storm when the center locks.',
    ],
    steps: [
      { san: 'd4', uci: 'd2d4', why: 'White opens with the Queen’s pawn.' },
      { san: 'Nf6', uci: 'g8f6', why: 'Flexible Indian move — stops 2.e4 immediately.' },
      { san: 'c4', uci: 'c2c4', why: 'White expands on the queenside.' },
      { san: 'g6', uci: 'g7g6', why: 'Prepares to fianchetto your dark-squared bishop onto g7.' },
      { san: 'Nc3', uci: 'b1c3', why: 'White prepares e2-e4.' },
      { san: 'Bg7', uci: 'f8g7', why: 'Your Dragon-like bishop controls the entire dark diagonal.' },
      { san: 'e4', uci: 'e2e4', why: 'White builds the big center.' },
      { san: 'd6', uci: 'd7d6', why: 'Prevents e4-e5 before castling and prepares your own ...e5 strike!' },
      { san: 'Nf3', uci: 'g1f3', why: 'White develops.' },
      { san: 'O-O', uci: 'e8g8', why: 'King is safe on move 5! Next comes ...e5 challenging White’s center head-on.' },
    ],
  },
  {
    id: 'french-defense',
    name: 'French Defense: Counterattack',
    eco: 'C02',
    forColor: 'b',
    difficulty: 'Intermediate',
    recommendedElo: '800–1900 ELO',
    tagline: 'Lure White’s center forward, then systematically dismantle d4 with ...c5, ...Nc6, and ...Qb6!',
    corePlan: [
      'Play 1...e6 and 2...d5 to challenge White’s center with pawn support.',
      'When White pushes e5, hammer the d4 base relentlessly with ...c5, ...Nc6, and ...Qb6.',
      'Trade off your passive c8 bishop via ...Bd7-b5 or activate on the queenside.',
    ],
    steps: [
      { san: 'e4', uci: 'e2e4', why: 'White opens 1.e4.' },
      { san: 'e6', uci: 'e7e6', why: 'The French Defense — prepares a supported ...d5 push.' },
      { san: 'd4', uci: 'd2d4', why: 'White takes the center.' },
      { san: 'd5', uci: 'd7d5', why: 'Attacks e4 immediately.' },
      { san: 'e5', uci: 'e4e5', why: 'White closes the center to gain space.' },
      { san: 'c5', uci: 'c7c5', why: 'Crucial! Never sit passively in the French — strike d4 right away!' },
      { san: 'c3', uci: 'c2c3', why: 'White reinforces d4.' },
      { san: 'Nc6', uci: 'b8c6', why: 'Pile a second attacker onto d4.' },
      { san: 'Nf3', uci: 'g1f3', why: 'White defends d4 again.' },
      { san: 'Qb6', uci: 'd8b6', why: 'Triple attack on d4 while eyeing b2 — White is already on the defensive!' },
    ],
  },
];
