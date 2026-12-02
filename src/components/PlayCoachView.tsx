import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeftRight,
  Brain,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  Lightbulb,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { EvalBar } from './EvalBar';
import { MaterialStrip } from './MaterialStrip';
import { ClassificationPill } from './ClassificationBadge';
import { BOT_PERSONAS } from '../data/personas';
import { detectOpeningFromMoves } from '../data/openings';
import {
  analyzePlayerMove,
  computeMoveAccuracy,
  generateProgressiveHint,
  type ProgressiveHint,
} from '../lib/coachAnalyzer';
import { stockfishService } from '../lib/stockfishService';
import { soundManager } from '../lib/sound';
import { BOARD_THEMES, addPersonalMistake } from '../lib/storage';
import type {
  BoardArrow,
  CoachFeedback,
  MistakeDrill,
  MoveRecord,
  PlayerColor,
  PositionEvaluation,
  UserSettings,
  UserTrainingStats,
} from '../types/chess';

interface PlayCoachViewProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  stats: UserTrainingStats;
  onUpdateStats: (updater: (prev: UserTrainingStats) => UserTrainingStats) => void;
  onMistakesUpdated: (drills: MistakeDrill[]) => void;
  initialSparPosition?: {
    fen: string;
    playerColor: PlayerColor;
    label: string;
  } | null;
  onConsumedInitialPosition?: () => void;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PlayCoachView: React.FC<PlayCoachViewProps> = ({
  settings,
  onUpdateSettings,
  stats,
  onUpdateStats,
  onMistakesUpdated,
  initialSparPosition,
  onConsumedInitialPosition,
}) => {
  const [playerColor, setPlayerColor] = useState<PlayerColor>('w');
  const [boardFlipped, setBoardFlipped] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('maya-850');
  const [useAdaptiveElo, setUseAdaptiveElo] = useState(false);
  const [customElo, setCustomElo] = useState<number>(850);
  const [startingFen, setStartingFen] = useState<string>(START_FEN);
  const [customStartLabel, setCustomStartLabel] = useState<string | null>(null);

  const [fen, setFen] = useState<string>(START_FEN);
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [evalState, setEvalState] = useState<{ cp: number; mate: number | null }>({
    cp: 20,
    mate: null,
  });

  const [latestFeedback, setLatestFeedback] = useState<CoachFeedback | null>(null);
  const [blunderHoldPending, setBlunderHoldPending] = useState<boolean>(false);
  const [hintState, setHintState] = useState<ProgressiveHint | null>(null);
  const [showBestArrowManual, setShowBestArrowManual] = useState(false);

  const [botThinking, setBotThinking] = useState(false);
  const [analyzingMove, setAnalyzingMove] = useState(false);
  const [resigned, setResigned] = useState(false);
  const [showSetupDrawer, setShowSetupDrawer] = useState(false);

  // Cache evaluation of current player-to-move position for ultra-fast move grading
  const cachedEvalRef = useRef<PositionEvaluation | null>(null);
  const gameSessionIdRef = useRef<number>(1);
  const moveListEndRef = useRef<HTMLDivElement | null>(null);

  const selectedPersona = useMemo(
    () => BOT_PERSONAS.find((p) => p.id === selectedPersonaId) || BOT_PERSONAS[1],
    [selectedPersonaId]
  );

  const activeBotElo = useAdaptiveElo ? stats.adaptiveElo : customElo;

  const chess = useMemo(() => new Chess(fen), [fen]);
  const isGameOver = resigned || chess.isGameOver();
  const currentTurn = chess.turn() as PlayerColor;

  // Scroll move list down automatically
  useEffect(() => {
    moveListEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [moveHistory.length]);

  // Pre-evaluate position whenever it's the player's turn
  useEffect(() => {
    if (isGameOver || currentTurn !== playerColor || blunderHoldPending) return;
    let cancelled = false;
    const targetFen = fen;

    stockfishService
      .analyzePosition(targetFen, { depth: 11, multiPV: 3 })
      .then((ev) => {
        if (cancelled) return;
        cachedEvalRef.current = ev;
        setEvalState({ cp: ev.evalWhiteCp, mate: ev.mateWhite });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [fen, currentTurn, playerColor, isGameOver, blunderHoldPending]);

  const startNewGame = useCallback(
    (opts?: {
      color?: PlayerColor | 'random';
      startFen?: string;
      startLabel?: string | null;
    }) => {
      gameSessionIdRef.current += 1;
      stockfishService.clearPendingQueue();

      const chosenColor: PlayerColor =
        opts?.color === 'random'
          ? Math.random() < 0.5
            ? 'w'
            : 'b'
          : opts?.color || playerColor;

      const nextFen = opts?.startFen || START_FEN;

      setPlayerColor(chosenColor);
      setBoardFlipped(chosenColor === 'b');
      setStartingFen(nextFen);
      setCustomStartLabel(opts?.startLabel ?? null);
      setFen(nextFen);
      setMoveHistory([]);
      setLatestFeedback(null);
      setBlunderHoldPending(false);
      setHintState(null);
      setShowBestArrowManual(false);
      setBotThinking(false);
      setAnalyzingMove(false);
      setResigned(false);
      setEvalState({ cp: 20, mate: null });
      cachedEvalRef.current = null;
    },
    [playerColor]
  );

  // Consume external position when launched from Opening Lab ("Spar from here")
  useEffect(() => {
    if (initialSparPosition) {
      startNewGame({
        color: initialSparPosition.playerColor,
        startFen: initialSparPosition.fen,
        startLabel: initialSparPosition.label,
      });
      onConsumedInitialPosition?.();
    }
  }, [initialSparPosition, onConsumedInitialPosition, startNewGame]);

  // Bot reply trigger whenever it's the bot's turn (and not paused by Blunder Guard)
  const triggerBotTurn = useCallback(
    async (fenForBot: string, sessionAtCall: number) => {
      const checkBoard = new Chess(fenForBot);
      if (checkBoard.isGameOver()) return;
      if (checkBoard.turn() === playerColor) return;

      setBotThinking(true);
      try {
        // Small natural pause so user can read their move feedback without visual jarring
        await new Promise((r) => setTimeout(r, 320));
        if (gameSessionIdRef.current !== sessionAtCall) return;

        const botUci = await stockfishService.getBotMove(fenForBot, activeBotElo);
        if (gameSessionIdRef.current !== sessionAtCall || !botUci) return;

        const botChess = new Chess(fenForBot);
        const evalWhiteBefore = evalState.cp;
        const moveObj = botChess.move({
          from: botUci.slice(0, 2),
          to: botUci.slice(2, 4),
          promotion: botUci[4] || undefined,
        });
        if (!moveObj) return;

        const nextFen = botChess.fen();

        // Play appropriate sound
        if (botChess.isGameOver()) {
          soundManager.play('gameEnd');
        } else if (botChess.inCheck()) {
          soundManager.play('check');
        } else if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
          soundManager.play('castle');
        } else if (moveObj.promotion) {
          soundManager.play('promote');
        } else if (moveObj.captured) {
          soundManager.play('capture');
        } else {
          soundManager.play('move');
        }

        const nextEv = await stockfishService.analyzePosition(nextFen, {
          depth: 10,
          multiPV: 3,
        });
        if (gameSessionIdRef.current !== sessionAtCall) return;

        cachedEvalRef.current = nextEv;
        setEvalState({ cp: nextEv.evalWhiteCp, mate: nextEv.mateWhite });
        setFen(nextFen);
        setMoveHistory((prev) => [
          ...prev,
          {
            ply: prev.length + 1,
            moveNumber: Math.floor(prev.length / 2) + 1,
            color: moveObj.color as PlayerColor,
            san: moveObj.san,
            uci: botUci,
            from: moveObj.from,
            to: moveObj.to,
            fenBefore: fenForBot,
            fenAfter: nextFen,
            evalWhiteBefore,
            evalWhiteAfter: nextEv.evalWhiteCp,
            mateWhiteAfter: nextEv.mateWhite,
          },
        ]);
      } finally {
        if (gameSessionIdRef.current === sessionAtCall) {
          setBotThinking(false);
        }
      }
    },
    [activeBotElo, evalState.cp, playerColor]
  );

  // Trigger bot's 1st move automatically when starting as Black (or custom FEN with bot to move)
  useEffect(() => {
    if (
      moveHistory.length === 0 &&
      !isGameOver &&
      currentTurn !== playerColor &&
      !botThinking &&
      !blunderHoldPending
    ) {
      triggerBotTurn(fen, gameSessionIdRef.current);
    }
  }, [
    moveHistory.length,
    isGameOver,
    currentTurn,
    playerColor,
    botThinking,
    blunderHoldPending,
    fen,
    triggerBotTurn,
  ]);

  // Record finished game stats once when game naturally ends
  const recordedEndRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isGameOver || moveHistory.length < 4) return;
    const sig = `${gameSessionIdRef.current}-${moveHistory.length}-${resigned}`;
    if (recordedEndRef.current === sig) return;
    recordedEndRef.current = sig;

    const playerWon =
      !resigned && chess.isCheckmate() && chess.turn() !== playerColor;
    const isDraw = !resigned && chess.isDraw();

    onUpdateStats((prev) => ({
      ...prev,
      gamesPlayed: prev.gamesPlayed + 1,
      adaptiveElo: useAdaptiveElo
        ? Math.max(
            400,
            Math.min(
              2600,
              prev.adaptiveElo + (playerWon ? 35 : isDraw ? 5 : -25)
            )
          )
        : prev.adaptiveElo,
    }));
  }, [
    chess,
    isGameOver,
    moveHistory.length,
    onUpdateStats,
    playerColor,
    resigned,
    useAdaptiveElo,
  ]);

  const handlePlayerMove = (from: string, to: string, promotion?: string): boolean => {
    if (isGameOver || botThinking || analyzingMove || blunderHoldPending) return false;
    if (currentTurn !== playerColor) return false;

    const testChess = new Chess(fen);
    let moveObj;
    try {
      moveObj = testChess.move({ from, to, promotion: promotion || undefined });
    } catch {
      return false;
    }
    if (!moveObj) return false;

    const fenBefore = fen;
    const fenAfter = testChess.fen();
    const moveUci = `${from}${to}${promotion || ''}`;
    const sessionNow = gameSessionIdRef.current;

    // Immediate crisp board update + sound!
    if (testChess.isGameOver()) {
      soundManager.play('gameEnd');
    } else if (testChess.inCheck()) {
      soundManager.play('check');
    } else if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
      soundManager.play('castle');
    } else if (moveObj.promotion) {
      soundManager.play('promote');
    } else if (moveObj.captured) {
      soundManager.play('capture');
    } else {
      soundManager.play('move');
    }

    setHintState(null);
    setShowBestArrowManual(false);
    setFen(fenAfter);
    setAnalyzingMove(true);

    const sanHistoryAfter = [...moveHistory.map((m) => m.san), moveObj.san];

    (async () => {
      try {
        const evalBefore =
          cachedEvalRef.current && cachedEvalRef.current.fen === fenBefore
            ? cachedEvalRef.current
            : await stockfishService.analyzePosition(fenBefore, {
                depth: 10,
                multiPV: 3,
              });

        const evalAfter = await stockfishService.analyzePosition(fenAfter, {
          depth: 10,
          multiPV: 3,
        });

        if (gameSessionIdRef.current !== sessionNow) return;

        const feedback = analyzePlayerMove({
          fenBefore,
          moveUci,
          sanHistoryAfterMove: sanHistoryAfter,
          evalBefore,
          fenAfter,
          evalAfter,
        });

        setEvalState({ cp: evalAfter.evalWhiteCp, mate: evalAfter.mateWhite });
        setLatestFeedback(feedback);

        const newRecord: MoveRecord = {
          ply: moveHistory.length + 1,
          moveNumber: Math.floor(moveHistory.length / 2) + 1,
          color: playerColor,
          san: moveObj.san,
          uci: moveUci,
          from,
          to,
          fenBefore,
          fenAfter,
          evalWhiteBefore: evalBefore.evalWhiteCp,
          evalWhiteAfter: evalAfter.evalWhiteCp,
          mateWhiteAfter: evalAfter.mateWhite,
          classification: feedback.classification,
          feedback,
        };

        setMoveHistory((prev) => [...prev, newRecord]);

        // Update training stats
        const foundStrong =
          feedback.classification === 'best' ||
          feedback.classification === 'great' ||
          feedback.classification === 'brilliant' ||
          feedback.classification === 'book';

        onUpdateStats((prev) => ({
          ...prev,
          movesEvaluated: prev.movesEvaluated + 1,
          bestMovesFound: prev.bestMovesFound + (foundStrong ? 1 : 0),
        }));

        // Save serious mistakes/blunders to user's Personal Mistake Bank automatically!
        if (
          (feedback.classification === 'blunder' ||
            feedback.classification === 'mistake') &&
          feedback.bestMoveUci &&
          feedback.bestMoveSan
        ) {
          const prevBotMove =
            moveHistory.length > 0 ? moveHistory[moveHistory.length - 1] : undefined;
          const updatedBank = addPersonalMistake({
            id: `spar-mistake-${Date.now()}`,
            fen: fenBefore,
            playerColor,
            setupLastMove: prevBotMove
              ? { from: prevBotMove.from, to: prevBotMove.to }
              : undefined,
            playedBadMoveSan: `${moveObj.san}${
              feedback.classification === 'blunder' ? '??' : '?'
            }`,
            playedBadMoveUci: moveUci,
            bestMoveUci: feedback.bestMoveUci,
            bestMoveSan: feedback.bestMoveSan,
            acceptableMovesUci: [feedback.bestMoveUci],
            theme:
              sanHistoryAfter.length <= 14
                ? 'Opening Mistake'
                : 'Sparring Tactical Miss',
            difficulty: 'Personal Mistake',
            eloTarget: `vs ${selectedPersona.name} (${activeBotElo})`,
            prompt: `In your sparring game vs ${selectedPersona.name}, you played ${moveObj.san}. Spot the stronger move Coach recommended!`,
            explanation: `${feedback.bestMoveSan} was best. ${feedback.explanation}`,
            sourceLabel: `Sparring vs ${selectedPersona.name}`,
            createdAt: Date.now(),
          });
          onMistakesUpdated(updatedBank);
        }

        setAnalyzingMove(false);

        // If Blunder Guard is ON and player made a Mistake or Blunder, pause before Bot punishes!
        if (
          settings.blunderGuard &&
          !testChess.isGameOver() &&
          (feedback.classification === 'blunder' ||
            feedback.classification === 'mistake')
        ) {
          soundManager.play('blunder');
          setBlunderHoldPending(true);
          return;
        }

        // Otherwise proceed smoothly to bot's turn
        await triggerBotTurn(fenAfter, sessionNow);
      } catch {
        setAnalyzingMove(false);
      }
    })();

    return true;
  };

  // Take back & retry last player move
  const handleRetryLastMove = () => {
    if (moveHistory.length === 0 || botThinking) return;
    gameSessionIdRef.current += 1;
    stockfishService.clearPendingQueue();

    const copy = [...moveHistory];
    // Pop until we undo the player's most recent move
    while (copy.length > 0) {
      const popped = copy.pop()!;
      if (popped.color === playerColor) {
        setFen(popped.fenBefore);
        setEvalState({ cp: popped.evalWhiteBefore, mate: null });
        break;
      }
    }

    if (copy.length === 0) {
      setFen(startingFen);
    }

    setMoveHistory(copy);
    setBlunderHoldPending(false);
    setLatestFeedback(null);
    setShowBestArrowManual(false);
    setHintState(null);

    onUpdateStats((prev) => ({
      ...prev,
      blundersRetried: prev.blundersRetried + 1,
    }));
  };

  const handlePlayAnywayAfterBlunder = () => {
    setBlunderHoldPending(false);
    setShowBestArrowManual(false);
    triggerBotTurn(fen, gameSessionIdRef.current);
  };

  const handleRequestHint = async () => {
    if (isGameOver || currentTurn !== playerColor || botThinking) return;
    const nextStage: 1 | 2 | 3 = !hintState
      ? 1
      : hintState.stage === 1
      ? 2
      : 3;

    const ev =
      cachedEvalRef.current && cachedEvalRef.current.fen === fen
        ? cachedEvalRef.current
        : await stockfishService.analyzePosition(fen, { depth: 11, multiPV: 3 });

    cachedEvalRef.current = ev;
    setHintState(generateProgressiveHint(fen, ev, nextStage));
  };

  // Compute active board arrows
  const boardArrows = useMemo(() => {
    const arr: BoardArrow[] = [];
    if (hintState?.arrow) {
      arr.push(hintState.arrow);
    }
    if (showBestArrowManual && latestFeedback?.bestMoveArrow) {
      arr.push(latestFeedback.bestMoveArrow);
    }
    if (settings.showThreatArrows && latestFeedback?.threatArrow) {
      arr.push(latestFeedback.threatArrow);
    }
    return arr;
  }, [hintState, latestFeedback, settings.showThreatArrows, showBestArrowManual]);

  const lastMove =
    moveHistory.length > 0
      ? {
          from: moveHistory[moveHistory.length - 1].from,
          to: moveHistory[moveHistory.length - 1].to,
        }
      : null;

  const latestPlayerMove = [...moveHistory]
    .reverse()
    .find((m) => m.color === playerColor);

  const badgeOnSquare =
    latestPlayerMove &&
    latestPlayerMove.classification &&
    moveHistory.length - moveHistory.indexOf(latestPlayerMove) <= 2
      ? {
          square: latestPlayerMove.to,
          classification: latestPlayerMove.classification,
        }
      : null;

  // Compute live session accuracy for the player
  const sessionAccuracy = useMemo(() => {
    const pMoves = moveHistory.filter((m) => m.color === playerColor && m.feedback);
    if (pMoves.length === 0) return null;
    const sum = pMoves.reduce((acc, m) => {
      if (m.classification === 'book') return acc + 100;
      return (
        acc +
        computeMoveAccuracy(m.feedback!.winProbBefore, m.feedback!.winProbAfter)
      );
    }, 0);
    return Math.round((sum / pMoves.length) * 10) / 10;
  }, [moveHistory, playerColor]);

  const currentOpening = useMemo(
    () => detectOpeningFromMoves(moveHistory.map((m) => m.san)),
    [moveHistory]
  );

  // Group moves into pairs for tournament notation table
  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; white?: MoveRecord; black?: MoveRecord }> = [];
    for (const m of moveHistory) {
      if (m.color === 'w') {
        pairs.push({ num: m.moveNumber, white: m });
      } else {
        const last = pairs[pairs.length - 1];
        if (last && !last.black) {
          last.black = m;
        } else {
          pairs.push({ num: m.moveNumber, black: m });
        }
      }
    }
    return pairs;
  }, [moveHistory]);

  const topSide: PlayerColor = boardFlipped ? 'w' : 'b';
  const bottomSide: PlayerColor = boardFlipped ? 'b' : 'w';

  const gameOverBanner = useMemo(() => {
    if (!isGameOver) return null;
    if (resigned) {
      return {
        title: `${selectedPersona.name} wins by resignation`,
        subtitle: 'Every tough game reveals patterns to sharpen. Review your moves or jump right back in!',
      };
    }
    if (chess.isCheckmate()) {
      const playerWon = chess.turn() !== playerColor;
      return playerWon
        ? {
            title: `Victory! You checkmated ${selectedPersona.name}!`,
            subtitle: `Clinical finish${
              sessionAccuracy ? ` at ${sessionAccuracy}% accuracy` : ''
            }. Ready to test the next ELO tier?`,
          }
        : {
            title: `Checkmate — ${selectedPersona.name} takes this round`,
            subtitle: 'Check your Personal Mistake Bank in Blunder Clinic to turn any slip-ups into free ELO!',
          };
    }
    return {
      title: 'Game Drawn',
      subtitle: chess.isStalemate()
        ? 'Stalemate — the side to move has no legal moves and is not in check.'
        : 'Draw by repetition, 50-move rule, or insufficient mating material.',
    };
  }, [chess, isGameOver, playerColor, resigned, selectedPersona.name, sessionAccuracy]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left / Center: Board Column */}
      <div className="lg:col-span-7 flex flex-col gap-2.5 max-w-[620px] w-full mx-auto">
        {/* Opponent / Top Strip */}
        <MaterialStrip
          fen={fen}
          side={topSide}
          name={topSide === playerColor ? 'You (Training)' : `${selectedPersona.name} · ${selectedPersona.title}`}
          subtitle={topSide === playerColor ? undefined : selectedPersona.chessComEquivalent}
          elo={topSide === playerColor ? undefined : activeBotElo}
          avatarEmoji={topSide === playerColor ? '🧠' : selectedPersona.avatarEmoji}
          isThinking={topSide !== playerColor && botThinking}
          isActiveTurn={!isGameOver && currentTurn === topSide}
        />

        {/* EvalBar + ChessBoard Row */}
        <div className="flex items-stretch gap-2.5">
          <EvalBar
            evalWhiteCp={evalState.cp}
            mateWhite={evalState.mate}
            flipped={boardFlipped}
            hiddenFocusMode={settings.focusHideEval}
          />
          <div className="flex-1 min-w-0">
            <ChessBoard
              fen={fen}
              flipped={boardFlipped}
              interactive={!isGameOver && !botThinking && !blunderHoldPending}
              allowedColor={playerColor}
              theme={BOARD_THEMES[settings.boardTheme]}
              lastMove={lastMove}
              arrows={boardArrows}
              highlightSquare={hintState?.highlightSquare || null}
              badgeOnSquare={badgeOnSquare}
              onMove={handlePlayerMove}
            />
          </div>
        </div>

        {/* Player / Bottom Strip */}
        <MaterialStrip
          fen={fen}
          side={bottomSide}
          name={
            bottomSide === playerColor
              ? `You${sessionAccuracy !== null ? ` · ${sessionAccuracy}% Accuracy` : ''}`
              : `${selectedPersona.name} · ${selectedPersona.title}`
          }
          subtitle={
            bottomSide === playerColor
              ? currentOpening
                ? `${currentOpening.eco} · ${currentOpening.name}`
                : customStartLabel || 'Drag or click pieces to play'
              : selectedPersona.chessComEquivalent
          }
          elo={bottomSide === playerColor ? undefined : activeBotElo}
          avatarEmoji={bottomSide === playerColor ? '🧠' : selectedPersona.avatarEmoji}
          isThinking={bottomSide !== playerColor && botThinking}
          isActiveTurn={!isGameOver && currentTurn === bottomSide}
        />

        {/* Quick Board Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={isGameOver || currentTurn !== playerColor || botThinking || blunderHoldPending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {!hintState
                ? 'Ask Coach Hint'
                : hintState.stage < 3
                ? `Next Hint (${hintState.stage}/3)`
                : 'Best Move Shown'}
            </button>

            <button
              type="button"
              onClick={handleRetryLastMove}
              disabled={moveHistory.length === 0 || botThinking}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/6 hover:bg-white/12 text-slate-200 border border-white/10 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Takeback
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBoardFlipped((f) => !f)}
              title="Flip Board"
              className="p-2 rounded-lg bg-white/6 hover:bg-white/12 text-slate-300 border border-white/10 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ focusHideEval: !settings.focusHideEval })
              }
              title="Toggle Focus Mode (hide Eval Bar to simulate real Chess.com games)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                settings.focusHideEval
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  : 'bg-white/6 hover:bg-white/12 text-slate-300 border-white/10'
              }`}
            >
              {settings.focusHideEval ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Focus</span>
            </button>

            {!isGameOver && moveHistory.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  soundManager.play('gameEnd');
                  setResigned(true);
                }}
                title="Resign current sparring game"
                className="p-2 rounded-lg bg-white/6 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 transition cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSetupDrawer((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#739552] hover:bg-[#82a85e] text-white shadow-sm transition cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              {showSetupDrawer ? 'Close Setup' : 'Bot & Setup'}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live Coach & Opponent Controls */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* Collapsible Opponent & Sparring Setup Card */}
        {(showSetupDrawer || moveHistory.length === 0) && (
          <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#9cc473]" />
                  Choose Your Sparring Coach
                </h2>
                <p className="text-xs text-slate-400">
                  Calibrated to real Chess.com ELO playstyles (400–2800)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUseAdaptiveElo((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  useAdaptiveElo
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
              >
                {useAdaptiveElo
                  ? `Auto-ELO: ${stats.adaptiveElo}`
                  : 'Auto-Adjust ELO'}
              </button>
            </div>

            {/* 6 Persona Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              {BOT_PERSONAS.map((persona) => {
                const active = !useAdaptiveElo && selectedPersonaId === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => {
                      setUseAdaptiveElo(false);
                      setSelectedPersonaId(persona.id);
                      setCustomElo(persona.elo);
                    }}
                    className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-[#739552]/20 border-[#739552] ring-1 ring-[#739552]/50'
                        : 'bg-[#1b2230]/70 hover:bg-[#1f2838] border-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-base">{persona.avatarEmoji}</span>
                      <span className="text-[11px] font-mono font-bold text-[#a9d17b]">
                        {persona.elo}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-100 truncate">
                      {persona.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {persona.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Fine-tune ELO Slider */}
            {!useAdaptiveElo && (
              <div className="mb-3 px-1">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400">Fine-Tune Bot Strength</span>
                  <span className="font-mono font-bold text-white">{customElo} ELO</span>
                </div>
                <input
                  type="range"
                  min={400}
                  max={2800}
                  step={50}
                  value={customElo}
                  onChange={(e) => setCustomElo(Number(e.target.value))}
                  className="w-full accent-[#739552] cursor-pointer"
                />
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  {selectedPersona.styleSummary}
                </p>
              </div>
            )}

            {/* Color Selection & Start Game */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Play as:</span>
                {(
                  [
                    { label: 'White', val: 'w' as const },
                    { label: 'Random', val: 'random' as const },
                    { label: 'Black', val: 'b' as const },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => {
                      startNewGame({ color: opt.val, startFen: START_FEN, startLabel: null });
                      setShowSetupDrawer(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      opt.val === playerColor && moveHistory.length === 0
                        ? 'bg-white text-slate-900 border-white'
                        : 'bg-white/8 hover:bg-white/15 text-slate-200 border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {moveHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    startNewGame({ color: playerColor, startFen: START_FEN, startLabel: null });
                    setShowSetupDrawer(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#739552] hover:bg-[#84aa60] text-white transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Restart Fresh
                </button>
              )}
            </div>
          </div>
        )}

        {/* Game Over Summary Card */}
        {gameOverBanner && (
          <div className="rounded-2xl bg-gradient-to-br from-[#1b2432] to-[#141923] border border-[#739552]/50 p-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#739552]/20 border border-[#739552]/40 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-[#a9d17b]" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-white">{gameOverBanner.title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {gameOverBanner.subtitle}
                </p>
                {sessionAccuracy !== null && (
                  <div className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/30 border border-white/10 text-xs">
                    <span className="text-slate-400">Your Accuracy:</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {sessionAccuracy}%
                    </span>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      startNewGame({
                        color: playerColor === 'w' ? 'b' : 'w',
                        startFen: START_FEN,
                        startLabel: null,
                      })
                    }
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#739552] hover:bg-[#82a85e] text-white transition cursor-pointer"
                  >
                    Rematch (Switch Colors)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      startNewGame({ color: playerColor, startFen: START_FEN, startLabel: null })
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 transition cursor-pointer"
                  >
                    Play Again as {playerColor === 'w' ? 'White' : 'Black'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Live Coach Feedback Card */}
        <div
          className={`rounded-2xl border p-4 shadow-lg transition-colors ${
            blunderHoldPending
              ? 'bg-rose-950/35 border-rose-500/50'
              : 'bg-[#151a24] border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#739552]/20 border border-[#739552]/40 flex items-center justify-center">
                <Brain className="w-4 h-4 text-[#a9d17b]" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Live Coach Feedback
              </span>
            </div>

            {/* Blunder Guard Toggle */}
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ blunderGuard: !settings.blunderGuard })
              }
              title="When enabled, Coach pauses right when you play a Mistake or Blunder so you can retry and build good habits!"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                settings.blunderGuard
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                  : 'bg-white/5 text-slate-400 border-white/10'
              }`}
            >
              <ShieldAlert className="w-3 h-3" />
              Blunder Guard: {settings.blunderGuard ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Progressive Hint Banner if active */}
          {hintState && (
            <div className="mb-3 p-3 rounded-xl bg-emerald-500/12 border border-emerald-400/30">
              <div className="text-xs font-bold text-emerald-300 mb-0.5">
                {hintState.title}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{hintState.message}</p>
            </div>
          )}

          {analyzingMove ? (
            <div className="py-4 text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#9cc473] animate-ping" />
              Stockfish 18 is evaluating your move...
            </div>
          ) : latestFeedback ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ClassificationPill classification={latestFeedback.classification} />
                {latestFeedback.openingName && (
                  <span className="text-[11px] text-slate-400 truncate">
                    {latestFeedback.openingName}
                  </span>
                )}
              </div>

              <h3 className="text-sm font-bold text-white leading-snug">
                {latestFeedback.headline}
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed">
                {latestFeedback.explanation}
              </p>

              {latestFeedback.positionalTip &&
                latestFeedback.positionalTip !== latestFeedback.explanation && (
                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/8 text-xs text-slate-300">
                    <span className="font-semibold text-[#a9d17b]">Coach Tip: </span>
                    {latestFeedback.positionalTip}
                  </div>
                )}

              {/* Blunder Guard Intervention Controls */}
              {blunderHoldPending ? (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRetryLastMove}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Take Back &amp; Try Again
                  </button>

                  {latestFeedback.bestMoveArrow && (
                    <button
                      type="button"
                      onClick={() => setShowBestArrowManual((v) => !v)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 transition cursor-pointer"
                    >
                      {showBestArrowManual
                        ? 'Hide Best Arrow'
                        : `Show ${latestFeedback.bestMoveSan} Arrow`}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePlayAnywayAfterBlunder}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/8 transition cursor-pointer"
                  >
                    Play Anyway
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                latestFeedback.bestMoveArrow && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBestArrowManual((v) => !v)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/8 hover:bg-white/14 text-slate-200 border border-white/10 transition cursor-pointer"
                    >
                      {showBestArrowManual
                        ? 'Hide Recommended Arrow'
                        : `Highlight ${latestFeedback.bestMoveSan} on Board`}
                    </button>
                    {latestFeedback.canRetry && (
                      <button
                        type="button"
                        onClick={handleRetryLastMove}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer"
                      >
                        ↺ Retry Move
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                Make your move on the board! Every move you play is graded with{' '}
                <span className="text-white font-semibold">Stockfish 18 NNUE</span> and
                explained in plain English.
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#9cc473] shrink-0" />
                <span>
                  Any mistake you make is automatically saved to your Mistake Bank for
                  targeted practice!
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Move History Card */}
        <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Move List {currentOpening ? `· ${currentOpening.name}` : ''}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showThreatArrows}
                onChange={(e) =>
                  onUpdateSettings({ showThreatArrows: e.target.checked })
                }
                className="accent-[#739552] rounded"
              />
              Threat Radar Arrows
            </label>
          </div>

          {movePairs.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No moves played yet — make a move on the board to begin!
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto pr-1 space-y-1">
              {movePairs.map((pair) => (
                <div
                  key={pair.num}
                  className="grid grid-cols-12 items-center text-xs py-1 px-2 rounded-lg odd:bg-white/[0.025]"
                >
                  <span className="col-span-2 font-mono text-slate-500">{pair.num}.</span>
                  <div className="col-span-5 flex items-center gap-1.5 font-medium text-slate-200">
                    <span>{pair.white?.san || '...'}</span>
                    {pair.white?.classification && (
                      <ClassificationPill
                        classification={pair.white.classification}
                        compact
                      />
                    )}
                  </div>
                  <div className="col-span-5 flex items-center gap-1.5 font-medium text-slate-200">
                    <span>{pair.black?.san || ''}</span>
                    {pair.black?.classification && (
                      <ClassificationPill
                        classification={pair.black.classification}
                        compact
                      />
                    )}
                  </div>
                </div>
              ))}
              <div ref={moveListEndRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
