import type { BotPersona } from '../types/chess';

export const BOT_PERSONAS: BotPersona[] = [
  {
    id: 'leo-450',
    name: 'Leo',
    title: 'Friendly Beginner',
    elo: 450,
    badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    avatarEmoji: '🌱',
    styleSummary:
      'Plays natural moves and leaves occasional pieces undefended so you can build board vision and practice clean checkmates.',
    chessComEquivalent: '400–650 Chess.com Rapid',
  },
  {
    id: 'maya-850',
    name: 'Maya',
    title: 'Rising Novice',
    elo: 850,
    badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    avatarEmoji: '⚡',
    styleSummary:
      'Develops pieces, castles early, and spots 1-move captures. Ideal for training to break 1000 ELO without hanging pieces.',
    chessComEquivalent: '800–1000 Chess.com Rapid',
  },
  {
    id: 'viktor-1200',
    name: 'Viktor',
    title: 'Club Tactician',
    elo: 1200,
    badgeColor: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    avatarEmoji: '🛡️',
    styleSummary:
      'Solid opening principles and sharp 2-move forks and pins. Punishes loose pieces and rushed attacks.',
    chessComEquivalent: '1150–1350 Chess.com Rapid',
  },
  {
    id: 'sofia-1550',
    name: 'Sofia',
    title: 'Tournament Regular',
    elo: 1550,
    badgeColor: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    avatarEmoji: '🎯',
    styleSummary:
      'Strong positional awareness, active rooks, and clean endgame conversion. Tests your plans in quiet positions.',
    chessComEquivalent: '1500–1700 Chess.com Rapid',
  },
  {
    id: 'anton-1950',
    name: 'Coach Anton',
    title: 'Candidate Master',
    elo: 1950,
    badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    avatarEmoji: '👑',
    styleSummary:
      'Calculates deep tactical sequences, builds long-term pressure, and exploits subtle pawn weaknesses.',
    chessComEquivalent: '1900–2100 Chess.com Rapid',
  },
  {
    id: 'max-2600',
    name: 'Stockfish Max',
    title: 'Grandmaster Engine',
    elo: 2600,
    badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    avatarEmoji: '🔥',
    styleSummary:
      'Unthrottled Stockfish 18 NNUE calculation. Best for testing concrete opening prep and defensive resilience.',
    chessComEquivalent: '2600+ Grandmaster',
  },
];
