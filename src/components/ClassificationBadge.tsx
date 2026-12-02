import React from 'react';
import type { MoveClassification } from '../types/chess';

export interface ClassificationMeta {
  label: string;
  symbol: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  squareBg: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: {
    label: 'Brilliant',
    symbol: '!!',
    bgClass: 'bg-cyan-500/20',
    textClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/40',
    squareBg: '#1baca6',
  },
  great: {
    label: 'Great',
    symbol: '!',
    bgClass: 'bg-sky-500/20',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/40',
    squareBg: '#5c8bb0',
  },
  best: {
    label: 'Best',
    symbol: '★',
    bgClass: 'bg-emerald-500/20',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/40',
    squareBg: '#81b64c',
  },
  excellent: {
    label: 'Excellent',
    symbol: '👍',
    bgClass: 'bg-lime-500/20',
    textClass: 'text-lime-300',
    borderClass: 'border-lime-400/40',
    squareBg: '#81b64c',
  },
  good: {
    label: 'Good',
    symbol: '✓',
    bgClass: 'bg-emerald-500/10',
    textClass: 'text-emerald-200/90',
    borderClass: 'border-emerald-400/25',
    squareBg: '#739552',
  },
  book: {
    label: 'Book',
    symbol: '📖',
    bgClass: 'bg-amber-700/25',
    textClass: 'text-amber-200',
    borderClass: 'border-amber-500/35',
    squareBg: '#a88865',
  },
  inaccuracy: {
    label: 'Inaccuracy',
    symbol: '?!',
    bgClass: 'bg-yellow-500/20',
    textClass: 'text-yellow-300',
    borderClass: 'border-yellow-400/40',
    squareBg: '#f0c15c',
  },
  mistake: {
    label: 'Mistake',
    symbol: '?',
    bgClass: 'bg-orange-500/20',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-400/40',
    squareBg: '#e58f2a',
  },
  blunder: {
    label: 'Blunder',
    symbol: '??',
    bgClass: 'bg-rose-500/25',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-400/50',
    squareBg: '#ca3431',
  },
};

export const ClassificationPill: React.FC<{
  classification: MoveClassification;
  compact?: boolean;
}> = ({ classification, compact = false }) => {
  const meta = CLASSIFICATION_META[classification];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs'
      } ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
    >
      <span className="font-bold">{meta.symbol}</span>
      {!compact && <span>{meta.label}</span>}
    </span>
  );
};
