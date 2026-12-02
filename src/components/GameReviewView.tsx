import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardPaste,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { EvalBar } from './EvalBar';
import { MaterialStrip } from './MaterialStrip';
import { CLASSIFICATION_META, ClassificationPill } from './ClassificationBadge';
import { SAMPLE_CLUB_GAMES } from '../data/puzzlesAndSamples';
import { fetchChessComRecentGames } from '../lib/chessComApi';
import { cpToWinProbWhite, runFullGameReview } from '../lib/coachAnalyzer';
import { soundManager } from '../lib/sound';
import { BOARD_THEMES, addPersonalMistake } from '../lib/storage';
import type {
  BoardArrow,
  ChessComArchiveGame,
  MistakeDrill,
  MoveClassification,
  PlayerColor,
  ReviewedGame,
  UserSettings,
} from '../types/chess';

interface GameReviewViewProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onLaunchMistakeDrills: (drills: MistakeDrill[]) => void;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const GameReviewView: React.FC<GameReviewViewProps> = ({
  settings,
  onUpdateSettings,
  onLaunchMistakeDrills,
}) => {
  const [usernameInput, setUsernameInput] = useState(settings.lastChessComUser || '');
  const [fetchingGames, setFetchingGames] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [archiveGames, setArchiveGames] = useState<ChessComArchiveGame[]>([]);

  const [showPgnPaste, setShowPgnPaste] = useState(false);
  const [pgnInput, setPgnInput] = useState('');
  const [pgnUserColor, setPgnUserColor] = useState<PlayerColor>('w');

  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState<{ ply: number; total: number }>({
    ply: 0,
    total: 0,
  });
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [reviewedGame, setReviewedGame] = useState<ReviewedGame | null>(null);
  const [currentPly, setCurrentPly] = useState<number>(0); // 0 = starting position, 1..N = after move[ply-1]
  const [boardFlipped, setBoardFlipped] = useState(false);

  // Keyboard left/right navigation when reviewing a game
  useEffect(() => {
    if (!reviewedGame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentPly((p) => Math.min(reviewedGame.moves.length, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentPly((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reviewedGame]);

  const handleFetchChessCom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setFetchingGames(true);
    setFetchError(null);
    try {
      const games = await fetchChessComRecentGames(usernameInput, 14);
      setArchiveGames(games);
      onUpdateSettings({ lastChessComUser: usernameInput.trim() });
    } catch (err) {
      setFetchError(
        err instanceof Error ? err.message : 'Unable to fetch Chess.com games.'
      );
    } finally {
      setFetchingGames(false);
    }
  };

  const startReview = async (opts: {
    pgn: string;
    userColor?: PlayerColor;
    chessComUsername?: string;
  }) => {
    setAnalyzing(true);
    setReviewError(null);
    setProgress({ ply: 0, total: 1 });

    try {
      const result = await runFullGameReview({
        pgn: opts.pgn,
        userColor: opts.userColor,
        chessComUsername: opts.chessComUsername,
        onProgress: (ply, total) => setProgress({ ply, total }),
      });

      // Save extracted personal drills into Mistake Bank
      for (const drill of result.extractedDrills) {
        addPersonalMistake(drill);
      }

      setReviewedGame(result);
      setBoardFlipped(result.userColor === 'b');
      // Jump directly to first key mistake if one exists, otherwise ply 1
      const firstMistake = result.moves.find(
        (m) =>
          m.color === result.userColor &&
          (m.classification === 'blunder' || m.classification === 'mistake')
      );
      setCurrentPly(firstMistake ? firstMistake.ply : Math.min(1, result.moves.length));
      soundManager.play('success');
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Failed to analyze PGN game.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const activeMove = useMemo(() => {
    if (!reviewedGame || currentPly <= 0) return null;
    return reviewedGame.moves[currentPly - 1] || null;
  }, [currentPly, reviewedGame]);

  const currentFen = useMemo(() => {
    if (!reviewedGame) return START_FEN;
    if (currentPly <= 0) return reviewedGame.moves[0]?.fenBefore || START_FEN;
    return reviewedGame.moves[currentPly - 1]?.fenAfter || START_FEN;
  }, [currentPly, reviewedGame]);

  const currentEval = useMemo(() => {
    if (!activeMove) return { cp: 20, mate: null as number | null };
    return {
      cp: activeMove.evalWhiteAfter,
      mate: activeMove.mateWhiteAfter,
    };
  }, [activeMove]);

  const reviewArrows = useMemo(() => {
    const arr: BoardArrow[] = [];
    if (!activeMove) return arr;

    const isSuboptimal =
      activeMove.classification === 'blunder' ||
      activeMove.classification === 'mistake' ||
      activeMove.classification === 'inaccuracy';

    arr.push({
      from: activeMove.from,
      to: activeMove.to,
      color: isSuboptimal ? 'coral' : 'sky',
    });

    if (
      activeMove.bestMoveUci &&
      activeMove.bestMoveUci !== activeMove.uci &&
      activeMove.bestMoveUci.length >= 4
    ) {
      arr.push({
        from: activeMove.bestMoveUci.slice(0, 2),
        to: activeMove.bestMoveUci.slice(2, 4),
        color: 'emerald',
      });
    }
    return arr;
  }, [activeMove]);

  const jumpToNextKeyMove = () => {
    if (!reviewedGame) return;
    const next = reviewedGame.moves.find(
      (m) =>
        m.ply > currentPly &&
        m.color === reviewedGame.userColor &&
        (m.classification === 'blunder' ||
          m.classification === 'mistake' ||
          m.classification === 'inaccuracy')
    );
    if (next) {
      setCurrentPly(next.ply);
      soundManager.play('move');
    } else {
      const wrap = reviewedGame.moves.find(
        (m) =>
          m.color === reviewedGame.userColor &&
          (m.classification === 'blunder' ||
            m.classification === 'mistake' ||
            m.classification === 'inaccuracy')
      );
      if (wrap) {
        setCurrentPly(wrap.ply);
        soundManager.play('move');
      }
    }
  };

  // Classification counts for White & Black
  const classBreakdown = useMemo(() => {
    if (!reviewedGame) return null;
    const keys: MoveClassification[] = [
      'brilliant',
      'great',
      'best',
      'excellent',
      'good',
      'book',
      'inaccuracy',
      'mistake',
      'blunder',
    ];
    return keys
      .map((k) => ({
        key: k,
        w: reviewedGame.moves.filter((m) => m.color === 'w' && m.classification === k)
          .length,
        b: reviewedGame.moves.filter((m) => m.color === 'b' && m.classification === k)
          .length,
      }))
      .filter((row) => row.w > 0 || row.b > 0);
  }, [reviewedGame]);

  // If currently analyzing, show sleek progress screen
  if (analyzing) {
    const pct =
      progress.total > 0 ? Math.round((progress.ply / progress.total) * 100) : 5;
    return (
      <div className="max-w-xl mx-auto my-12 rounded-2xl bg-[#151a24] border border-white/10 p-8 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-[#739552]/20 border border-[#739552]/40 flex items-center justify-center mx-auto mb-4">
          <Loader2 className="w-6 h-6 text-[#a9d17b] animate-spin" />
        </div>
        <h2 className="text-lg font-bold text-white">
          Running Stockfish 18 NNUE Game Review...
        </h2>
        <p className="text-xs text-slate-400 mt-1.5">
          Evaluating position {progress.ply} of {progress.total} — grading accuracy,
          spotting missed tactics, and building your personal Mistake Drills.
        </p>
        <div className="mt-5 w-full h-2.5 rounded-full bg-white/8 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#739552] to-emerald-400 transition-all duration-200"
            style={{ width: `${Math.max(6, pct)}%` }}
          />
        </div>
        <div className="mt-2 text-xs font-mono text-[#a9d17b]">{pct}%</div>
      </div>
    );
  }

  // Import / Picker View when no game is loaded yet
  if (!reviewedGame) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Chess.com Public Archive Importer */}
        <div className="rounded-2xl bg-[#151a24] border border-white/10 p-5 sm:p-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#739552]/20 border border-[#739552]/35 text-[#b5dc8a] text-[11px] font-semibold mb-2">
                <Sparkles className="w-3 h-3" />
                100% Fair-Play Post-Game Analysis
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Import Your Completed Chess.com Games
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Enter any Chess.com username to fetch recent finished games, get full
                Stockfish 18 Accuracy &amp; Blunder grades, and turn your real mistakes
                into interactive board drills.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPgnPaste((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-slate-200 border border-white/10 transition cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              {showPgnPaste ? 'Hide PGN Paste' : 'Paste PGN Manually'}
            </button>
          </div>

          <form onSubmit={handleFetchChessCom} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Enter Chess.com username (e.g. hikaru, gothamchess, or yours)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0d1117] border border-white/15 focus:border-[#739552] focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={fetchingGames || !usernameInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#739552] hover:bg-[#83a95f] text-white disabled:opacity-45 transition cursor-pointer shrink-0"
            >
              {fetchingGames ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Fetch Recent Games
                </>
              )}
            </button>
          </form>

          {fetchError && (
            <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{fetchError}</span>
            </div>
          )}

          {reviewError && (
            <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{reviewError}</span>
            </div>
          )}

          {/* Optional Paste PGN Box */}
          {showPgnPaste && (
            <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
              <label className="block text-xs font-semibold text-slate-300">
                Paste any Chess.com / Lichess PGN:
              </label>
              <textarea
                rows={5}
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder="1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 ..."
                className="w-full p-3 rounded-xl bg-[#0d1117] border border-white/15 focus:border-[#739552] focus:outline-none text-xs font-mono text-slate-200"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Review from perspective:</span>
                  {(['w', 'b'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPgnUserColor(c)}
                      className={`px-3 py-1 rounded-lg font-semibold border cursor-pointer ${
                        pgnUserColor === c
                          ? 'bg-white text-slate-900 border-white'
                          : 'bg-white/5 text-slate-300 border-white/10'
                      }`}
                    >
                      {c === 'w' ? 'White' : 'Black'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!pgnInput.trim()}
                  onClick={() =>
                    startReview({ pgn: pgnInput, userColor: pgnUserColor })
                  }
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#739552] hover:bg-[#82a85e] text-white disabled:opacity-40 transition cursor-pointer"
                >
                  Run Stockfish Review
                </button>
              </div>
            </div>
          )}

          {/* Fetched Chess.com Games List */}
          {archiveGames.length > 0 && (
            <div className="mt-5 pt-4 border-t border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Recent Completed Games for {usernameInput.trim()} ({archiveGames.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {archiveGames.map((g) => {
                  const uLower = usernameInput.trim().toLowerCase();
                  const isWhite = g.white.username.toLowerCase() === uLower;
                  const me = isWhite ? g.white : g.black;
                  const opp = isWhite ? g.black : g.white;
                  const won = me.result === 'win';
                  const drew =
                    me.result === 'agreed' ||
                    me.result === 'repetition' ||
                    me.result === 'stalemate' ||
                    me.result === 'insufficient' ||
                    me.result === 'timevsinsufficient';

                  return (
                    <div
                      key={g.id}
                      className="p-3 rounded-xl bg-[#1a2130]/80 border border-white/8 hover:border-[#739552]/50 flex items-center justify-between gap-3 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              won
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : drew
                                ? 'bg-slate-500/20 text-slate-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {won ? 'Win' : drew ? 'Draw' : 'Loss'}
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            vs {opp.username} ({opp.rating})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                          <span className="capitalize">{g.timeClass}</span>
                          <span>·</span>
                          <span>Played as {isWhite ? 'White' : 'Black'}</span>
                          {g.endTime > 0 && (
                            <>
                              <span>·</span>
                              <span>
                                {new Date(g.endTime * 1000).toLocaleDateString()}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noreferrer"
                          title="View on Chess.com"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            startReview({
                              pgn: g.pgn,
                              chessComUsername: usernameInput.trim(),
                            })
                          }
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#739552] hover:bg-[#83a95f] text-white transition cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 1-Click Sample Games for Instant Demo */}
        <div className="rounded-2xl bg-[#151a24] border border-white/10 p-5 shadow-lg">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-white">
              Try an Instant Game Review (1-Click Sample Games)
            </h3>
            <p className="text-xs text-slate-400">
              See how EloCraft breaks down accuracy, turning points, and personal mistake
              drills right away:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {SAMPLE_CLUB_GAMES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() =>
                  startReview({ pgn: sample.pgn, userColor: sample.userColor })
                }
                className="text-left p-4 rounded-xl bg-[#1b2230]/75 hover:bg-[#222b3d] border border-white/8 hover:border-[#739552]/60 transition flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#739552]/20 text-[#b4db8b] text-[10px] font-mono font-bold mb-2">
                    {sample.eloLabel}
                  </span>
                  <h4 className="text-sm font-bold text-white group-hover:text-[#b4db8b] transition">
                    {sample.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {sample.subtitle}
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#9cc473] flex items-center gap-1">
                  Analyze with Stockfish 18
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active Game Review Studio
  const topSide: PlayerColor = boardFlipped ? 'w' : 'b';
  const bottomSide: PlayerColor = boardFlipped ? 'b' : 'w';

  return (
    <div className="space-y-4">
      {/* Top Bar to load a different game */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setReviewedGame(null)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 text-slate-200 border border-white/10 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Import Another Game
        </button>

        {reviewedGame.extractedDrills.length > 0 && (
          <button
            type="button"
            onClick={() => onLaunchMistakeDrills(reviewedGame.extractedDrills)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow transition cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" />
            Drill My {reviewedGame.extractedDrills.length} Mistake
            {reviewedGame.extractedDrills.length > 1 ? 's' : ''} Now
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Board + Step Controls */}
        <div className="lg:col-span-7 flex flex-col gap-2.5 max-w-[620px] w-full mx-auto">
          <MaterialStrip
            fen={currentFen}
            side={topSide}
            name={topSide === 'w' ? reviewedGame.whiteName : reviewedGame.blackName}
            subtitle={`Accuracy: ${
              topSide === 'w'
                ? reviewedGame.whiteAccuracy
                : reviewedGame.blackAccuracy
            }% · Est. Performance: ${
              topSide === 'w'
                ? reviewedGame.estimatedWhiteElo
                : reviewedGame.estimatedBlackElo
            }`}
            elo={topSide === 'w' ? reviewedGame.whiteRating : reviewedGame.blackRating}
          />

          <div className="flex items-stretch gap-2.5">
            <EvalBar
              evalWhiteCp={currentEval.cp}
              mateWhite={currentEval.mate}
              flipped={boardFlipped}
            />
            <div className="flex-1 min-w-0">
              <ChessBoard
                fen={currentFen}
                flipped={boardFlipped}
                interactive={false}
                theme={BOARD_THEMES[settings.boardTheme]}
                lastMove={
                  activeMove ? { from: activeMove.from, to: activeMove.to } : null
                }
                arrows={reviewArrows}
                badgeOnSquare={
                  activeMove
                    ? {
                        square: activeMove.to,
                        classification: activeMove.classification,
                      }
                    : null
                }
                onMove={() => false}
              />
            </div>
          </div>

          <MaterialStrip
            fen={currentFen}
            side={bottomSide}
            name={
              bottomSide === 'w' ? reviewedGame.whiteName : reviewedGame.blackName
            }
            subtitle={`Accuracy: ${
              bottomSide === 'w'
                ? reviewedGame.whiteAccuracy
                : reviewedGame.blackAccuracy
            }% · Est. Performance: ${
              bottomSide === 'w'
                ? reviewedGame.estimatedWhiteElo
                : reviewedGame.estimatedBlackElo
            }`}
            elo={
              bottomSide === 'w'
                ? reviewedGame.whiteRating
                : reviewedGame.blackRating
            }
          />

          {/* Replay Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#151a24] border border-white/10 rounded-xl p-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPly(0)}
                disabled={currentPly === 0}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-300 disabled:opacity-35 transition cursor-pointer"
                title="Start of game"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly((p) => Math.max(0, p - 1))}
                disabled={currentPly === 0}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-200 disabled:opacity-35 transition cursor-pointer"
                title="Previous move (←)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-mono text-slate-300">
                Ply {currentPly}/{reviewedGame.moves.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentPly((p) =>
                    Math.min(reviewedGame.moves.length, p + 1)
                  )
                }
                disabled={currentPly >= reviewedGame.moves.length}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-200 disabled:opacity-35 transition cursor-pointer"
                title="Next move (→)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly(reviewedGame.moves.length)}
                disabled={currentPly >= reviewedGame.moves.length}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-300 disabled:opacity-35 transition cursor-pointer"
                title="End of game"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={jumpToNextKeyMove}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/35 transition cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-rose-400" />
                Next Mistake
              </button>
              <button
                type="button"
                onClick={() => setBoardFlipped((f) => !f)}
                title="Flip board"
                className="p-2 rounded-lg hover:bg-white/10 text-slate-300 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Accuracy Summary, Eval Chart, Current Move Coach, Takeaways */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Accuracy & Performance Card */}
          <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Game Review Summary · {reviewedGame.openingName}
              </span>
              <span className="text-xs font-mono font-bold text-slate-300">
                {reviewedGame.result}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-center">
                <div className="text-[11px] text-slate-400 truncate">
                  ♔ {reviewedGame.whiteName}
                </div>
                <div className="text-2xl font-extrabold font-mono text-white mt-0.5">
                  {reviewedGame.whiteAccuracy}%
                </div>
                <div className="text-[11px] text-[#a9d17b] font-medium">
                  Est. {reviewedGame.estimatedWhiteElo} ELO
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-center">
                <div className="text-[11px] text-slate-400 truncate">
                  ♚ {reviewedGame.blackName}
                </div>
                <div className="text-2xl font-extrabold font-mono text-white mt-0.5">
                  {reviewedGame.blackAccuracy}%
                </div>
                <div className="text-[11px] text-[#a9d17b] font-medium">
                  Est. {reviewedGame.estimatedBlackElo} ELO
                </div>
              </div>
            </div>

            {/* Interactive SVG Evaluation Graph */}
            <div className="mt-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1 flex justify-between">
                <span>Advantage Timeline (Click to jump)</span>
                <span>Emerald arrow = Best · Coral = Mistake</span>
              </div>
              <div className="h-20 w-full rounded-xl bg-[#0e1219] border border-white/8 overflow-hidden relative">
                <svg
                  viewBox={`0 0 ${Math.max(10, reviewedGame.moves.length)} 100`}
                  preserveAspectRatio="none"
                  className="w-full h-full cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = (e.clientX - rect.left) / rect.width;
                    const targetPly = Math.max(
                      1,
                      Math.min(
                        reviewedGame.moves.length,
                        Math.round(ratio * reviewedGame.moves.length)
                      )
                    );
                    setCurrentPly(targetPly);
                  }}
                >
                  {/* Midline 50% */}
                  <line
                    x1={0}
                    y1={50}
                    x2={reviewedGame.moves.length}
                    y2={50}
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="0.8"
                  />
                  {/* White advantage polygon */}
                  <polygon
                    fill="rgba(235, 236, 208, 0.78)"
                    points={[
                      `0,100`,
                      `0,50`,
                      ...reviewedGame.moves.map((m, idx) => {
                        const wp = cpToWinProbWhite(
                          m.evalWhiteAfter,
                          m.mateWhiteAfter
                        );
                        const y = 100 - wp;
                        return `${idx + 1},${y.toFixed(1)}`;
                      }),
                      `${reviewedGame.moves.length},100`,
                    ].join(' ')}
                  />
                  {/* Current ply vertical cursor */}
                  {currentPly > 0 && (
                    <line
                      x1={currentPly}
                      y1={0}
                      x2={currentPly}
                      y2={100}
                      stroke="#739552"
                      strokeWidth="0.9"
                    />
                  )}
                </svg>
              </div>
            </div>

            {/* Move Classification Breakdown */}
            {classBreakdown && (
              <div className="mt-3 pt-3 border-t border-white/8 grid grid-cols-3 gap-y-1 text-xs">
                {classBreakdown.map((row) => {
                  const meta = CLASSIFICATION_META[row.key];
                  return (
                    <React.Fragment key={row.key}>
                      <span className="font-mono text-center text-slate-200">
                        {row.w}
                      </span>
                      <span
                        className={`text-center font-semibold ${meta.textClass}`}
                      >
                        {meta.symbol} {meta.label}
                      </span>
                      <span className="font-mono text-center text-slate-200">
                        {row.b}
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Current Move Analysis Card */}
          <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg">
            {activeMove ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-white">
                      {activeMove.moveNumber}
                      {activeMove.color === 'w' ? '.' : '...'} {activeMove.san}
                    </span>
                    <ClassificationPill classification={activeMove.classification} />
                  </div>
                  {activeMove.bestMoveSan &&
                    activeMove.bestMoveUci !== activeMove.uci && (
                      <span className="text-xs text-emerald-300 font-semibold">
                        Best: {activeMove.bestMoveSan}
                      </span>
                    )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeMove.explanation}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Use the arrow buttons (or keyboard ← / →) to step through moves!
              </p>
            )}
          </div>

          {/* Coach Key Takeaways */}
          <div className="rounded-2xl bg-[#151a24] border border-white/10 p-4 shadow-lg space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#a9d17b]">
              Coach’s Top 3 Takeaways
            </h3>
            <ul className="space-y-2">
              {reviewedGame.keyTakeaways.map((tip, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-300 leading-relaxed pl-3 border-l-2 border-[#739552]/60"
                >
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
