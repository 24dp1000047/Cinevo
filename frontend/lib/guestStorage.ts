import { WatchHistoryItem, WatchlistItem } from '../types';

const HISTORY_KEY = 'cinevo_guest_history';
const WATCHLIST_KEY = 'cinevo_guest_watchlist';
const WATCHED_EPISODES_KEY = 'cinevo_watched_episodes';
const FAVORITE_SERVERS_KEY = 'cinevo_favorite_servers';
const TITLE_SERVERS_KEY = 'cinevo_title_servers';
const USER_RATINGS_KEY = 'cinevo_user_ratings';
const ACCENT_THEME_KEY = 'cinevo_accent_theme';

export type AccentThemeId =
  | 'red'
  | 'amber'
  | 'cyan'
  | 'purple'
  | 'emerald'
  | 'pink'
  | 'orange'
  | 'ice';

export interface AccentThemeDef {
  name: string;
  tagline: string;
  hex: string;
  hexTo: string;
  rgb: string;
  bg: string;
}

export const ACCENT_THEMES: Record<AccentThemeId, AccentThemeDef> = {
  red: { name: 'Cinema Red', tagline: 'Classic bold theater vibe', hex: '#e50914', hexTo: '#b91c1c', rgb: '229 9 20', bg: '#09090b' },
  amber: { name: 'Cyber Amber', tagline: 'Warm gold & dark obsidian', hex: '#f59e0b', hexTo: '#d97706', rgb: '245 158 11', bg: '#0c0a06' },
  cyan: { name: 'Neon Cyan', tagline: 'Electric futuristic glow', hex: '#06b6d4', hexTo: '#0284c7', rgb: '6 182 212', bg: '#050b10' },
  purple: { name: 'Royal Violet', tagline: 'Midnight velvet purple', hex: '#8b5cf6', hexTo: '#6d28d9', rgb: '139 92 246', bg: '#090611' },
  emerald: { name: 'Emerald Pulse', tagline: 'Fresh neon green contrast', hex: '#10b981', hexTo: '#047857', rgb: '16 185 129', bg: '#050c09' },
  pink: { name: 'Sakura Pink', tagline: 'Vibrant rose & plum', hex: '#ec4899', hexTo: '#be185d', rgb: '236 72 153', bg: '#0e060b' },
  orange: { name: 'Solar Orange', tagline: 'Sunset flame accents', hex: '#f97316', hexTo: '#c2410c', rgb: '249 115 22', bg: '#0d0705' },
  ice: { name: 'Arctic Ice', tagline: 'Crisp electric sky blue', hex: '#38bdf8', hexTo: '#2563eb', rgb: '56 189 248', bg: '#050912' },
};

export interface UserRatingItem {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  posterPath: string | null;
  stars: number; // 1-5
  note: string;
  updatedAt: string;
}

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

  removeHistoryItem: (
    tmdbId: number,
    mediaType: 'movie' | 'tv',
    season?: number | null,
    episode?: number | null
  ): void => {
    if (typeof window === 'undefined') return;
    const history = guestStorage.getHistory();
    const filtered = history.filter((h) => {
      if (h.tmdbId !== tmdbId || h.mediaType !== mediaType) return true;
      if (mediaType === 'tv') {
        return !(h.season === season && h.episode === episode);
      }
      return false;
    });
    safeWriteJson(HISTORY_KEY, filtered);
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

  // --- Accent Theme Preference ---
  getAccentTheme: (): AccentThemeId => {
    if (typeof window === 'undefined') return 'red';
    const raw = localStorage.getItem(ACCENT_THEME_KEY) as AccentThemeId | null;
    return raw && ACCENT_THEMES[raw] ? raw : 'red';
  },

  saveAccentTheme: (theme: AccentThemeId): void => {
    if (typeof window === 'undefined') return;
    const def = ACCENT_THEMES[theme] || ACCENT_THEMES.red;
    try {
      localStorage.setItem(ACCENT_THEME_KEY, theme);
    } catch {
      // Ignore storage error
    }
    const root = document.documentElement.style;
    root.setProperty('--brand-red', def.hex);
    root.setProperty('--brand-accent-to', def.hexTo);
    root.setProperty('--brand-red-rgb', def.rgb);
    root.setProperty('--background', def.bg);
  },

  // --- Personal Ratings & Notes ---
  getAllUserRatings: (): UserRatingItem[] => {
    const map = safeReadJson<Record<string, UserRatingItem>>(USER_RATINGS_KEY, {});
    return Object.values(map).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  },

  getUserRating: (mediaType: 'movie' | 'tv', tmdbId: number): UserRatingItem | null => {
    const map = safeReadJson<Record<string, UserRatingItem>>(USER_RATINGS_KEY, {});
    return map[`${mediaType}:${tmdbId}`] || null;
  },

  saveUserRating: (item: Omit<UserRatingItem, 'updatedAt'>): void => {
    const map = safeReadJson<Record<string, UserRatingItem>>(USER_RATINGS_KEY, {});
    const key = `${item.mediaType}:${item.tmdbId}`;
    if (item.stars <= 0) {
      delete map[key];
    } else {
      map[key] = { ...item, updatedAt: new Date().toISOString() };
    }
    safeWriteJson(USER_RATINGS_KEY, map);
  },
};
