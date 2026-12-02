import React, { useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { PieceSvg } from './PieceSvg';
import { CLASSIFICATION_META } from './ClassificationBadge';
import type { BoardArrow, BoardTheme, MoveClassification, PlayerColor } from '../types/chess';

interface ChessBoardProps {
  fen: string;
  flipped?: boolean;
  interactive?: boolean;
  allowedColor?: PlayerColor | 'both';
  theme: BoardTheme;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  highlightSquare?: string | null;
  badgeOnSquare?: { square: string; classification: MoveClassification } | null;
  onMove: (from: string, to: string, promotion?: string) => boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const ARROW_COLORS: Record<BoardArrow['color'], string> = {
  emerald: 'rgba(34, 197, 94, 0.85)',
  coral: 'rgba(244, 63, 94, 0.82)',
  sky: 'rgba(56, 189, 248, 0.82)',
  amber: 'rgba(245, 158, 11, 0.85)',
};

function squareToCoords(sq: string, flipped: boolean): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0]);
  const rankIdx = RANKS.indexOf(sq[1]);
  if (fileIdx === -1 || rankIdx === -1) return { x: 0, y: 0 };
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  flipped = false,
  interactive = true,
  allowedColor = 'both',
  theme,
  lastMove = null,
  arrows = [],
  highlightSquare = null,
  badgeOnSquare = null,
  onMove,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    from: string;
    pieceColor: 'w' | 'b';
    pieceType: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
    clientX: number;
    clientY: number;
    hoverSquare: string | null;
  } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: PlayerColor;
  } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const turn = chess.turn() as PlayerColor;
  const inCheck = chess.inCheck();

  // Find King square if in check
  const checkedKingSquare = useMemo(() => {
    if (!inCheck) return null;
    const grid = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = grid[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return p.square;
        }
      }
    }
    return null;
  }, [chess, inCheck, turn]);

  // Legal destinations from selected square
  const activeOrigin = dragState?.from || selectedSquare;
  const legalTargets = useMemo(() => {
    const map = new Map<string, { isCapture: boolean; isPromotion: boolean }>();
    if (!activeOrigin || !interactive) return map;
    if (allowedColor !== 'both' && turn !== allowedColor) return map;
    try {
      const moves = chess.moves({ square: activeOrigin as Square, verbose: true });
      for (const m of moves) {
        map.set(m.to, {
          isCapture: Boolean(m.captured) || m.flags.includes('e'),
          isPromotion: Boolean(m.promotion),
        });
      }
    } catch {
      // ignore invalid square
    }
    return map;
  }, [activeOrigin, allowedColor, chess, interactive, turn]);

  const canControlPiece = (pieceColor: 'w' | 'b') => {
    if (!interactive) return false;
    if (pieceColor !== turn) return false;
    if (allowedColor !== 'both' && pieceColor !== allowedColor) return false;
    return true;
  };

  const getSquareFromClientPoint = (clientX: number, clientY: number): string | null => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) return null;
    const col = Math.min(7, Math.max(0, Math.floor((relX / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor((relY / rect.height) * 8)));
    const file = FILES[flipped ? 7 - col : col];
    const rank = RANKS[flipped ? 7 - row : row];
    return `${file}${rank}`;
  };

  const tryExecuteMove = (from: string, to: string) => {
    if (from === to) return;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return;

    if (matching.some((m) => m.promotion)) {
      setPendingPromotion({ from, to, color: turn });
      setSelectedSquare(null);
      return;
    }

    const ok = onMove(from, to);
    if (ok) {
      setSelectedSquare(null);
    }
  };

  const handleSquarePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    square: string,
    piece: { type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: 'w' | 'b' } | null
  ) => {
    if (!interactive || pendingPromotion) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // If user already selected a piece and clicks a legal target square, execute immediately!
    if (selectedSquare && legalTargets.has(square)) {
      e.preventDefault();
      tryExecuteMove(selectedSquare, square);
      return;
    }

    if (piece && canControlPiece(piece.color)) {
      e.preventDefault();
      setSelectedSquare(square);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      setDragState({
        from: square,
        pieceColor: piece.color,
        pieceType: piece.type,
        clientX: e.clientX,
        clientY: e.clientY,
        hoverSquare: square,
      });
    } else {
      setSelectedSquare(null);
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const hoverSq = getSquareFromClientPoint(e.clientX, e.clientY);
    setDragState((prev) =>
      prev
        ? {
            ...prev,
            clientX: e.clientX,
            clientY: e.clientY,
            hoverSquare: hoverSq,
          }
        : null
    );
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const dropSquare = getSquareFromClientPoint(e.clientX, e.clientY);
    const origin = dragState.from;
    setDragState(null);

    if (dropSquare && dropSquare !== origin) {
      tryExecuteMove(origin, dropSquare);
    }
  };

  const orderedRanks = flipped ? [...RANKS].reverse() : RANKS;
  const orderedFiles = flipped ? [...FILES].reverse() : FILES;

  const boardRect = boardRef.current?.getBoundingClientRect();
  const floatingSize = boardRect ? boardRect.width / 8 : 64;

  return (
    <div
      ref={boardRef}
      onPointerMove={handleBoardPointerMove}
      onPointerUp={handleBoardPointerUp}
      onPointerCancel={() => setDragState(null)}
      className="chess-board-surface relative aspect-square w-full rounded-xl overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.55)] ring-1 ring-white/15"
    >
      {/* 8x8 Grid */}
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {orderedRanks.map((rank, rowIdx) =>
          orderedFiles.map((file, colIdx) => {
            const square = `${file}${rank}`;
            const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
            const piece = chess.get(square as Square) || null;
            const isLastMove =
              lastMove && (lastMove.from === square || lastMove.to === square);
            const isSelected = activeOrigin === square;
            const isHintPulse = highlightSquare === square;
            const isHoverTarget =
              dragState?.hoverSquare === square && legalTargets.has(square);
            const targetInfo = legalTargets.get(square);
            const isKingChecked = checkedKingSquare === square;

            const bg = isLastMove
              ? isLight
                ? theme.lastMoveLight
                : theme.lastMoveDark
              : isLight
              ? theme.lightSquare
              : theme.darkSquare;

            const badge =
              badgeOnSquare && badgeOnSquare.square === square
                ? CLASSIFICATION_META[badgeOnSquare.classification]
                : null;

            return (
              <div
                key={square}
                onPointerDown={(e) => handleSquarePointerDown(e, square, piece)}
                style={{ backgroundColor: bg }}
                className={`relative flex items-center justify-center ${
                  piece && canControlPiece(piece.color)
                    ? 'cursor-grab active:cursor-grabbing'
                    : targetInfo
                    ? 'cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                {/* Selected tint */}
                {isSelected && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: theme.selectedSquare }}
                  />
                )}

                {/* Hint pulse square */}
                {isHintPulse && (
                  <div className="absolute inset-0.5 rounded-md ring-3 ring-emerald-400 bg-emerald-400/25 animate-pulse pointer-events-none" />
                )}

                {/* Drag hover ring */}
                {isHoverTarget && (
                  <div className="absolute inset-0 ring-3 ring-inset ring-white/80 pointer-events-none" />
                )}

                {/* King in check crimson radial */}
                {isKingChecked && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(239,68,68,0.9) 0%, rgba(220,38,38,0.55) 52%, rgba(220,38,38,0) 78%)',
                    }}
                  />
                )}

                {/* Rank coordinate on leftmost column */}
                {colIdx === 0 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none opacity-90"
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate on bottom row */}
                {rowIdx === 7 && (
                  <span
                    style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none opacity-90"
                  >
                    {file}
                  </span>
                )}

                {/* Piece SVG */}
                {piece && !(dragState && dragState.from === square) && (
                  <div className="w-[86%] h-[86%] z-10 transition-transform duration-75">
                    <PieceSvg color={piece.color} type={piece.type} />
                  </div>
                )}

                {/* Ghost original piece while dragging */}
                {piece && dragState && dragState.from === square && (
                  <div className="w-[86%] h-[86%] opacity-25 z-10">
                    <PieceSvg color={piece.color} type={piece.type} />
                  </div>
                )}

                {/* Legal move indicator (dot for empty square, corner ring for capture) */}
                {targetInfo && !targetInfo.isCapture && (
                  <div className="w-[30%] h-[30%] rounded-full bg-black/22 z-20 pointer-events-none" />
                )}
                {targetInfo && targetInfo.isCapture && (
                  <div className="absolute inset-[7%] rounded-full border-[4.5px] border-black/25 z-20 pointer-events-none" />
                )}

                {/* Move classification badge in top-right corner of destination square */}
                {badge && (
                  <div
                    style={{ backgroundColor: badge.squareBg }}
                    title={badge.label}
                    className="absolute -top-0.5 -right-0.5 z-30 min-w-[20px] h-[20px] px-1 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-black/30 pointer-events-none"
                  >
                    {badge.symbol}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Tactical SVG Arrows Overlay */}
      {arrows.length > 0 && (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none z-25"
        >
          <defs>
            {(['emerald', 'coral', 'sky', 'amber'] as const).map((colorKey) => (
              <marker
                key={colorKey}
                id={`arrowhead-${colorKey}`}
                markerWidth="3.8"
                markerHeight="3.8"
                refX="2.5"
                refY="1.9"
                orient="auto"
              >
                <polygon points="0 0, 3.8 1.9, 0 3.8" fill={ARROW_COLORS[colorKey]} />
              </marker>
            ))}
          </defs>
          {arrows.map((arrow, idx) => {
            if (!arrow.from || !arrow.to || arrow.from === arrow.to) return null;
            const start = squareToCoords(arrow.from, flipped);
            const end = squareToCoords(arrow.to, flipped);
            const dx = end.x - start.x;
            const dy = end.y - start.y;
            const len = Math.hypot(dx, dy);
            if (len < 1) return null;
            // Shorten line slightly so arrowhead tip lands cleanly at target square center
            const shorten = 2.6;
            const adjEndX = end.x - (dx / len) * shorten;
            const adjEndY = end.y - (dy / len) * shorten;

            return (
              <g key={`${arrow.from}-${arrow.to}-${arrow.color}-${idx}`} opacity={arrow.opacity ?? 0.92}>
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={adjEndX}
                  y2={adjEndY}
                  stroke={ARROW_COLORS[arrow.color]}
                  strokeWidth="2.15"
                  strokeLinecap="round"
                  markerEnd={`url(#arrowhead-${arrow.color})`}
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Floating Dragged Piece */}
      {dragState && boardRect && (
        <div
          style={{
            width: floatingSize * 1.08,
            height: floatingSize * 1.08,
            left: dragState.clientX - boardRect.left - (floatingSize * 1.08) / 2,
            top: dragState.clientY - boardRect.top - (floatingSize * 1.08) / 2,
          }}
          className="absolute z-40 pointer-events-none"
        >
          <PieceSvg color={dragState.pieceColor} type={dragState.pieceType} />
        </div>
      )}

      {/* Pawn Promotion Chooser Modal */}
      {pendingPromotion && (
        <div
          onClick={() => setPendingPromotion(null)}
          className="absolute inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#171c26] border border-white/15 rounded-2xl p-3 shadow-2xl flex flex-col items-center gap-2"
          >
            <span className="text-xs font-semibold text-slate-300 tracking-wide">
              Choose Promotion Piece
            </span>
            <div className="flex items-center gap-2">
              {(['q', 'n', 'r', 'b'] as const).map((promoPiece) => (
                <button
                  key={promoPiece}
                  type="button"
                  onClick={() => {
                    const { from, to } = pendingPromotion;
                    setPendingPromotion(null);
                    onMove(from, to, promoPiece);
                  }}
                  className="w-14 h-14 rounded-xl bg-white/10 hover:bg-[#739552]/40 border border-white/10 hover:border-[#739552] p-1.5 transition cursor-pointer"
                >
                  <PieceSvg color={pendingPromotion.color} type={promoPiece} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
