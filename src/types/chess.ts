export type AppTab = 'play' | 'review' | 'drills' | 'openings';

export type PlayerColor = 'w' | 'b';

export type BoardThemeId = 'tournament' | 'walnut' | 'slate';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  selectedSquare: string;
  coordLight: string;
  coordDark: string;
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface EngineLine {
  multipv: number;
  /** Always normalized to White's perspective (+100 = White ahead by 1 pawn) */
  evalWhiteCp: number;
  /** Always normalized to White's perspective (+3 = White mates in 3, -2 = Black mates in 2) */
  mateWhite: number | null;
  pvUci: string[];
  bestMoveUci: string;
  depth: number;
}

export interface PositionEvaluation {
  fen: string;
  turn: PlayerColor;
  /** Normalized to White's perspective */
  evalWhiteCp: number;
  /** Normalized to White's perspective */
  mateWhite: number | null;
  bestMoveUci: string;
  ponderUci?: string;
  lines: EngineLine[];
  depth: number;
}

export interface BoardArrow {
  from: string;
  to: string;
  color: 'emerald' | 'coral' | 'sky' | 'amber';
  opacity?: number;
}

export interface CoachFeedback {
  moveSan: string;
  moveUci: string;
  classification: MoveClassification;
  headline: string;
  explanation: string;
  tacticalAlert?: string;
  positionalTip?: string;
  bestMoveSan?: string;
  bestMoveUci?: string;
  refutationLineSan?: string[];
  threatArrow?: BoardArrow;
  bestMoveArrow?: BoardArrow;
  winProbBefore: number;
  winProbAfter: number;
  cpLoss: number;
  openingName?: string;
  canRetry: boolean;
}

export interface BotPersona {
  id: string;
  name: string;
  title: string;
  elo: number;
  badgeColor: string;
  avatarEmoji: string;
  styleSummary: string;
  chessComEquivalent: string;
}

export interface MoveRecord {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  san: string;
  uci: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalWhiteBefore: number;
  evalWhiteAfter: number;
  mateWhiteAfter: number | null;
  classification?: MoveClassification;
  feedback?: CoachFeedback;
}

export interface ChessComArchiveGame {
  id: string;
  url: string;
  pgn: string;
  timeClass: string;
  timeControl: string;
  endTime: number;
  rated: boolean;
  white: {
    username: string;
    rating: number;
    result: string;
  };
  black: {
    username: string;
    rating: number;
    result: string;
  };
}

export interface ReviewedMove {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  san: string;
  uci: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalWhiteBefore: number;
  evalWhiteAfter: number;
  mateWhiteBefore: number | null;
  mateWhiteAfter: number | null;
  bestMoveUci: string;
  bestMoveSan: string;
  classification: MoveClassification;
  winProbDrop: number;
  moveAccuracy: number;
  explanation: string;
  tacticalAlert?: string;
  openingName?: string;
}

export interface ReviewedGame {
  whiteName: string;
  blackName: string;
  whiteRating?: number;
  blackRating?: number;
  result: string;
  date?: string;
  event?: string;
  openingName: string;
  userColor: PlayerColor;
  whiteAccuracy: number;
  blackAccuracy: number;
  estimatedWhiteElo: number;
  estimatedBlackElo: number;
  moves: ReviewedMove[];
  keyTakeaways: string[];
  extractedDrills: MistakeDrill[];
}

export interface MistakeDrill {
  id: string;
  fen: string;
  playerColor: PlayerColor;
  /** Optional opponent move that just led to this position (for visual context) */
  setupLastMove?: { from: string; to: string };
  playedBadMoveSan?: string;
  playedBadMoveUci?: string;
  bestMoveUci: string;
  bestMoveSan: string;
  acceptableMovesUci?: string[];
  theme: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Personal Mistake';
  eloTarget: string;
  prompt: string;
  explanation: string;
  sourceLabel: string;
  createdAt: number;
  solved?: boolean;
}

export interface OpeningStep {
  san: string;
  uci: string;
  why: string;
}

export interface OpeningCourse {
  id: string;
  name: string;
  eco: string;
  forColor: PlayerColor;
  difficulty: 'Essential' | 'Intermediate' | 'Tactical';
  recommendedElo: string;
  tagline: string;
  corePlan: string[];
  steps: OpeningStep[];
}

export interface UserTrainingStats {
  gamesPlayed: number;
  movesEvaluated: number;
  bestMovesFound: number;
  blundersRetried: number;
  drillsSolved: number;
  currentStreak: number;
  bestStreak: number;
  openingsMastered: string[];
  adaptiveElo: number;
}

export interface UserSettings {
  boardTheme: BoardThemeId;
  soundEnabled: boolean;
  blunderGuard: boolean;
  showThreatArrows: boolean;
  focusHideEval: boolean;
  lastChessComUser: string;
}
