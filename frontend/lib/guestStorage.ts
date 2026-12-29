import { WatchHistoryItem, WatchlistItem } from '../types';

const HISTORY_KEY = 'cinevo_guest_history';
const WATCHLIST_KEY = 'cinevo_guest_watchlist';
const WATCHED_EPISODES_KEY = 'cinevo_watched_episodes';
const FAVORITE_SERVERS_KEY = 'cinevo_favorite_servers';
const TITLE_SERVERS_KEY = 'cinevo_title_servers';

export interface CinevoBackupPayload {
  version: number;
  exportedAt: string;
  history: WatchHistoryItem[];
  watchlist: WatchlistItem[];
  watchedEpisodes: Record<string, number[]>;
  favoriteServers: string[];
  titleServers: Record<string, string>;
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota/access errors
  }
}

export const guestStorage = {
  getHistory: (): WatchHistoryItem[] => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveHistory: (item: {
    tmdbId: number;
    mediaType: 'movie' | 'tv';
    title: string;
    posterPath: string | null;
    season?: number | null;
    episode?: number | null;
    progress: number;
    duration: number;
  }): void => {
    if (typeof window === 'undefined') return;
    try {
      const history = guestStorage.getHistory();
      const existingIndex = history.findIndex(
        (h) =>
          h.tmdbId === item.tmdbId &&
          h.mediaType === item.mediaType &&
          (item.mediaType === 'tv' ? h.season === item.season && h.episode === item.episode : true)
      );

      const updatedItem: WatchHistoryItem = {
        ...item,
        updatedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        history[existingIndex] = updatedItem;
      } else {
        history.unshift(updatedItem);
      }

      // Limit guest history to 50 items
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to save guest history to localStorage:', e);
    }
  },

  getWatchlist: (): WatchlistItem[] => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(WATCHLIST_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  isWatchlisted: (tmdbId: number, mediaType: 'movie' | 'tv'): boolean => {
    const list = guestStorage.getWatchlist();
    return list.some((item) => item.tmdbId === tmdbId && item.mediaType === mediaType);
  },

  toggleWatchlist: (item: {
    tmdbId: number;
    mediaType: 'movie' | 'tv';
    title: string;
    posterPath: string | null;
    voteAverage?: number;
  }): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const list = guestStorage.getWatchlist();
      const existingIndex = list.findIndex(
        (i) => i.tmdbId === item.tmdbId && i.mediaType === item.mediaType
      );

      if (existingIndex >= 0) {
        list.splice(existingIndex, 1);
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
        return false; // Removed
      } else {
        const newItem: WatchlistItem = {
          id: `guest_${Date.now()}_${item.tmdbId}`,
          tmdbId: item.tmdbId,
          mediaType: item.mediaType,
          title: item.title,
          posterPath: item.posterPath,
          voteAverage: item.voteAverage,
          createdAt: new Date().toISOString(),
        };
        list.unshift(newItem);
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
        return true; // Added
      }
    } catch (e) {
      console.warn('Failed to toggle guest watchlist:', e);
      return false;
    }
  },

  clearHistory: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(HISTORY_KEY);
  },

  clearWatchlist: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(WATCHLIST_KEY);
  },

  clearGuestData: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(WATCHLIST_KEY);
    localStorage.removeItem(WATCHED_EPISODES_KEY);
    localStorage.removeItem(FAVORITE_SERVERS_KEY);
    localStorage.removeItem(TITLE_SERVERS_KEY);
  },

  // --- Watched Episodes Tracker (keyed by `${tvId}:S${season}`) ---
  getWatchedEpisodes: (tvId: number, season: number): number[] => {
    const all = safeReadJson<Record<string, number[]>>(WATCHED_EPISODES_KEY, {});
    const list = all[`${tvId}:S${season}`];
    return Array.isArray(list) ? list : [];
  },

  toggleEpisodeWatched: (tvId: number, season: number, episode: number): number[] => {
    const all = safeReadJson<Record<string, number[]>>(WATCHED_EPISODES_KEY, {});
    const key = `${tvId}:S${season}`;
    const current = Array.isArray(all[key]) ? [...all[key]] : [];
    const idx = current.indexOf(episode);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(episode);
      current.sort((a, b) => a - b);
    }
    all[key] = current;
    safeWriteJson(WATCHED_EPISODES_KEY, all);
    return current;
  },

  // --- Favorite / Pinned Servers ---
  getFavoriteServers: (): string[] => {
    const list = safeReadJson<string[]>(FAVORITE_SERVERS_KEY, []);
    return Array.isArray(list) ? list : [];
  },

  toggleFavoriteServer: (serverId: string): string[] => {
    const current = guestStorage.getFavoriteServers();
    const idx = current.indexOf(serverId);
    const next = idx >= 0 ? current.filter((id) => id !== serverId) : [serverId, ...current];
    safeWriteJson(FAVORITE_SERVERS_KEY, next);
    return next;
  },

  // --- Remember Last Server Per Title ---
  getTitleServer: (mediaType: 'movie' | 'tv', tmdbId: number): string | null => {
    if (!tmdbId) return null;
    const map = safeReadJson<Record<string, string>>(TITLE_SERVERS_KEY, {});
    return map[`${mediaType}:${tmdbId}`] || null;
  },

  saveTitleServer: (mediaType: 'movie' | 'tv', tmdbId: number, serverId: string): void => {
    if (!tmdbId || !serverId) return;
    const map = safeReadJson<Record<string, string>>(TITLE_SERVERS_KEY, {});
    map[`${mediaType}:${tmdbId}`] = serverId;
    // Keep map lightweight (max 150 titles)
    const keys = Object.keys(map);
    if (keys.length > 150) {
      delete map[keys[0]];
    }
    safeWriteJson(TITLE_SERVERS_KEY, map);
  },

  // --- Export / Import Backup & Sync Code ---
  exportBackup: (): CinevoBackupPayload => ({
    version: 1,
    exportedAt: new Date().toISOString(),
    history: guestStorage.getHistory(),
    watchlist: guestStorage.getWatchlist(),
    watchedEpisodes: safeReadJson<Record<string, number[]>>(WATCHED_EPISODES_KEY, {}),
    favoriteServers: guestStorage.getFavoriteServers(),
    titleServers: safeReadJson<Record<string, string>>(TITLE_SERVERS_KEY, {}),
  }),

  importBackup: (payload: Partial<CinevoBackupPayload>): { watchlistCount: number; historyCount: number } => {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid backup data.');
    }

    // Merge watchlist (deduped by mediaType + tmdbId)
    const existingWl = guestStorage.getWatchlist();
    const wlMap = new Map<string, WatchlistItem>();
    for (const item of existingWl) {
      if (item?.tmdbId && item?.mediaType) wlMap.set(`${item.mediaType}:${item.tmdbId}`, item);
    }
    if (Array.isArray(payload.watchlist)) {
      for (const item of payload.watchlist) {
        if (item?.tmdbId && (item.mediaType === 'movie' || item.mediaType === 'tv')) {
          wlMap.set(`${item.mediaType}:${item.tmdbId}`, item);
        }
      }
    }
    const mergedWl = Array.from(wlMap.values()).slice(0, 200);
    safeWriteJson(WATCHLIST_KEY, mergedWl);

    // Merge history (deduped by mediaType + tmdbId + season + episode)
    const existingHist = guestStorage.getHistory();
    const histMap = new Map<string, WatchHistoryItem>();
    const histKey = (h: WatchHistoryItem) =>
      `${h.mediaType}:${h.tmdbId}:${h.season || 0}:${h.episode || 0}`;
    for (const item of existingHist) {
      if (item?.tmdbId && item?.mediaType) histMap.set(histKey(item), item);
    }
    if (Array.isArray(payload.history)) {
      for (const item of payload.history) {
        if (item?.tmdbId && (item.mediaType === 'movie' || item.mediaType === 'tv')) {
          const k = histKey(item);
          const prev = histMap.get(k);
          if (!prev || (item.updatedAt || '') > (prev.updatedAt || '')) {
            histMap.set(k, item);
          }
        }
      }
    }
    const mergedHist = Array.from(histMap.values())
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 50);
    safeWriteJson(HISTORY_KEY, mergedHist);

    // Merge watched episodes
    if (payload.watchedEpisodes && typeof payload.watchedEpisodes === 'object') {
      const existingEps = safeReadJson<Record<string, number[]>>(WATCHED_EPISODES_KEY, {});
      for (const [k, eps] of Object.entries(payload.watchedEpisodes)) {
        if (Array.isArray(eps)) {
          const mergedSet = new Set<number>([...(existingEps[k] || []), ...eps.filter((n) => typeof n === 'number')]);
          existingEps[k] = Array.from(mergedSet).sort((a, b) => a - b);
        }
      }
      safeWriteJson(WATCHED_EPISODES_KEY, existingEps);
    }

    // Merge favorite servers
    if (Array.isArray(payload.favoriteServers)) {
      const mergedFavs = Array.from(
        new Set([...guestStorage.getFavoriteServers(), ...payload.favoriteServers.filter((s) => typeof s === 'string')])
      );
      safeWriteJson(FAVORITE_SERVERS_KEY, mergedFavs);
    }

    // Merge title servers
    if (payload.titleServers && typeof payload.titleServers === 'object') {
      const existingMap = safeReadJson<Record<string, string>>(TITLE_SERVERS_KEY, {});
      safeWriteJson(TITLE_SERVERS_KEY, { ...payload.titleServers, ...existingMap });
    }

    return { watchlistCount: mergedWl.length, historyCount: mergedHist.length };
  },
};
