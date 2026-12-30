import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { guestStorage } from '../lib/guestStorage';
import { DiscoverFilters } from '../types';

export function useTrendingMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'trending', page],
    queryFn: () => api.getTrendingMovies(page),
  });
}

export function useTrendingAll(page = 1) {
  return useQuery({
    queryKey: ['media', 'trendingAll', page],
    queryFn: () => api.getTrendingAll(page),
  });
}

export function usePopularMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'popular', page],
    queryFn: () => api.getPopularMovies(page),
  });
}

export function useTopRatedMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'topRated', page],
    queryFn: () => api.getTopRatedMovies(page),
  });
}

export function useNowPlayingMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'nowPlaying', page],
    queryFn: () => api.getNowPlayingMovies(page),
  });
}

export function useMoviesByGenre(genreId: number, page = 1) {
  return useQuery({
    queryKey: ['movies', 'genre', genreId, page],
    queryFn: () => api.getMoviesByGenre(genreId, page),
    enabled: Boolean(genreId),
  });
}

export function useMovieDetails(id: number) {
  return useQuery({
    queryKey: ['movie', id],
    queryFn: () => api.getMovieDetails(id),
    enabled: Boolean(id),
  });
}

export function useMovieCredits(id: number) {
  return useQuery({
    queryKey: ['movie', id, 'credits'],
    queryFn: () => api.getMovieCredits(id),
    enabled: Boolean(id),
  });
}

export function useSimilarMovies(id: number) {
  return useQuery({
    queryKey: ['movie', id, 'similar'],
    queryFn: () => api.getSimilarMovies(id),
    enabled: Boolean(id),
  });
}

export function useSimilarTV(id: number) {
  return useQuery({
    queryKey: ['tv', id, 'similar'],
    queryFn: () => api.getSimilarTV(id),
    enabled: Boolean(id),
  });
}

export function useCollection(collectionId?: number) {
  return useQuery({
    queryKey: ['collection', collectionId],
    queryFn: () => api.getCollection(collectionId || 0),
    enabled: Boolean(collectionId && collectionId > 0),
    staleTime: 1000 * 60 * 30,
  });
}

export function usePopularTV(page = 1) {
  return useQuery({
    queryKey: ['tv', 'popular', page],
    queryFn: () => api.getPopularTV(page),
  });
}

export function useTopRatedTV(page = 1) {
  return useQuery({
    queryKey: ['tv', 'topRated', page],
    queryFn: () => api.getTopRatedTV(page),
  });
}

export function useTVByNetwork(networkId: number, page = 1) {
  return useQuery({
    queryKey: ['tv', 'network', networkId, page],
    queryFn: () => api.getTVByNetwork(networkId, page),
    enabled: Boolean(networkId),
  });
}

export function useTVDetails(id: number) {
  return useQuery({
    queryKey: ['tv', id],
    queryFn: () => api.getTVDetails(id),
    enabled: Boolean(id),
  });
}

export function useTVSeason(id: number, season: number) {
  return useQuery({
    queryKey: ['tv', id, 'season', season],
    queryFn: () => api.getTVSeason(id, season),
    enabled: Boolean(id && season),
  });
}

export function useTVCredits(id: number) {
  return useQuery({
    queryKey: ['tv', id, 'credits'],
    queryFn: () => api.getTVCredits(id),
    enabled: Boolean(id),
  });
}

export function useSearch(query: string, page = 1) {
  return useQuery({
    queryKey: ['search', query, page],
    queryFn: () => api.search(query, page),
    enabled: Boolean(query && query.trim().length > 0),
  });
}

export function useDiscoverMedia(filters: DiscoverFilters) {
  return useQuery({
    queryKey: [
      'discover',
      filters.mediaType,
      filters.genres?.slice().sort().join(','),
      filters.sortBy,
      filters.year,
      filters.yearRange,
      filters.minRating,
      filters.page,
    ],
    queryFn: () => api.discoverMedia(filters),
  });
}

export function usePlayback(
  type: 'movie' | 'tv',
  id: number,
  season = 1,
  episode = 1,
  options?: { startSec?: number; autoPlay?: boolean; color?: string }
) {
  return useQuery({
    queryKey: ['playback', type, id, season, episode, options?.startSec, options?.autoPlay],
    queryFn: () => {
      if (type === 'movie') {
        return api.getMovieStream(id, options);
      } else {
        return api.getEpisodeStream(id, season, episode, options);
      }
    },
    enabled: Boolean(id),
  });
}

export function useMediaVideos(type: 'movie' | 'tv', id: number) {
  return useQuery({
    queryKey: ['videos', type, id],
    queryFn: () => (type === 'movie' ? api.getMovieVideos(id) : api.getTVVideos(id)),
    enabled: Boolean(id && id > 0),
    staleTime: 1000 * 60 * 30,
  });
}

export function useWatchlist() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['watchlist'],
    queryFn: async () => {
      return guestStorage.getWatchlist();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (item: {
      tmdbId: number;
      mediaType: 'movie' | 'tv';
      title: string;
      posterPath: string | null;
      voteAverage?: number;
    }) => {
      guestStorage.toggleWatchlist(item);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist'] });
    },
  });

  return { ...query, toggleWatchlist: toggleMutation.mutate };
}

export function useHistory() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['history'],
    queryFn: async () => {
      return guestStorage.getHistory();
    },
  });

  const saveProgressMutation = useMutation({
    mutationFn: async (item: {
      tmdbId: number;
      mediaType: 'movie' | 'tv';
      title: string;
      posterPath: string | null;
      season?: number | null;
      episode?: number | null;
      progress: number;
      duration: number;
    }) => {
      guestStorage.saveHistory(item);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  return { ...query, saveProgress: saveProgressMutation.mutate };
}

export function useUpcomingMovies(page = 1) {
  return useQuery({
    queryKey: ['movies', 'upcoming', page],
    queryFn: () => api.getUpcomingMovies(page),
  });
}

export function useMediaByLanguage(
  mediaType: 'movie' | 'tv',
  language: string,
  extraGenres?: number[],
  page = 1
) {
  return useQuery({
    queryKey: ['media', 'lang', mediaType, language, extraGenres?.join(',') || '', page],
    queryFn: () => api.getMediaByLanguage(mediaType, language, extraGenres, page),
    enabled: Boolean(language),
    staleTime: 1000 * 60 * 10,
  });
}

export function usePersonDetails(personId: number) {
  return useQuery({
    queryKey: ['person', personId],
    queryFn: () => api.getPersonDetails(personId),
    enabled: Boolean(personId > 0),
  });
}

export function usePersonCredits(personId: number) {
  return useQuery({
    queryKey: ['person', personId, 'credits'],
    queryFn: () => api.getPersonCredits(personId),
    enabled: Boolean(personId > 0),
  });
}
