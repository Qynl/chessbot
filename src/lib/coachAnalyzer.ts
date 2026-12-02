import { Chess } from 'chess.js';
import { detectOpeningFromMoves, isExactBookPosition } from '../data/openings';
import { stockfishService } from './stockfishService';
import type {
  CoachFeedback,
  MistakeDrill,
  MoveClassification,
  PlayerColor,
  PositionEvaluation,
  ReviewedGame,
  ReviewedMove,
} from '../types/chess';

const PIECE_NAMES: Record<string, string> = {
  p: 'pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

const PIECE_VALUES_PTS: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export function cpToWinProbWhite(evalWhiteCp: number, mateWhite: number | null): number {
  if (mateWhite !== null) {
    return mateWhite > 0 ? 100 : 0;
  }
  const clamped = Math.max(-1500, Math.min(1500, evalWhiteCp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function winProbForSide(
  evalWhiteCp: number,
  mateWhite: number | null,
  side: PlayerColor
): number {
  const wpWhite = cpToWinProbWhite(evalWhiteCp, mateWhite);
  return side === 'w' ? wpWhite : 100 - wpWhite;
}

export function computeMoveAccuracy(winProbBefore: number, winProbAfter: number): number {
  const winDiff = Math.max(0, winProbBefore - winProbAfter);
  const raw = 103.1668 * Math.exp(-0.04354 * winDiff) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

export function formatEvalBadge(evalWhiteCp: number, mateWhite: number | null): string {
  if (mateWhite !== null) {
    return mateWhite > 0 ? `+M${Math.abs(mateWhite)}` : `-M${Math.abs(mateWhite)}`;
  }
  const pawns = evalWhiteCp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function uciToSan(fen: string, uci: string): string {
  if (!uci || uci.length < 4) return '';
  try {
    const chess = new Chess(fen);
    const m = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || undefined,
    });
    return m ? m.san : uci;
  } catch {
    return uci;
  }
}

export function pvUciToSanLine(fen: string, pvUci: string[], maxPlies = 5): string[] {
  const result: string[] = [];
  try {
    const chess = new Chess(fen);
    for (const uci of pvUci.slice(0, maxPlies)) {
      if (!uci || uci.length < 4) break;
      const m = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci[4] || undefined,
      });
      if (!m) break;
      result.push(m.san);
    }
  } catch {
    // ignore partial line failures
  }
  return result;
}

function classifyByWinDrop(
  winDrop: number,
  isExactBest: boolean,
  isOnlyGoodMove: boolean,
  isSacrificeBest: boolean,
  inBook: boolean
): MoveClassification {
  if (inBook && winDrop <= 5.5) return 'book';
  if (isExactBest && isSacrificeBest && winDrop <= 2) return 'brilliant';
  if (isExactBest && isOnlyGoodMove && winDrop <= 2) return 'great';
  if (isExactBest || winDrop <= 1.6) return 'best';
  if (winDrop <= 4.5) return 'excellent';
  if (winDrop <= 8.5) return 'good';
  if (winDrop <= 15.5) return 'inaccuracy';
  if (winDrop <= 26.5) return 'mistake';
  return 'blunder';
}

function detectSacrificeMove(fenBefore: string, uci: string): boolean {
  try {
    const chess = new Chess(fenBefore);
    const m = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || undefined,
    });
    if (!m) return false;
    const movedVal = PIECE_VALUES_PTS[m.piece] || 0;
    const capturedVal = m.captured ? PIECE_VALUES_PTS[m.captured] || 0 : 0;
    if (movedVal < 3 || capturedVal >= movedVal) return false;
    // Check if opponent can immediately capture the moved piece for net gain
    const oppReplies = chess.moves({ verbose: true });
    return oppReplies.some(
      (r) => r.to === m.to && (PIECE_VALUES_PTS[r.piece] || 0) <= movedVal
    );
  } catch {
    return false;
  }
}

export function analyzePlayerMove(params: {
  fenBefore: string;
  moveUci: string;
  sanHistoryAfterMove: string[];
  evalBefore: PositionEvaluation;
  fenAfter: string;
  evalAfter: PositionEvaluation;
}): CoachFeedback {
  const { fenBefore, moveUci, sanHistoryAfterMove, evalBefore, fenAfter, evalAfter } = params;

  const beforeChess = new Chess(fenBefore);
  const mover = beforeChess.turn() as PlayerColor;
  const moveObj = beforeChess.move({
    from: moveUci.slice(0, 2),
    to: moveUci.slice(2, 4),
    promotion: moveUci[4] || undefined,
  });

  const moveSan = moveObj ? moveObj.san : moveUci;
  const fullMoveNumber = Math.ceil(sanHistoryAfterMove.length / 2);

  const wpBefore = winProbForSide(evalBefore.evalWhiteCp, evalBefore.mateWhite, mover);
  const wpAfter = winProbForSide(evalAfter.evalWhiteCp, evalAfter.mateWhite, mover);
  const winDrop = Math.max(0, wpBefore - wpAfter);

  const sign = mover === 'w' ? 1 : -1;
  const cpLoss = Math.max(
    0,
    Math.round((evalBefore.evalWhiteCp - evalAfter.evalWhiteCp) * sign)
  );

  const isExactBest = moveUci === evalBefore.bestMoveUci;
  const bestMoveSan = uciToSan(fenBefore, evalBefore.bestMoveUci);

  // Check if best move was significantly ahead of 2nd candidate ("Great / Only Move")
  let isOnlyGoodMove = false;
  if (evalBefore.lines.length >= 2) {
    const wp1 = winProbForSide(
      evalBefore.lines[0].evalWhiteCp,
      evalBefore.lines[0].mateWhite,
      mover
    );
    const wp2 = winProbForSide(
      evalBefore.lines[1].evalWhiteCp,
      evalBefore.lines[1].mateWhite,
      mover
    );
    if (wp1 - wp2 >= 18 && wp1 >= 45) {
      isOnlyGoodMove = true;
    }
  }

  const bookEntry =
    sanHistoryAfterMove.length <= 18 ? isExactBookPosition(sanHistoryAfterMove) : null;
  const openingMatch = detectOpeningFromMoves(sanHistoryAfterMove);
  const isSacrificeBest = isExactBest && detectSacrificeMove(fenBefore, moveUci);

  const classification = classifyByWinDrop(
    winDrop,
    isExactBest,
    isOnlyGoodMove,
    isSacrificeBest,
    Boolean(bookEntry)
  );

  // Inspect opponent's strongest reply for tactical alerts
  let tacticalAlert: string | undefined;
  let positionalTip: string | undefined;
  const refutationLineSan =
    evalAfter.lines[0]?.pvUci ? pvUciToSanLine(fenAfter, evalAfter.lines[0].pvUci, 4) : [];

  const afterChess = new Chess(fenAfter);
  const oppBestUci = evalAfter.bestMoveUci;

  if (afterChess.isCheckmate()) {
    return {
      moveSan,
      moveUci,
      classification: 'best',
      headline: `Checkmate! ${moveSan} finishes the game cleanly.`,
      explanation: 'Spotless execution — you found the mating net and closed out the game.',
      winProbBefore: wpBefore,
      winProbAfter: 100,
      cpLoss: 0,
      openingName: openingMatch?.name,
      canRetry: false,
    };
  }

  // Check if move allowed forced checkmate against mover
  if (
    evalAfter.mateWhite !== null &&
    ((mover === 'w' && evalAfter.mateWhite < 0) ||
      (mover === 'b' && evalAfter.mateWhite > 0))
  ) {
    const mateIn = Math.abs(evalAfter.mateWhite);
    tacticalAlert = `Mate threat! Opponent now has forced checkmate in ${mateIn} starting with ${
      refutationLineSan[0] || oppBestUci
    }.`;
  } else if (oppBestUci && oppBestUci.length >= 4) {
    try {
      const oppMove = afterChess.move({
        from: oppBestUci.slice(0, 2),
        to: oppBestUci.slice(2, 4),
        promotion: oppBestUci[4] || undefined,
      });
      if (oppMove && oppMove.captured) {
        const capPts = PIECE_VALUES_PTS[oppMove.captured] || 1;
        const attPts = PIECE_VALUES_PTS[oppMove.piece] || 1;
        // Check if target square was undefended or profitable capture
        const canRecapture = afterChess
          .moves({ verbose: true })
          .some((r) => r.to === oppMove.to);
        if (
          (classification === 'blunder' ||
            classification === 'mistake' ||
            classification === 'inaccuracy') &&
          (!canRecapture || capPts > attPts)
        ) {
          const lostName = PIECE_NAMES[oppMove.captured] || 'piece';
          tacticalAlert = !canRecapture
            ? `Watch out: ${oppMove.san} captures your undefended ${lostName} on ${oppMove.to}!`
            : `Tactical shot: ${oppMove.san} wins your ${lostName} on ${oppMove.to} favorably.`;
        }
      }
    } catch {
      // ignore
    }
  }

  // Check if user missed a big tactical capture or forced mate
  if (
    !isExactBest &&
    (classification === 'blunder' ||
      classification === 'mistake' ||
      classification === 'inaccuracy')
  ) {
    if (
      evalBefore.mateWhite !== null &&
      ((mover === 'w' && evalBefore.mateWhite > 0) ||
        (mover === 'b' && evalBefore.mateWhite < 0))
    ) {
      tacticalAlert = `Missed checkmate! You had forced mate in ${Math.abs(
        evalBefore.mateWhite
      )} starting with ${bestMoveSan}.`;
    } else if (!tacticalAlert && evalBefore.bestMoveUci) {
      try {
        const testBest = new Chess(fenBefore);
        const bm = testBest.move({
          from: evalBefore.bestMoveUci.slice(0, 2),
          to: evalBefore.bestMoveUci.slice(2, 4),
          promotion: evalBefore.bestMoveUci[4] || undefined,
        });
        if (bm?.captured && (PIECE_VALUES_PTS[bm.captured] || 0) >= 3) {
          tacticalAlert = `Missed opportunity: ${bm.san} captured the ${
            PIECE_NAMES[bm.captured]
          } on ${bm.to} for a big advantage.`;
        }
      } catch {
        // ignore
      }
    }
  }

  // Positional & opening principle coaching
  if (moveObj) {
    if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
      positionalTip =
        'Castling tucks your King behind a pawn shield and connects your Rooks toward the center.';
    } else if (
      fullMoveNumber <= 6 &&
      moveObj.piece === 'q' &&
      classification !== 'best' &&
      classification !== 'book'
    ) {
      positionalTip =
        'Opening principle: Avoid bringing your Queen out too early — your opponent can gain free developing moves by attacking her with Knights and Bishops.';
    } else if (
      fullMoveNumber <= 8 &&
      (moveObj.piece === 'n' || moveObj.piece === 'b') &&
      ['c3', 'f3', 'c4', 'f4', 'b5', 'g5', 'e2', 'd3', 'c6', 'f6', 'c5', 'f5', 'b4', 'g4', 'e7', 'd6'].includes(
        moveObj.to
      )
    ) {
      positionalTip =
        'Clean piece development toward central squares builds natural tactical possibilities.';
    } else if (
      moveObj.piece === 'p' &&
      ['e4', 'd4', 'e5', 'd5'].includes(moveObj.to) &&
      fullMoveNumber <= 10
    ) {
      positionalTip = 'Fighting directly for the central squares gives your pieces maximum room.';
    } else if (moveObj.piece === 'r' && ['d1', 'e1', 'c1', 'd8', 'e8', 'c8'].includes(moveObj.to)) {
      positionalTip =
        'Centralizing your Rook onto an open or half-open file increases long-range pressure.';
    }
  }

  // Build crisp headline & explanation
  let headline = '';
  let explanation = '';

  switch (classification) {
    case 'book':
      headline = `Book Move — ${bookEntry?.name || openingMatch?.name || 'Mainline Theory'}`;
      explanation = `${moveSan} is standard grandmaster theory (${
        bookEntry?.eco || 'Opening Book'
      }), developing harmoniously while fighting for key central squares.`;
      break;
    case 'brilliant':
      headline = `Brilliant Move!! ${moveSan} sacrifices material with force!`;
      explanation = `Extraordinary calculation — offering material here keeps decisive initiative because capturing back runs into severe tactical punishment.`;
      break;
    case 'great':
      headline = `Great Find! ${moveSan} was the critical move in this position.`;
      explanation = `Every other candidate dropped significant ground here. Spotting ${moveSan} under pressure is high-level Chess.com play!`;
      break;
    case 'best':
      headline = `Best Move! ${moveSan} is Stockfish’s top choice.`;
      explanation =
        positionalTip ||
        `${moveSan} maximizes piece coordination and keeps maximum pressure on your opponent.`;
      break;
    case 'excellent':
      headline = `Excellent Move (${moveSan})`;
      explanation =
        positionalTip ||
        `Very strong practical choice — virtually identical in strength to the engine’s top line (${bestMoveSan}).`;
      break;
    case 'good':
      headline = `Solid Move (${moveSan})`;
      explanation = `Playable and healthy. ${
        !isExactBest && bestMoveSan
          ? `Stockfish slightly preferred ${bestMoveSan} for extra initiative.`
          : 'Maintains a steady position.'
      }`;
      break;
    case 'inaccuracy':
      headline = `Inaccuracy (${moveSan}?!) — ${bestMoveSan} was stronger`;
      explanation =
        tacticalAlert ||
        `${moveSan} lets some advantage slip. Playing ${bestMoveSan} instead kept tighter control of the position.`;
      break;
    case 'mistake':
      headline = `Mistake (${moveSan}?) — Better was ${bestMoveSan}`;
      explanation =
        tacticalAlert ||
        `${moveSan} gives your opponent strong counterplay (${
          refutationLineSan.length > 0 ? `e.g. ${refutationLineSan.join(' ')}` : 'allowing active targets'
        }). Consider ${bestMoveSan} instead!`;
      break;
    case 'blunder':
      headline = `Blunder (${moveSan}??) — ${bestMoveSan} kept you safe!`;
      explanation =
        tacticalAlert ||
        `${moveSan} seriously damages your position (${
          refutationLineSan.length > 0
            ? `allowing ${refutationLineSan.join(' ')}`
            : `losing ${Math.round(winDrop)}% win probability`
        }). Try taking this move back to spot ${bestMoveSan}!`;
      break;
  }

  const threatArrow =
    oppBestUci &&
    oppBestUci.length >= 4 &&
    (classification === 'blunder' ||
      classification === 'mistake' ||
      classification === 'inaccuracy')
      ? {
          from: oppBestUci.slice(0, 2),
          to: oppBestUci.slice(2, 4),
          color: 'coral' as const,
        }
      : undefined;

  const bestMoveArrow =
    !isExactBest && evalBefore.bestMoveUci && evalBefore.bestMoveUci.length >= 4
      ? {
          from: evalBefore.bestMoveUci.slice(0, 2),
          to: evalBefore.bestMoveUci.slice(2, 4),
          color: 'emerald' as const,
        }
      : undefined;

  return {
    moveSan,
    moveUci,
    classification,
    headline,
    explanation,
    tacticalAlert,
    positionalTip,
    bestMoveSan: !isExactBest ? bestMoveSan : undefined,
    bestMoveUci: !isExactBest ? evalBefore.bestMoveUci : undefined,
    refutationLineSan: refutationLineSan.length > 0 ? refutationLineSan : undefined,
    threatArrow,
    bestMoveArrow,
    winProbBefore: wpBefore,
    winProbAfter: wpAfter,
    cpLoss,
    openingName: openingMatch?.name,
    canRetry: classification === 'mistake' || classification === 'blunder',
  };
}

export interface ProgressiveHint {
  stage: 1 | 2 | 3;
  title: string;
  message: string;
  highlightSquare?: string;
  arrow?: { from: string; to: string; color: 'emerald' };
}

export function generateProgressiveHint(
  fen: string,
  evalPos: PositionEvaluation,
  stage: 1 | 2 | 3
): ProgressiveHint {
  const bestUci = evalPos.bestMoveUci;
  if (!bestUci || bestUci.length < 4) {
    return {
      stage,
      title: 'Coach Hint',
      message: 'Look for active central moves and make sure all your pieces are protected.',
    };
  }

  const chess = new Chess(fen);
  const from = bestUci.slice(0, 2);
  const to = bestUci.slice(2, 4);
  const moveObj = chess.move({ from, to, promotion: bestUci[4] || undefined });
  const pieceName = moveObj ? PIECE_NAMES[moveObj.piece] || 'piece' : 'piece';
  const san = moveObj ? moveObj.san : bestUci;
  const followUp = evalPos.lines[0]?.pvUci
    ? pvUciToSanLine(fen, evalPos.lines[0].pvUci, 4)
    : [san];

  if (stage === 1) {
    let concept = `Look closely at your ${pieceName}s — one of them can significantly improve your position.`;
    if (moveObj) {
      if (chess.isCheckmate()) {
        concept = 'Checkmate is on the board! Look for forcing checks against the enemy King.';
      } else if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
        concept = 'Think about King safety and activating your Rook at the same time.';
      } else if (moveObj.captured) {
        concept = `Scan for captures! There is a profitable target (${
          PIECE_NAMES[moveObj.captured] || 'material'
        }) available.`;
      } else if (san.includes('+')) {
        concept = 'Look for a forcing check that seizes the initiative!';
      }
    }
    return {
      stage: 1,
      title: 'Hint 1/3 — Concept Nudge',
      message: concept,
    };
  }

  if (stage === 2) {
    return {
      stage: 2,
      title: 'Hint 2/3 — Piece to Move',
      message: `Focus on your ${pieceName} on ${from.toUpperCase()} (highlighted on the board). Where is its strongest square?`,
      highlightSquare: from,
    };
  }

  return {
    stage: 3,
    title: `Hint 3/3 — Coach Recommendation: ${san}`,
    message: `Play ${san} (${from} → ${to}). Engine continuation: ${followUp.join(' ')}.`,
    highlightSquare: from,
    arrow: { from, to, color: 'emerald' },
  };
}

/**
 * Full Stockfish 18 Post-Game Review for Chess.com archived games or pasted PGNs.
 */
export async function runFullGameReview(params: {
  pgn: string;
  userColor?: PlayerColor;
  chessComUsername?: string;
  onProgress?: (currentPly: number, totalPlies: number) => void;
}): Promise<ReviewedGame> {
  const { pgn, onProgress, chessComUsername } = params;

  const game = new Chess();
  game.loadPgn(pgn.trim());

  const headers = game.header();
  const whiteName = headers.White || 'White';
  const blackName = headers.Black || 'Black';
  const whiteRating = headers.WhiteElo ? parseInt(headers.WhiteElo, 10) : undefined;
  const blackRating = headers.BlackElo ? parseInt(headers.BlackElo, 10) : undefined;
  const result = headers.Result || '*';
  const date = headers.Date || undefined;
  const event = headers.Event || 'Chess Game';

  let userColor: PlayerColor = params.userColor || 'w';
  if (chessComUsername) {
    const uLower = chessComUsername.trim().toLowerCase();
    if (blackName.toLowerCase() === uLower) userColor = 'b';
    else if (whiteName.toLowerCase() === uLower) userColor = 'w';
  }

  const verboseMoves = game.history({ verbose: true });
  if (verboseMoves.length === 0) {
    throw new Error('This PGN contains no moves to analyze.');
  }

  // Reconstruct FEN timeline from initial FEN (handles custom starting FEN headers too)
  const replay = headers.FEN ? new Chess(headers.FEN) : new Chess();
  const fens: string[] = [replay.fen()];
  for (const m of verboseMoves) {
    replay.move(m);
    fens.push(replay.fen());
  }

  // Evaluate every position along the game at fast tactical depth (depth 9, MultiPV 2)
  const totalPlies = verboseMoves.length;
  const posEvals: PositionEvaluation[] = [];

  for (let i = 0; i <= totalPlies; i++) {
    onProgress?.(i, totalPlies);
    const ev = await stockfishService.analyzePosition(fens[i], {
      depth: totalPlies > 70 ? 8 : 9,
      multiPV: 2,
    });
    posEvals.push(ev);
  }

  const reviewedMoves: ReviewedMove[] = [];
  const sanSoFar: string[] = [];
  const whiteAccs: number[] = [];
  const blackAccs: number[] = [];
  const extractedDrills: MistakeDrill[] = [];

  for (let i = 0; i < totalPlies; i++) {
    const m = verboseMoves[i];
    const uci = `${m.from}${m.to}${m.promotion || ''}`;
    sanSoFar.push(m.san);

    const evalBefore = posEvals[i];
    const evalAfter = posEvals[i + 1];

    const feedback = analyzePlayerMove({
      fenBefore: fens[i],
      moveUci: uci,
      sanHistoryAfterMove: [...sanSoFar],
      evalBefore,
      fenAfter: fens[i + 1],
      evalAfter,
    });

    const moveAcc =
      feedback.classification === 'book'
        ? 100
        : computeMoveAccuracy(feedback.winProbBefore, feedback.winProbAfter);

    if (m.color === 'w') whiteAccs.push(moveAcc);
    else blackAccs.push(moveAcc);

    const bestSan = uciToSan(fens[i], evalBefore.bestMoveUci);
    const winDrop = Math.max(0, feedback.winProbBefore - feedback.winProbAfter);

    reviewedMoves.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: m.color as PlayerColor,
      san: m.san,
      uci,
      from: m.from,
      to: m.to,
      fenBefore: fens[i],
      fenAfter: fens[i + 1],
      evalWhiteBefore: evalBefore.evalWhiteCp,
      evalWhiteAfter: evalAfter.evalWhiteCp,
      mateWhiteBefore: evalBefore.mateWhite,
      mateWhiteAfter: evalAfter.mateWhite,
      bestMoveUci: evalBefore.bestMoveUci,
      bestMoveSan: bestSan,
      classification: feedback.classification,
      winProbDrop: winDrop,
      moveAccuracy: moveAcc,
      explanation: feedback.explanation,
      tacticalAlert: feedback.tacticalAlert,
      openingName: feedback.openingName,
    });

    // Extract user's mistakes/blunders into interactive Mistake Drills!
    if (
      m.color === userColor &&
      (feedback.classification === 'blunder' || feedback.classification === 'mistake') &&
      evalBefore.bestMoveUci &&
      evalBefore.bestMoveUci !== uci
    ) {
      const prevMove = i > 0 ? verboseMoves[i - 1] : undefined;
      extractedDrills.push({
        id: `review-drill-${Date.now()}-${i}`,
        fen: fens[i],
        playerColor: userColor,
        setupLastMove: prevMove ? { from: prevMove.from, to: prevMove.to } : undefined,
        playedBadMoveSan: `${m.san}${feedback.classification === 'blunder' ? '??' : '?'}`,
        playedBadMoveUci: uci,
        bestMoveUci: evalBefore.bestMoveUci,
        bestMoveSan: bestSan,
        acceptableMovesUci: [evalBefore.bestMoveUci],
        theme:
          i < 16
            ? 'Opening Principle'
            : i > totalPlies - 14
            ? 'Endgame Technique'
            : 'Middlegame Tactics',
        difficulty: 'Personal Mistake',
        eloTarget: `${whiteName} vs ${blackName}`,
        prompt: `Move ${Math.floor(i / 2) + 1}: In the game you played ${m.san}, which lost ground. Find the stronger move Stockfish spotted!`,
        explanation: `${bestSan} was the best choice here. ${feedback.explanation}`,
        sourceLabel: `${whiteName} vs ${blackName}`,
        createdAt: Date.now() + i,
      });
    }
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 85 : arr.reduce((a, b) => a + b, 0) / arr.length;

  const whiteAccuracy = Math.round(avg(whiteAccs) * 10) / 10;
  const blackAccuracy = Math.round(avg(blackAccs) * 10) / 10;

  const estimateElo = (acc: number, baseRating?: number) => {
    const perfFromAcc = Math.round(450 + Math.pow(Math.max(30, acc - 20) / 80, 1.45) * 2050);
    if (baseRating && !Number.isNaN(baseRating)) {
      return Math.round(baseRating * 0.55 + perfFromAcc * 0.45);
    }
    return Math.min(2650, Math.max(400, perfFromAcc));
  };

  const fullOpening =
    detectOpeningFromMoves(verboseMoves.slice(0, 16).map((m) => m.san))?.name ||
    'Unclassified Opening';

  // Generate Top 3 Coach Takeaways tailored to userColor
  const userMoves = reviewedMoves.filter((m) => m.color === userColor);
  const blunders = userMoves.filter((m) => m.classification === 'blunder');
  const mistakes = userMoves.filter((m) => m.classification === 'mistake');
  const bestCount = userMoves.filter(
    (m) =>
      m.classification === 'best' ||
      m.classification === 'great' ||
      m.classification === 'brilliant' ||
      m.classification === 'book'
  ).length;

  const keyTakeaways: string[] = [];
  const userAcc = userColor === 'w' ? whiteAccuracy : blackAccuracy;

  keyTakeaways.push(
    `Overall Accuracy: ${userAcc}% — you played ${bestCount} Best/Book moves out of ${userMoves.length} turns in the ${fullOpening}.`
  );

  const worstMove = [...userMoves].sort((a, b) => b.winProbDrop - a.winProbDrop)[0];
  if (worstMove && worstMove.winProbDrop >= 10) {
    keyTakeaways.push(
      `Biggest Turning Point: Move ${worstMove.moveNumber} (${worstMove.san}) dropped ${Math.round(
        worstMove.winProbDrop
      )}% win probability — playing ${worstMove.bestMoveSan} instead kept control.`
    );
  } else {
    keyTakeaways.push(
      `Remarkably clean game! You avoided any game-losing swings above 10% win probability.`
    );
  }

  if (blunders.length + mistakes.length > 0) {
    keyTakeaways.push(
      `Action Plan: Drill your ${blunders.length + mistakes.length} extracted mistake${
        blunders.length + mistakes.length > 1 ? 's' : ''
      } right now so this exact pattern turns into free ELO next game!`
    );
  } else {
    keyTakeaways.push(
      `Next Step: Challenge a higher ELO bot persona (+200 ELO above your rating) to test this accuracy under heavier pressure.`
    );
  }

  return {
    whiteName,
    blackName,
    whiteRating,
    blackRating,
    result,
    date,
    event,
    openingName: fullOpening,
    userColor,
    whiteAccuracy,
    blackAccuracy,
    estimatedWhiteElo: estimateElo(whiteAccuracy, whiteRating),
    estimatedBlackElo: estimateElo(blackAccuracy, blackRating),
    moves: reviewedMoves,
    keyTakeaways,
    extractedDrills,
  };
}
