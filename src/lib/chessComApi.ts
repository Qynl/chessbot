import type { ChessComArchiveGame } from '../types/chess';

interface ArchivesResponse {
  archives?: string[];
}

interface MonthlyGamesResponse {
  games?: Array<{
    url: string;
    pgn?: string;
    time_class?: string;
    time_control?: string;
    end_time?: number;
    rated?: boolean;
    rules?: string;
    white: { username: string; rating: number; result: string };
    black: { username: string; rating: number; result: string };
  }>;
}

/**
 * Fetches recent completed standard chess games for a Chess.com username
 * using Chess.com's official public read-only PubAPI (supports browser CORS).
 */
export async function fetchChessComRecentGames(
  username: string,
  limit = 16
): Promise<ChessComArchiveGame[]> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) {
    throw new Error('Please enter a Chess.com username.');
  }

  const archivesRes = await fetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}/games/archives`,
    { headers: { Accept: 'application/json' } }
  );

  if (archivesRes.status === 404) {
    throw new Error(`Chess.com player "${username.trim()}" was not found. Double-check the spelling.`);
  }
  if (!archivesRes.ok) {
    throw new Error(`Could not reach Chess.com public archive (HTTP ${archivesRes.status}).`);
  }

  const archivesData = (await archivesRes.json()) as ArchivesResponse;
  const archives = archivesData.archives || [];
  if (archives.length === 0) {
    throw new Error(`No completed public game archives found for "${username.trim()}".`);
  }

  // Fetch the most recent 1-2 monthly archives
  const recentArchives = archives.slice(-2).reverse();
  const collected: ChessComArchiveGame[] = [];

  for (const archiveUrl of recentArchives) {
    const monthRes = await fetch(archiveUrl, { headers: { Accept: 'application/json' } });
    if (!monthRes.ok) continue;
    const monthData = (await monthRes.json()) as MonthlyGamesResponse;
    const games = (monthData.games || [])
      .filter((g) => g.pgn && (!g.rules || g.rules === 'chess'))
      .reverse();

    for (const g of games) {
      collected.push({
        id: g.url,
        url: g.url,
        pgn: g.pgn!,
        timeClass: g.time_class || 'rapid',
        timeControl: g.time_control || '',
        endTime: g.end_time || 0,
        rated: Boolean(g.rated),
        white: g.white,
        black: g.black,
      });
      if (collected.length >= limit) break;
    }
    if (collected.length >= limit) break;
  }

  if (collected.length === 0) {
    throw new Error(`No standard chess PGN games found in "${username.trim()}"'s recent archives.`);
  }

  return collected;
}
