import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Swords,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { OPENING_COURSES } from '../data/openings';
import { soundManager } from '../lib/sound';
import { BOARD_THEMES } from '../lib/storage';
import type {
  BoardArrow,
  OpeningCourse,
  PlayerColor,
  UserSettings,
  UserTrainingStats,
} from '../types/chess';

interface OpeningLabViewProps {
  settings: UserSettings;
  stats: UserTrainingStats;
  onUpdateStats: (updater: (prev: UserTrainingStats) => UserTrainingStats) => void;
  onSparFromPosition: (pos: {
    fen: string;
    playerColor: PlayerColor;
    label: string;
  }) => void;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const OpeningLabView: React.FC<OpeningLabViewProps> = ({
  settings,
  stats,
  onUpdateStats,
  onSparFromPosition,
}) => {
  const [filterColor, setFilterColor] = useState<PlayerColor>('w');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    OPENING_COURSES[0].id
  );
  const [memoryTestMode, setMemoryTestMode] = useState(false);

  const [fen, setFen] = useState<string>(START_FEN);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [feedbackNote, setFeedbackNote] = useState<{
    type: 'info' | 'error' | 'done';
    text: string;
  } | null>(null);

  const filteredCourses = useMemo(
    () => OPENING_COURSES.filter((c) => c.forColor === filterColor),
    [filterColor]
  );

  const course: OpeningCourse = useMemo(
    () =>
      OPENING_COURSES.find((c) => c.id === selectedCourseId) ||
      filteredCourses[0] ||
      OPENING_COURSES[0],
    [filteredCourses, selectedCourseId]
  );

  const resetCourseRun = useCallback((targetCourse: OpeningCourse) => {
    setFen(START_FEN);
    setStepIndex(0);
    setLastMove(null);
    setFeedbackNote(null);
    // If training Black, White makes move 0 automatically!
    if (targetCourse.forColor === 'b' && targetCourse.steps.length > 0) {
      const first = targetCourse.steps[0];
      const c = new Chess();
      const m = c.move({
        from: first.uci.slice(0, 2),
        to: first.uci.slice(2, 4),
      });
      if (m) {
        setFen(c.fen());
        setStepIndex(1);
        setLastMove({ from: m.from, to: m.to });
        setFeedbackNote({
          type: 'info',
          text: `White opened 1.${first.san} — ${first.why}`,
        });
      }
    }
  }, []);

  useEffect(() => {
    resetCourseRun(course);
  }, [course, resetCourseRun]);

  const completed = stepIndex >= course.steps.length;
  const expectedStep = !completed ? course.steps[stepIndex] : null;

  const handleBoardMove = (from: string, to: string, promotion?: string): boolean => {
    if (completed || !expectedStep) return false;

    const uci = `${from}${to}${promotion || ''}`;
    const check = new Chess(fen);
    let moveObj;
    try {
      moveObj = check.move({ from, to, promotion: promotion || undefined });
    } catch {
      return false;
    }
    if (!moveObj) return false;

    if (uci !== expectedStep.uci) {
      soundManager.play('blunder');
      setFeedbackNote({
        type: 'error',
        text: `You tried ${moveObj.san}, which leaves the repertoire line. Play ${expectedStep.san} instead: ${expectedStep.why}`,
      });
      return false;
    }

    // Correct repertoire move!
    if (moveObj.flags.includes('k') || moveObj.flags.includes('q')) {
      soundManager.play('castle');
    } else if (moveObj.captured) {
      soundManager.play('capture');
    } else {
      soundManager.play('move');
    }

    const nextIdx = stepIndex + 1;
    const fenAfterUser = check.fen();
    setFen(fenAfterUser);
    setStepIndex(nextIdx);
    setLastMove({ from: moveObj.from, to: moveObj.to });

    if (nextIdx >= course.steps.length) {
      soundManager.play('success');
      setFeedbackNote({
        type: 'done',
        text: `Mastered! ${expectedStep.why} You completed the ${course.name} setup — ready to spar out the middlegame!`,
      });
      if (!stats.openingsMastered.includes(course.id)) {
        onUpdateStats((prev) => ({
          ...prev,
          openingsMastered: [...prev.openingsMastered, course.id],
        }));
      }
      return true;
    }

    setFeedbackNote({
      type: 'info',
      text: `Great (${moveObj.san}): ${expectedStep.why}`,
    });

    // Auto-play opponent's book reply after short natural delay
    const oppStep = course.steps[nextIdx];
    window.setTimeout(() => {
      const oppChess = new Chess(fenAfterUser);
      const oppMove = oppChess.move({
        from: oppStep.uci.slice(0, 2),
        to: oppStep.uci.slice(2, 4),
      });
      if (!oppMove) return;

      if (oppMove.flags.includes('k') || oppMove.flags.includes('q')) {
        soundManager.play('castle');
      } else if (oppMove.captured) {
        soundManager.play('capture');
      } else {
        soundManager.play('move');
      }

      const afterOppIdx = nextIdx + 1;
      setFen(oppChess.fen());
      setStepIndex(afterOppIdx);
      setLastMove({ from: oppMove.from, to: oppMove.to });

      if (afterOppIdx >= course.steps.length) {
        soundManager.play('success');
        setFeedbackNote({
          type: 'done',
          text: `Opponent played ${oppStep.san} (${oppStep.why}). Line complete — click "Spar vs. Bot from Here" to practice the middlegame!`,
        });
        if (!stats.openingsMastered.includes(course.id)) {
          onUpdateStats((prev) => ({
            ...prev,
            openingsMastered: [...prev.openingsMastered, course.id],
          }));
        }
      } else {
        setFeedbackNote({
          type: 'info',
          text: `Opponent played ${oppStep.san}: ${oppStep.why}`,
        });
      }
    }, 340);

    return true;
  };

  const arrows: BoardArrow[] = useMemo(() => {
    if (memoryTestMode || !expectedStep) return [];
    const chessNow = new Chess(fen);
    if (chessNow.turn() !== course.forColor) return [];
    return [
      {
        from: expectedStep.uci.slice(0, 2),
        to: expectedStep.uci.slice(2, 4),
        color: 'emerald',
      },
    ];
  }, [course.forColor, expectedStep, fen, memoryTestMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Board */}
      <div className="lg:col-span-7 max-w-[580px] w-full mx-auto space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#151a24] border border-white/10">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5 text-[#a9d17b]" />
              <span>
                {course.name} ({course.eco})
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Step {Math.min(stepIndex + 1, course.steps.length)} of{' '}
              {course.steps.length} · {course.recommendedElo}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMemoryTestMode((m) => !m)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              memoryTestMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
            }`}
          >
            {memoryTestMode ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Memory Test (No Arrows)
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Guided Mode (With Arrows)
              </>
            )}
          </button>
        </div>

        <ChessBoard
          fen={fen}
          flipped={course.forColor === 'b'}
          interactive={!completed}
          allowedColor={course.forColor}
          theme={BOARD_THEMES[settings.boardTheme]}
          lastMove={lastMove}
          arrows={arrows}
          onMove={handleBoardMove}
        />

        {/* Quick Actions Under Board */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => resetCourseRun(course)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-slate-200 border border-white/10 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart Line
          </button>

          <button
            type="button"
            onClick={() =>
              onSparFromPosition({
                fen,
                playerColor: course.forColor,
                label: `${course.name} (${course.eco})`,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#739552] hover:bg-[#84aa60] text-white shadow transition cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5" />
            Spar vs. Coach Bot from Here
          </button>
        </div>
      </div>

      {/* Right: Move Coach & Repertoire Picker */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* Current Step Coach Card */}
        <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg space-y-3">
          {!completed && expectedStep && (
            <div className="p-3 rounded-xl bg-[#739552]/15 border border-[#739552]/35">
              <div className="text-xs font-bold text-[#b8df90]">
                {memoryTestMode
                  ? 'Your Turn — Recall the Repertoire Move!'
                  : `Next Move: Play ${expectedStep.san}`}
              </div>
              {!memoryTestMode && (
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  <span className="font-semibold text-white">Why this move: </span>
                  {expectedStep.why}
                </p>
              )}
            </div>
          )}

          {feedbackNote && (
            <div
              className={`p-3 rounded-xl border text-xs leading-relaxed ${
                feedbackNote.type === 'error'
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-100'
                  : feedbackNote.type === 'done'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100 font-medium'
                  : 'bg-white/[0.04] border-white/10 text-slate-300'
              }`}
            >
              {feedbackNote.text}
            </div>
          )}

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Core Gameplan in {course.name}
            </h4>
            <ul className="space-y-1.5">
              {course.corePlan.map((plan, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-300 leading-relaxed pl-3 border-l-2 border-[#739552]/55"
                >
                  {plan}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Repertoire Selector */}
        <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Choose Repertoire
            </span>
            <div className="flex items-center gap-1 bg-[#0d1117] p-1 rounded-xl border border-white/8">
              <button
                type="button"
                onClick={() => {
                  setFilterColor('w');
                  const firstW = OPENING_COURSES.find((c) => c.forColor === 'w');
                  if (firstW) setSelectedCourseId(firstW.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterColor === 'w'
                    ? 'bg-white text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ♔ For White
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterColor('b');
                  const firstB = OPENING_COURSES.find((c) => c.forColor === 'b');
                  if (firstB) setSelectedCourseId(firstB.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterColor === 'b'
                    ? 'bg-white text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ♚ For Black
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {filteredCourses.map((c) => {
              const isSelected = c.id === course.id;
              const isMastered = stats.openingsMastered.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCourseId(c.id)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#739552]/20 border-[#739552] ring-1 ring-[#739552]/40'
                      : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{c.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/8 text-slate-300">
                        {c.difficulty}
                      </span>
                      {isMastered && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {c.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
