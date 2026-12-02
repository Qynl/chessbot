import { Chess } from 'chess.js';
import type { EngineLine, PlayerColor, PositionEvaluation } from '../types/chess';

interface QueuedTask<T> {
  run: () => Promise<T>;
  resolve: (val: T) => void;
  reject: (err: unknown) => void;
}

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

/**
 * Fallback static + 2-ply tactical evaluator in case Web Worker / WASM fails to load.
 */
function fallbackEvaluateWhiteCp(chess: Chess): { cp: number; mate: number | null } {
  if (chess.isCheckmate()) {
    return {
      cp: chess.turn() === 'w' ? -10000 : 10000,
      mate: chess.turn() === 'w' ? -1 : 1,
    };
  }
  if (chess.isDraw()) {
    return { cp: 0, mate: null };
  }
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const base = PIECE_VALUES[sq.type] || 0;
      const centerBonus = (r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 12 : 0) + (r >= 3 && r <= 4 && c >= 3 && c <= 4 ? 14 : 0);
      const val = base + (sq.type !== 'k' ? centerBonus : 0);
      score += sq.color === 'w' ? val : -val;
    }
  }
  return { cp: score, mate: null };
}

function fallbackAnalyze(fen: string): PositionEvaluation {
  const chess = new Chess(fen);
  const turn = chess.turn() as PlayerColor;
  const moves = chess.moves({ verbose: true });

  if (moves.length === 0) {
    const base = fallbackEvaluateWhiteCp(chess);
    return {
      fen,
      turn,
      evalWhiteCp: base.cp,
      mateWhite: base.mate,
      bestMoveUci: '',
      lines: [],
      depth: 2,
    };
  }

  const scored = moves.map((m) => {
    const uci = `${m.from}${m.to}${m.promotion || ''}`;
    chess.move(m);
    // Look 1 reply ahead
    const oppMoves = chess.moves({ verbose: true });
    let worstForMover = fallbackEvaluateWhiteCp(chess);
    if (oppMoves.length > 0 && !chess.isGameOver()) {
      let bestOppScore = turn === 'w' ? Infinity : -Infinity;
      for (const reply of oppMoves.slice(0, 18)) {
        chess.move(reply);
        const ev = fallbackEvaluateWhiteCp(chess);
        chess.undo();
        if (turn === 'w' && ev.cp < bestOppScore) {
          bestOppScore = ev.cp;
          worstForMover = ev;
        } else if (turn === 'b' && ev.cp > bestOppScore) {
          bestOppScore = ev.cp;
          worstForMover = ev;
        }
      }
    }
    chess.undo();
    return { uci, cp: worstForMover.cp, mate: worstForMover.mate };
  });

  scored.sort((a, b) => (turn === 'w' ? b.cp - a.cp : a.cp - b.cp));
  const lines: EngineLine[] = scored.slice(0, 3).map((item, idx) => ({
    multipv: idx + 1,
    evalWhiteCp: item.cp,
    mateWhite: item.mate,
    pvUci: [item.uci],
    bestMoveUci: item.uci,
    depth: 2,
  }));

  return {
    fen,
    turn,
    evalWhiteCp: lines[0].evalWhiteCp,
    mateWhite: lines[0].mateWhite,
    bestMoveUci: lines[0].bestMoveUci,
    lines,
    depth: 2,
  };
}

class StockfishEngineService {
  private worker: Worker | null = null;
  private isReady = false;
  private initPromise: Promise<boolean> | null = null;
  private usingFallback = false;
  private listeners = new Set<(line: string) => void>();
  private statusListeners = new Set<(status: 'loading' | 'ready' | 'fallback') => void>();
  private queue: QueuedTask<unknown>[] = [];
  private processing = false;

  getEngineStatus(): 'loading' | 'ready' | 'fallback' {
    if (this.usingFallback) return 'fallback';
    if (this.isReady) return 'ready';
    return 'loading';
  }

  onStatusChange(cb: (status: 'loading' | 'ready' | 'fallback') => void): () => void {
    this.statusListeners.add(cb);
    cb(this.getEngineStatus());
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private emitStatus() {
    const st = this.getEngineStatus();
    this.statusListeners.forEach((cb) => cb(st));
  }

  async init(): Promise<boolean> {
    if (this.isReady) return true;
    if (this.usingFallback) return false;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<boolean>((resolve) => {
      try {
        const baseUri =
          typeof document !== 'undefined' ? document.baseURI : window.location.href;
        const basePath = import.meta.env.BASE_URL || './';
        const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
        const workerUrl = new URL(
          `${normalizedBase}engine/stockfish-18-lite-single.js`,
          baseUri
        );

        const worker = new Worker(workerUrl.toString());
        this.worker = worker;

        const timeout = window.setTimeout(() => {
          if (!this.isReady) {
            console.warn('[Stockfish] Worker init timed out, switching to fallback evaluator.');
            this.usingFallback = true;
            this.emitStatus();
            resolve(false);
          }
        }, 12000);

        worker.onmessage = (event: MessageEvent) => {
          const line = typeof event.data === 'string' ? event.data.trim() : '';
          if (!line) return;
          this.listeners.forEach((fn) => fn(line));
        };

        worker.onerror = (err) => {
          console.warn('[Stockfish] Worker error, falling back:', err);
          window.clearTimeout(timeout);
          this.usingFallback = true;
          this.emitStatus();
          resolve(false);
        };

        let sawUciOk = false;
        const bootListener = (line: string) => {
          if (line === 'uciok' && !sawUciOk) {
            sawUciOk = true;
            worker.postMessage('setoption name Hash value 32');
            worker.postMessage('isready');
          } else if (line === 'readyok' && sawUciOk) {
            this.listeners.delete(bootListener);
            window.clearTimeout(timeout);
            this.isReady = true;
            this.emitStatus();
            resolve(true);
          }
        };

        this.listeners.add(bootListener);
        worker.postMessage('uci');
      } catch (err) {
        console.warn('[Stockfish] Could not construct worker:', err);
        this.usingFallback = true;
        this.emitStatus();
        resolve(false);
      }
    });

    return this.initPromise;
  }

  private enqueue<T>(run: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ run, resolve: resolve as (v: unknown) => void, reject });
      this.drainQueue();
    });
  }

  private async drainQueue() {
    if (this.processing) return;
    this.processing = true;
    while (this.queue.length > 0) {
      const task = this.queue.shift()!;
      try {
        const res = await task.run();
        task.resolve(res);
      } catch (err) {
        task.reject(err);
      }
    }
    this.processing = false;
  }

  /**
   * Clears pending queued analysis requests (useful when user navigates rapidly in Game Review)
   */
  clearPendingQueue() {
    while (this.queue.length > 0) {
      const dropped = this.queue.shift();
      dropped?.reject(new Error('Cancelled'));
    }
    if (this.worker && this.isReady) {
      this.worker.postMessage('stop');
    }
  }

  private sendAndWaitReady(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.worker || !this.isReady) {
        resolve();
        return;
      }
      const timeout = window.setTimeout(() => {
        this.listeners.delete(onLine);
        resolve();
      }, 2000);
      const onLine = (line: string) => {
        if (line === 'readyok') {
          window.clearTimeout(timeout);
          this.listeners.delete(onLine);
          resolve();
        }
      };
      this.listeners.add(onLine);
      this.worker.postMessage('isready');
    });
  }

  async analyzePosition(
    fen: string,
    options: { depth?: number; multiPV?: number; movetimeMs?: number } = {}
  ): Promise<PositionEvaluation> {
    const chess = new Chess(fen);
    const turn = chess.turn() as PlayerColor;

    if (chess.isGameOver()) {
      if (chess.isCheckmate()) {
        return {
          fen,
          turn,
          evalWhiteCp: turn === 'w' ? -10000 : 10000,
          mateWhite: turn === 'w' ? -1 : 1,
          bestMoveUci: '',
          lines: [],
          depth: 0,
        };
      }
      return {
        fen,
        turn,
        evalWhiteCp: 0,
        mateWhite: null,
        bestMoveUci: '',
        lines: [],
        depth: 0,
      };
    }

    const ok = await this.init();
    if (!ok || !this.worker) {
      return fallbackAnalyze(fen);
    }

    const depth = options.depth ?? 12;
    const multiPV = options.multiPV ?? 3;

    return this.enqueue(async () => {
      const worker = this.worker!;
      worker.postMessage('setoption name UCI_LimitStrength value false');
      worker.postMessage('setoption name Skill Level value 20');
      worker.postMessage(`setoption name MultiPV value ${multiPV}`);
      await this.sendAndWaitReady();

      return new Promise<PositionEvaluation>((resolve) => {
        const lineMap = new Map<number, EngineLine>();
        let latestDepth = 0;

        const finish = (bestMoveUci: string, ponderUci?: string) => {
          window.clearTimeout(safetyTimer);
          this.listeners.delete(onLine);

          const sortedLines = Array.from(lineMap.values()).sort(
            (a, b) => a.multipv - b.multipv
          );
          if (sortedLines.length === 0) {
            resolve(fallbackAnalyze(fen));
            return;
          }
          const primary = sortedLines[0];
          resolve({
            fen,
            turn,
            evalWhiteCp: primary.evalWhiteCp,
            mateWhite: primary.mateWhite,
            bestMoveUci: bestMoveUci && bestMoveUci !== '(none)' ? bestMoveUci : primary.bestMoveUci,
            ponderUci,
            lines: sortedLines,
            depth: latestDepth,
          });
        };

        const safetyTimer = window.setTimeout(() => {
          worker.postMessage('stop');
        }, 6500);

        const onLine = (line: string) => {
          if (line.startsWith('info ') && line.includes(' pv ')) {
            const depthMatch = line.match(/\bdepth\s+(\d+)/);
            const mpvMatch = line.match(/\bmultipv\s+(\d+)/);
            const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
            const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
            const pvIndex = line.indexOf(' pv ');

            if (pvIndex === -1) return;
            const d = depthMatch ? parseInt(depthMatch[1], 10) : 1;
            const mpv = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
            const pvTokens = line
              .slice(pvIndex + 4)
              .trim()
              .split(/\s+/)
              .filter(Boolean);

            if (pvTokens.length === 0) return;

            const perspectiveSign = turn === 'w' ? 1 : -1;
            let evalWhiteCp = 0;
            let mateWhite: number | null = null;

            if (mateMatch) {
              const rawMate = parseInt(mateMatch[1], 10);
              mateWhite = rawMate * perspectiveSign;
              evalWhiteCp =
                mateWhite > 0
                  ? 10000 - Math.min(99, Math.abs(mateWhite)) * 25
                  : -10000 + Math.min(99, Math.abs(mateWhite)) * 25;
            } else if (cpMatch) {
              evalWhiteCp = parseInt(cpMatch[1], 10) * perspectiveSign;
            }

            latestDepth = Math.max(latestDepth, d);
            const existing = lineMap.get(mpv);
            if (!existing || d >= existing.depth) {
              lineMap.set(mpv, {
                multipv: mpv,
                evalWhiteCp,
                mateWhite,
                pvUci: pvTokens,
                bestMoveUci: pvTokens[0],
                depth: d,
              });
            }
          } else if (line.startsWith('bestmove ')) {
            const parts = line.split(/\s+/);
            const bestMoveUci = parts[1] || '';
            const ponderIdx = parts.indexOf('ponder');
            const ponderUci = ponderIdx !== -1 ? parts[ponderIdx + 1] : undefined;
            finish(bestMoveUci, ponderUci);
          }
        };

        this.listeners.add(onLine);
        worker.postMessage(`position fen ${fen}`);
        if (options.movetimeMs) {
          worker.postMessage(`go movetime ${options.movetimeMs}`);
        } else {
          worker.postMessage(`go depth ${depth}`);
        }
      });
    });
  }

  /**
   * Selects a realistic, human-like sparring move calibrated to Chess.com ELO (400 - 2800).
   */
  async getBotMove(fen: string, targetElo: number): Promise<string> {
    const chess = new Chess(fen);
    const legalMoves = chess.moves({ verbose: true });
    if (legalMoves.length === 0) return '';
    if (legalMoves.length === 1) {
      const m = legalMoves[0];
      return `${m.from}${m.to}${m.promotion || ''}`;
    }

    // Below 1350 ELO, Stockfish's UCI_Elo clamps at 1320 (far too strong for beginners).
    // Instead, we evaluate MultiPV candidates and choose humanly with calibrated error temperature.
    if (targetElo < 1350 || !(await this.init()) || !this.worker) {
      const multiPV = targetElo < 700 ? 8 : targetElo < 1050 ? 6 : 4;
      const depth = targetElo < 700 ? 4 : targetElo < 1050 ? 6 : 8;
      const evalRes = await this.analyzePosition(fen, { depth, multiPV });
      const turn = chess.turn() as PlayerColor;

      if (evalRes.lines.length === 0) {
        const pick = legalMoves[Math.floor(Math.random() * legalMoves.length)];
        return `${pick.from}${pick.to}${pick.promotion || ''}`;
      }

      // Score from bot's perspective
      const sign = turn === 'w' ? 1 : -1;
      const bestScore = evalRes.lines[0].evalWhiteCp * sign;

      // Temperature (centipawns) controls how much suboptimal play is allowed:
      // 450 ELO -> ~240cp spread; 850 ELO -> ~115cp spread; 1200 ELO -> ~55cp spread
      const temperature = Math.max(
        35,
        Math.round(320 - ((targetElo - 400) / 950) * 275)
      );

      // Occasionally at very low ELO (<650), consider all legal moves so beginner can punish mistakes
      if (targetElo < 650 && Math.random() < 0.28) {
        const nonCheckmateBlunders = legalMoves.filter((m) => {
          chess.move(m);
          const oppCanMateIn1 = chess
            .moves({ verbose: true })
            .some((r) => {
              chess.move(r);
              const mated = chess.isCheckmate();
              chess.undo();
              return mated;
            });
          chess.undo();
          return !oppCanMateIn1;
        });
        const pool = nonCheckmateBlunders.length > 0 ? nonCheckmateBlunders : legalMoves;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        return `${pick.from}${pick.to}${pick.promotion || ''}`;
      }

      const weights = evalRes.lines.map((line) => {
        const lineScore = line.evalWhiteCp * sign;
        const diff = Math.max(0, bestScore - lineScore);
        return Math.exp(-diff / temperature);
      });

      const totalWeight = weights.reduce((acc, w) => acc + w, 0);
      let r = Math.random() * totalWeight;
      for (let i = 0; i < evalRes.lines.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          return evalRes.lines[i].bestMoveUci;
        }
      }
      return evalRes.lines[0].bestMoveUci;
    }

    // For 1350 - 2800 ELO, use Stockfish native UCI_LimitStrength + UCI_Elo
    return this.enqueue(async () => {
      const worker = this.worker!;
      const clampedElo = Math.min(2850, Math.max(1320, Math.round(targetElo)));
      const useFullStrength = targetElo >= 2550;

      if (useFullStrength) {
        worker.postMessage('setoption name UCI_LimitStrength value false');
        worker.postMessage('setoption name Skill Level value 20');
      } else {
        worker.postMessage('setoption name UCI_LimitStrength value true');
        worker.postMessage(`setoption name UCI_Elo value ${clampedElo}`);
      }
      worker.postMessage('setoption name MultiPV value 1');
      await this.sendAndWaitReady();

      const depth = targetElo >= 2200 ? 14 : targetElo >= 1800 ? 12 : 10;

      return new Promise<string>((resolve) => {
        const safetyTimer = window.setTimeout(() => {
          worker.postMessage('stop');
        }, 5000);

        const onLine = (line: string) => {
          if (line.startsWith('bestmove ')) {
            window.clearTimeout(safetyTimer);
            this.listeners.delete(onLine);
            const uci = line.split(/\s+/)[1] || '';
            // Restore full strength for subsequent coach evaluations
            worker.postMessage('setoption name UCI_LimitStrength value false');
            worker.postMessage('setoption name Skill Level value 20');
            if (uci && uci !== '(none)') {
              resolve(uci);
            } else {
              const m = legalMoves[0];
              resolve(`${m.from}${m.to}${m.promotion || ''}`);
            }
          }
        };

        this.listeners.add(onLine);
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(`go depth ${depth}`);
      });
    });
  }
}

export const stockfishService = new StockfishEngineService();
