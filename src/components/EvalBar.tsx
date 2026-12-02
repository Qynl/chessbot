import React from 'react';
import { EyeOff } from 'lucide-react';
import { cpToWinProbWhite, formatEvalBadge } from '../lib/coachAnalyzer';

interface EvalBarProps {
  evalWhiteCp: number;
  mateWhite: number | null;
  flipped?: boolean;
  hiddenFocusMode?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({
  evalWhiteCp,
  mateWhite,
  flipped = false,
  hiddenFocusMode = false,
}) => {
  if (hiddenFocusMode) {
    return (
      <div
        title="Eval Bar hidden (Focus Mode active — train realistic Chess.com game instincts)"
        className="w-7 sm:w-8 self-stretch rounded-lg bg-[#161b24] border border-white/10 flex flex-col items-center justify-center gap-2 text-slate-500 select-none"
      >
        <EyeOff className="w-3.5 h-3.5" />
        <span className="text-[10px] font-medium [writing-mode:vertical-rl] rotate-180 tracking-wider uppercase">
          Focus Mode
        </span>
      </div>
    );
  }

  const whitePct = Math.max(4, Math.min(96, cpToWinProbWhite(evalWhiteCp, mateWhite)));
  const label = formatEvalBadge(evalWhiteCp, mateWhite);
  const whiteAhead = mateWhite !== null ? mateWhite > 0 : evalWhiteCp >= 0;

  return (
    <div
      className="relative w-7 sm:w-8 self-stretch rounded-lg overflow-hidden border border-white/15 bg-[#232730] shadow-inner select-none flex flex-col"
      title={`Engine Evaluation: ${label} (from White's perspective)`}
    >
      {/* When not flipped, Black is on top, White on bottom. When flipped, White on top, Black on bottom. */}
      {!flipped ? (
        <>
          <div
            className="w-full bg-[#262a33] transition-all duration-300 ease-out"
            style={{ height: `${100 - whitePct}%` }}
          />
          <div
            className="w-full bg-[#ebecd0] transition-all duration-300 ease-out"
            style={{ height: `${whitePct}%` }}
          />
        </>
      ) : (
        <>
          <div
            className="w-full bg-[#ebecd0] transition-all duration-300 ease-out"
            style={{ height: `${whitePct}%` }}
          />
          <div
            className="w-full bg-[#262a33] transition-all duration-300 ease-out"
            style={{ height: `${100 - whitePct}%` }}
          />
        </>
      )}

      {/* Center 50% tick line */}
      <div className="absolute inset-x-0 top-1/2 h-[1px] bg-amber-400/40 pointer-events-none" />

      {/* Score text */}
      <span
        className={`absolute inset-x-0 text-center text-[9.5px] font-mono font-bold tracking-tight px-0.5 pointer-events-none ${
          (!flipped && whiteAhead) || (flipped && !whiteAhead)
            ? 'bottom-1.5 text-slate-900'
            : 'top-1.5 text-slate-100'
        }`}
      >
        {label.replace('+', '')}
      </span>
    </div>
  );
};
