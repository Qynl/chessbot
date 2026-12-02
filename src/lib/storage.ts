import type { BoardTheme, BoardThemeId, MistakeDrill, UserSettings, UserTrainingStats } from '../types/chess';

const SETTINGS_KEY = 'elocraft_settings_v1';
const STATS_KEY = 'elocraft_stats_v1';
const MISTAKES_KEY = 'elocraft_mistakes_v1';

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  tournament: {
    id: 'tournament',
    name: 'Chess.com Green',
    lightSquare: '#ebecd0',
    darkSquare: '#739552',
    lastMoveLight: '#f5f682',
    lastMoveDark: '#b9ca43',
    selectedSquare: 'rgba(255, 255, 51, 0.5)',
    coordLight: '#739552',
    coordDark: '#ebecd0',
  },
  walnut: {
    id: 'walnut',
    name: 'Classic Walnut',
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    lastMoveLight: '#cdd26a',
    lastMoveDark: '#aaa23a',
    selectedSquare: 'rgba(255, 235, 80, 0.48)',
    coordLight: '#b58863',
    coordDark: '#f0d9b5',
  },
  slate: {
    id: 'slate',
    name: 'Midnight Ice',
    lightSquare: '#dee3e6',
    darkSquare: '#5d738a',
    lastMoveLight: '#9bc7e6',
    lastMoveDark: '#4f8cb8',
    selectedSquare: 'rgba(99, 179, 237, 0.5)',
    coordLight: '#5d738a',
    coordDark: '#dee3e6',
  },
};

export const DEFAULT_SETTINGS: UserSettings = {
  boardTheme: 'tournament',
  soundEnabled: true,
  blunderGuard: true,
  showThreatArrows: true,
  focusHideEval: false,
  lastChessComUser: '',
};

export const DEFAULT_STATS: UserTrainingStats = {
  gamesPlayed: 0,
  movesEvaluated: 0,
  bestMovesFound: 0,
  blundersRetried: 0,
  drillsSolved: 0,
  currentStreak: 0,
  bestStreak: 0,
  openingsMastered: [],
  adaptiveElo: 1000,
};

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStats(): UserTrainingStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: UserTrainingStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export function loadPersonalMistakes(): MistakeDrill[] {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePersonalMistakes(drills: MistakeDrill[]): void {
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(drills.slice(0, 60)));
  } catch {
    // ignore
  }
}

export function addPersonalMistake(drill: MistakeDrill): MistakeDrill[] {
  const existing = loadPersonalMistakes();
  // Avoid exact duplicate FEN + bestMove
  const filtered = existing.filter(
    (d) => !(d.fen.split(' ').slice(0, 3).join(' ') === drill.fen.split(' ').slice(0, 3).join(' '))
  );
  const updated = [drill, ...filtered].slice(0, 60);
  savePersonalMistakes(updated);
  return updated;
}
