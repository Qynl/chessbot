import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { CURATED_DRILLS } from '../data/puzzlesAndSamples';
import { winProbForSide } from '../lib/coachAnalyzer';
import { stockfishService } from '../lib/stockfishService';
import { soundManager } from '../lib/sound';
import { BOARD_THEMES, savePersonalMistakes } from '../lib/storage';
import type {
  BoardArrow,
  MistakeDrill,
  UserSettings,
  UserTrainingStats,
} from '../types/chess';

interface BlunderClinicViewProps {
  settings: UserSettings;
  stats: UserTrainingStats;
  onUpdateStats: (updater: (prev: UserTrainingStats) => UserTrainingStats) => void;
  personalMistakes: MistakeDrill[];
  onUpdatePersonalMistakes: (drills: MistakeDrill[]) => void;
  startInPersonalMode?: boolean;
}

export const BlunderClinicView: React.FC<BlunderClinicViewProps> = ({
  settings,
  stats,
  onUpdateStats,
  personalMistakes,
  onUpdatePersonalMistakes,
  startInPersonalMode = false,
}) => {
  const [deckMode, setDeckMode] = useState<'curated' | 'personal'>(
    startInPersonalMode && personalMistakes.length > 0 ? 'personal' : 'curated'
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [boardFen, setBoardFen] = useState<string>(CURATED_DRILLS[0].fen);
  const [status, setStatus] = useState<'solving' | 'correct' | 'wrong' | 'revealed'>(
    'solving'
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showPieceHint, setShowPieceHint] = useState(false);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (startInPersonalMode && personalMistakes.length > 0) {
      setDeckMode('personal');
      setSelectedIndex(0);
    }
  }, [startInPersonalMode, personalMistakes.length]);

  const activeDeck = deckMode === 'personal' ? personalMistakes : CURATED_DRILLS;
  const safeIndex =
    activeDeck.length > 0 ? Math.min(selectedIndex, activeDeck.length - 1) : 0;
  const currentDrill: MistakeDrill | null = activeDeck[safeIndex] || null;

  // Reset board whenever drill changes
  useEffect(() => {
    if (!currentDrill) return;
    setBoardFen(currentDrill.fen);
    setStatus('solving');
    setStatusMessage(null);
    setShowPieceHint(false);
  }, [currentDrill]);

  const handleMoveAttempt = (from: string, to: string, promotion?: string): boolean => {
    if (!currentDrill || status === 'correct' || status === 'revealed') return false;

    const test = new Chess(boardFen);
    let moveObj;
    try {
      moveObj = test.move({ from, to, promotion: promotion || undefined });
    } catch {
      return false;
    }
    if (!moveObj) return false;

    const uci = `${from}${to}${promotion || ''}`;
    const nextFen = test.fen();
    setBoardFen(nextFen);

    const acceptedList = currentDrill.acceptableMovesUci || [currentDrill.bestMoveUci];

    if (uci === currentDrill.bestMoveUci || acceptedList.includes(uci)) {
      soundManager.play('success');
      setStatus('correct');
      setStatusMessage(`Spot on! ${moveObj.san} is the winning continuation.`);
      if (!solvedIds.has(currentDrill.id)) {
        setSolvedIds((prev) => new Set(prev).add(currentDrill.id));
        onUpdateStats((prev) => {
          const nextStreak = prev.currentStreak + 1;
          return {
            ...prev,
            drillsSolved: prev.drillsSolved + 1,
            currentStreak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
          };
        });
      }
      return true;
    }

    // For personal mistakes where multiple winning moves might exist, double-check with Stockfish!
    if (currentDrill.difficulty === 'Personal Mistake') {
      (async () => {
        const [evBefore, evAfter] = await Promise.all([
          stockfishService.analyzePosition(currentDrill.fen, { depth: 9, multiPV: 1 }),
          stockfishService.analyzePosition(nextFen, { depth: 9, multiPV: 1 }),
        ]);
        const wpBest = winProbForSide(
          evBefore.evalWhiteCp,
          evBefore.mateWhite,
          currentDrill.playerColor
        );
        const wpPlayed = winProbForSide(
          evAfter.evalWhiteCp,
          evAfter.mateWhite,
          currentDrill.playerColor
        );
        if (wpBest - wpPlayed <= 4.5 && uci !== currentDrill.playedBadMoveUci) {
          soundManager.play('success');
          setStatus('correct');
          setStatusMessage(
            `Strong find! ${moveObj.san} is just as effective as ${currentDrill.bestMoveSan}!`
          );
          return;
        }
        soundManager.play('blunder');
        setStatus('wrong');
        setStatusMessage(
          `${moveObj.san} lets the advantage slip. Click Retry to spot the stronger move!`
        );
        onUpdateStats((prev) => ({ ...prev, currentStreak: 0 }));
      })();
      return true;
    }

    soundManager.play('blunder');
    setStatus('wrong');
    setStatusMessage(
      currentDrill.playedBadMoveSan &&
        moveObj.san === currentDrill.playedBadMoveSan.replace(/[?!]+/g, '')
        ? `Careful — ${moveObj.san} is the exact trap from real Chess.com games! Try again.`
        : `Not quite — ${moveObj.san} misses the cleanest continuation. Reset and try again!`
    );
    onUpdateStats((prev) => ({ ...prev, currentStreak: 0 }));
    return true;
  };

  const handleRetryCurrent = () => {
    if (!currentDrill) return;
    setBoardFen(currentDrill.fen);
    setStatus('solving');
    setStatusMessage(null);
  };

  const handleRevealSolution = () => {
    if (!currentDrill) return;
    setBoardFen(currentDrill.fen);
    setStatus('revealed');
    setStatusMessage(
      `Coach Solution: ${currentDrill.bestMoveSan} (${currentDrill.bestMoveUci.slice(
        0,
        2
      )} → ${currentDrill.bestMoveUci.slice(2, 4)})`
    );
  };

  const handleNextDrill = () => {
    if (activeDeck.length === 0) return;
    setSelectedIndex((idx) => (idx + 1) % activeDeck.length);
  };

  const handleDeletePersonalDrill = (id: string) => {
    const updated = personalMistakes.filter((d) => d.id !== id);
    savePersonalMistakes(updated);
    onUpdatePersonalMistakes(updated);
  };

  const arrows = useMemo(() => {
    const arr: BoardArrow[] = [];
    if (!currentDrill) return arr;
    if (status === 'revealed' || status === 'correct') {
      arr.push({
        from: currentDrill.bestMoveUci.slice(0, 2),
        to: currentDrill.bestMoveUci.slice(2, 4),
        color: 'emerald',
      });
    }
    if (
      status === 'solving' &&
      currentDrill.playedBadMoveUci &&
      currentDrill.playedBadMoveUci.length >= 4
    ) {
      arr.push({
        from: currentDrill.playedBadMoveUci.slice(0, 2),
        to: currentDrill.playedBadMoveUci.slice(2, 4),
        color: 'coral',
        opacity: 0.45,
      });
    }
    return arr;
  }, [currentDrill, status]);

  return (
    <div className="space-y-4">
      {/* Deck Mode Switcher & Streak Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#151a24] border border-white/10 rounded-2xl p-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDeckMode('curated');
              setSelectedIndex(0);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              deckMode === 'curated'
                ? 'bg-[#739552] text-white shadow'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            Rating-Climber Patterns ({CURATED_DRILLS.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setDeckMode('personal');
              setSelectedIndex(0);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              deckMode === 'personal'
                ? 'bg-[#739552] text-white shadow'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            <span>My Mistake Bank</span>
            <span className="px-1.5 py-0.5 rounded-full bg-black/30 text-[10px] font-mono">
              {personalMistakes.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
            <Flame className="w-3.5 h-3.5" />
            Streak: {stats.currentStreak}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
            <Award className="w-3.5 h-3.5" />
            Solved: {stats.drillsSolved}
          </div>
        </div>
      </div>

      {/* Empty Personal Bank State */}
      {deckMode === 'personal' && personalMistakes.length === 0 ? (
        <div className="max-w-xl mx-auto my-10 rounded-2xl bg-[#151a24] border border-white/10 p-8 text-center">
          <Sparkles className="w-8 h-8 text-[#a9d17b] mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">
            Your Personal Mistake Bank is Clean!
          </h3>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Play against the Coach Bot or import any completed Chess.com game in{' '}
            <strong className="text-slate-200">Game Review</strong> — every mistake you
            make is automatically turned into a custom puzzle right here!
          </p>
          <button
            type="button"
            onClick={() => setDeckMode('curated')}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-[#739552] hover:bg-[#83a95f] text-white transition cursor-pointer"
          >
            Practice Rating-Climber Patterns Instead
          </button>
        </div>
      ) : (
        currentDrill && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Board */}
            <div className="lg:col-span-7 max-w-[580px] w-full mx-auto space-y-2.5">
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#151a24] border border-white/10">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      currentDrill.playerColor === 'w'
                        ? 'bg-white ring-2 ring-white/40'
                        : 'bg-slate-900 ring-2 ring-slate-400'
                    }`}
                  />
                  <span className="text-xs font-bold text-white">
                    {currentDrill.playerColor === 'w'
                      ? 'White to Move'
                      : 'Black to Move'}{' '}
                    — Find the Best Continuation
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#a9d17b]">
                  #{safeIndex + 1} / {activeDeck.length}
                </span>
              </div>

              <ChessBoard
                fen={boardFen}
                flipped={currentDrill.playerColor === 'b'}
                interactive={status === 'solving'}
                allowedColor={currentDrill.playerColor}
                theme={BOARD_THEMES[settings.boardTheme]}
                lastMove={currentDrill.setupLastMove || null}
                arrows={arrows}
                highlightSquare={
                  showPieceHint ? currentDrill.bestMoveUci.slice(0, 2) : null
                }
                onMove={handleMoveAttempt}
              />
            </div>

            {/* Coach Drill Card & Pattern Selector */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="rounded-2xl bg-[#151a24] border border-white/10 p-5 shadow-lg space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#739552]/20 text-[#b4dc8b] border border-[#739552]/35">
                    {currentDrill.theme}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {currentDrill.eloTarget}
                  </span>
                </div>

                {currentDrill.playedBadMoveSan && (
                  <div className="px-3 py-2 rounded-xl bg-rose-500/12 border border-rose-500/25 text-xs text-rose-200">
                    Common / Past Mistake here:{' '}
                    <strong className="font-mono">
                      {currentDrill.playedBadMoveSan}
                    </strong>{' '}
                    (faint red arrow)
                  </div>
                )}

                <p className="text-sm text-slate-100 font-medium leading-relaxed">
                  {currentDrill.prompt}
                </p>

                {/* Feedback Banner */}
                {statusMessage && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
                      status === 'correct'
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                        : status === 'wrong'
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                        : 'bg-sky-500/15 border-sky-400/40 text-sky-100'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {status === 'correct' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      {status === 'wrong' && (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <span>{statusMessage}</span>
                    </div>
                    {(status === 'correct' || status === 'revealed') && (
                      <p className="text-slate-200 pt-1 border-t border-white/10">
                        {currentDrill.explanation}
                      </p>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  {status === 'solving' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowPieceHint(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition cursor-pointer"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        Piece Hint
                      </button>
                      <button
                        type="button"
                        onClick={handleRevealSolution}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-slate-300 border border-white/10 transition cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        Show Answer
                      </button>
                    </>
                  )}

                  {status === 'wrong' && (
                    <>
                      <button
                        type="button"
                        onClick={handleRetryCurrent}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retry Move
                      </button>
                      <button
                        type="button"
                        onClick={handleRevealSolution}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-slate-300 transition cursor-pointer"
                      >
                        Show Solution
                      </button>
                    </>
                  )}

                  {(status === 'correct' || status === 'revealed') && (
                    <button
                      type="button"
                      onClick={handleNextDrill}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#739552] hover:bg-[#84aa60] text-white shadow transition cursor-pointer"
                    >
                      Next Drill
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}

                  {deckMode === 'personal' && (
                    <button
                      type="button"
                      onClick={() => handleDeletePersonalDrill(currentDrill.id)}
                      title="Remove from Mistake Bank"
                      className="ml-auto p-2 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Drill List Navigator */}
              <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  {deckMode === 'curated'
                    ? 'Select Pattern to Practice'
                    : 'Saved Positions from Your Games'}
                </h4>
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {activeDeck.map((d, idx) => {
                    const isCurrent = idx === safeIndex;
                    const isDone = solvedIds.has(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 border transition cursor-pointer ${
                          isCurrent
                            ? 'bg-[#739552]/20 border-[#739552] text-white'
                            : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/6 text-slate-300'
                        }`}
                      >
                        <span className="truncate font-medium">
                          {idx + 1}. {d.theme} · {d.sourceLabel}
                        </span>
                        {isDone && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
