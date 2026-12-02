import React, { useMemo } from 'react';
import { Chess } from 'chess.js';
import { Loader2 } from 'lucide-react';
import { PieceSvg } from './PieceSvg';
import type { PlayerColor } from '../types/chess';

interface MaterialStripProps {
  fen: string;
  side: PlayerColor;
  name: string;
  subtitle?: string;
  elo?: number | string;
  avatarEmoji?: string;
  isThinking?: boolean;
  isActiveTurn?: boolean;
}

const STARTING_COUNTS: Record<'q' | 'r' | 'b' | 'n' | 'p', number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_WORTH: Record<'q' | 'r' | 'b' | 'n' | 'p', number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

export const MaterialStrip: React.FC<MaterialStripProps> = ({
  fen,
  side,
  name,
  subtitle,
  elo,
  avatarEmoji,
  isThinking = false,
  isActiveTurn = false,
}) => {
  const { capturedBySide, materialLead } = useMemo(() => {
    const counts = {
      w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
      b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    };
    try {
      const chess = new Chess(fen);
      const grid = chess.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const sq = grid[r][c];
          if (!sq || sq.type === 'k') continue;
          counts[sq.color][sq.type]++;
        }
      }
    } catch {
      // ignore invalid fen
    }

    const opp: PlayerColor = side === 'w' ? 'b' : 'w';
    const captured: Array<'q' | 'r' | 'b' | 'n' | 'p'> = [];
    (['q', 'r', 'b', 'n', 'p'] as const).forEach((t) => {
      const diff = Math.max(0, STARTING_COUNTS[t] - counts[opp][t]);
      for (let i = 0; i < diff; i++) captured.push(t);
    });

    const whiteScore = (['q', 'r', 'b', 'n', 'p'] as const).reduce(
      (acc, t) => acc + counts.w[t] * PIECE_WORTH[t],
      0
    );
    const blackScore = (['q', 'r', 'b', 'n', 'p'] as const).reduce(
      (acc, t) => acc + counts.b[t] * PIECE_WORTH[t],
      0
    );
    const lead = side === 'w' ? whiteScore - blackScore : blackScore - whiteScore;

    return { capturedBySide: captured, materialLead: lead };
  }, [fen, side]);

  const oppColor: PlayerColor = side === 'w' ? 'b' : 'w';

  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#151a24] border border-white/8">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 border ${
            isActiveTurn
              ? 'bg-[#739552]/20 border-[#739552]/60 ring-2 ring-[#739552]/25'
              : 'bg-white/5 border-white/10'
          }`}
        >
          {avatarEmoji || (side === 'w' ? '♔' : '♚')}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-100 truncate">{name}</span>
            {elo !== undefined && (
              <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white/8 text-slate-300 shrink-0">
                {elo}
              </span>
            )}
            {isThinking && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9cc473]">
                <Loader2 className="w-3 h-3 animate-spin" />
                Thinking...
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11px] text-slate-400 truncate leading-tight">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Captured pieces + material advantage */}
      <div className="flex items-center gap-1 shrink-0">
        <div className="flex items-center -space-x-1.5">
          {capturedBySide.slice(0, 12).map((pieceType, idx) => (
            <div key={`${pieceType}-${idx}`} className="w-4 h-4">
              <PieceSvg color={oppColor} type={pieceType} />
            </div>
          ))}
        </div>
        {materialLead > 0 && (
          <span className="ml-1 text-xs font-mono font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
            +{materialLead}
          </span>
        )}
      </div>
    </div>
  );
};
