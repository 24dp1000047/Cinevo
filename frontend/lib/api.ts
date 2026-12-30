import axios from 'axios';
import {
  Movie,
  TVShow,
  SeasonDetails,
  MediaCredits,
  PlaybackResponse,
  WatchlistItem,
  WatchHistoryItem,
  StreamServer,
  StreamSource,
  Genre,
  DiscoverFilters,
  DiscoverSortOption,
  VideoResult,
} from '../types';
import { guestStorage } from './guestStorage';

export const MOVIE_GENRES: Genre[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

export const TV_GENRES: Genre[] = [
  { id: 10759, name: 'Action & Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 10762, name: 'Kids' },
  { id: 9648, name: 'Mystery' },
  { id: 10763, name: 'News' },
  { id: 10764, name: 'Reality' },
  { id: 10765, name: 'Sci-Fi & Fantasy' },
  { id: 10766, name: 'Soap' },
  { id: 10767, name: 'Talk' },
  { id: 10768, name: 'War & Politics' },
  { id: 37, name: 'Western' },
];

export interface MoodPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  mediaType: 'movie' | 'tv';
  genres: number[];
  minRating?: number;
  sortBy?: DiscoverSortOption;
}

export const DISCOVER_PRESETS: MoodPreset[] = [
  {
    id: 'critically-acclaimed',
    name: 'Top Masterpieces',
    description: 'Universally acclaimed cinema rated 8.0+ ★',
    icon: 'trophy',
    mediaType: 'movie',
    genres: [],
    minRating: 8.0,
    sortBy: 'vote_average.desc',
  },
  {
    id: 'cyberpunk-scifi',
    name: 'Sci-Fi & Cosmic',
    description: 'Mind-bending journeys & cosmic worlds',
    icon: 'sparkles',
    mediaType: 'movie',
    genres: [878],
    minRating: 7.0,
    sortBy: 'popularity.desc',
  },
  {
    id: 'adrenaline-action',
    name: 'Pure Adrenaline',
    description: 'High-octane blockbusters & thrilling chases',
    icon: 'zap',
    mediaType: 'movie',
    genres: [28, 53],
    sortBy: 'popularity.desc',
  },
  {
    id: 'binge-series',
    name: 'Binge-Worthy TV',
    description: 'Captivating serialized television drama',
    icon: 'tv',
    mediaType: 'tv',
    genres: [18, 9648],
    minRating: 7.5,
    sortBy: 'popularity.desc',
  },
  {
    id: 'animation-magic',
    name: 'Anime & Animation',
    description: 'Visually stunning animated spectacles',
    icon: 'film',
    mediaType: 'movie',
    genres: [16],
    minRating: 7.0,
    sortBy: 'popularity.desc',
  },
  {
    id: 'midnight-horror',
    name: 'Horror & Thrills',
    description: 'Supernatural chills & tension',
    icon: 'flame',
    mediaType: 'movie',
    genres: [27, 53],
    sortBy: 'popularity.desc',
  },
];

const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY || 'a9747fa4c63043ac63a74fbb0c0000ae';
const DEFAULT_PAGES_PROXY_URL = 'https://cinevo-1rf.pages.dev/tmdb';
const DIRECT_TMDB_URL = 'https://api.themoviedb.org/3';

function parseProxyList(single?: string, list?: string): string[] {
  const raw: string[] = [];
  if (single?.trim()) raw.push(single.trim());
  if (list?.trim()) {
    for (const entry of list.split(',')) {
      if (entry.trim()) raw.push(entry.trim());
    }
  }
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of raw) {
    const clean = item.replace(/\/+$/, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
  }
  return normalized;
}

const TMDB_BASE_URLS: string[] = (() => {
  const configured = parseProxyList(
    process.env.NEXT_PUBLIC_TMDB_PROXY_URL,
    process.env.NEXT_PUBLIC_TMDB_PROXY_URLS
  );
  if (!configured.includes(DEFAULT_PAGES_PROXY_URL)) {
    configured.push(DEFAULT_PAGES_PROXY_URL);
  }
  if (!configured.includes(DIRECT_TMDB_URL)) {
    configured.push(DIRECT_TMDB_URL);
  }
  return configured;
})();

let activeTmdbBaseIndex = 0;

const tmdbClient = axios.create({
  baseURL: TMDB_BASE_URLS[0],
  timeout: 6000,
  params: {
    api_key: TMDB_API_KEY,
  },
});

tmdbClient.interceptors.request.use((config) => {
  const retryConfig = config as typeof config & { __triedBases?: string[] };
  if (!retryConfig.__triedBases) {
    config.baseURL = TMDB_BASE_URLS[activeTmdbBaseIndex];
  }
  return config;
});

tmdbClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as
      | (import('axios').InternalAxiosRequestConfig & { __triedBases?: string[] })
      | undefined;
    if (!config || TMDB_BASE_URLS.length <= 1) {
      return Promise.reject(error);
    }

    const status: number | undefined = error?.response?.status;
    const contentType: string = String(error?.response?.headers?.['content-type'] || '');
    const isHtmlErrorPage = status === 404 && contentType.includes('text/html');
    // Retry on network blocks/timeouts (no status), ISP block pages (403), missing proxy route (404 HTML), rate limits (429), or upstream 5xx
    const shouldFailover =
      status === undefined ||
      status === 403 ||
      isHtmlErrorPage ||
      status === 429 ||
      status >= 500;
    if (!shouldFailover) {
      return Promise.reject(error);
    }

    const currentBase = (config.baseURL || TMDB_BASE_URLS[activeTmdbBaseIndex]).replace(/\/+$/, '');
    const tried = new Set<string>(config.__triedBases || []);
    tried.add(currentBase);

    const nextIndex = TMDB_BASE_URLS.findIndex((url) => !tried.has(url));
    if (nextIndex === -1) {
      return Promise.reject(error);
    }

    const nextBase = TMDB_BASE_URLS[nextIndex];
    activeTmdbBaseIndex = nextIndex;
    config.__triedBases = Array.from(tried);
    config.baseURL = nextBase;

    return tmdbClient.request(config);
  }
);

const VIDKING_BASE = 'https://www.vidking.net/embed';

export const getEmbedUrl = (
  selectedServer: string,
  params: {
    tmdbId: number;
    season?: number;
    episode?: number;
    startSec?: number;
    autoPlay?: boolean;
    color?: string;
  }
): string => {
  const { tmdbId, season = 1, episode = 1, startSec = 0, autoPlay = true, color = 'e50914' } = params;
  const isTV = Boolean(params.season && params.episode);
  const timeParamVidKing = startSec > 0 ? `&t=${startSec}` : '';

  switch (selectedServer) {
    case 'indian-hindi': {
      const startParam = startSec > 0 ? `&t=${startSec}` : '';
      return isTV
        ? `https://web.screenscape.fun/embed?tmdb=${tmdbId}&type=tv&season=${season}&episode=${episode}${startParam}`
        : `https://web.screenscape.fun/embed?tmdb=${tmdbId}&type=movie${startParam}`;
    }

    case 'vidrift':
      return isTV
        ? `https://embed.vidrift.net/embed/tv/${tmdbId}/${season}/${episode}?brandColor=${color}&hide=next`
        : `https://embed.vidrift.net/embed/movie/${tmdbId}?brandColor=${color}&hide=next`;

    case 'cinezo':
      return isTV
        ? `https://cinezo.st/tv/${tmdbId}?season=${season}&episode=${episode}`
        : `https://cinezo.st/movie/${tmdbId}`;

    case 'cinesrc':
      return isTV
        ? `https://cinesrc.st/embed/tv/${tmdbId}?s=${season}&e=${episode}`
        : `https://cinesrc.st/embed/movie/${tmdbId}`;

    case 'peestream':
      return isTV
        ? `https://pstream.mov/embed/tmdb-tv-${tmdbId}/${season}/${episode}`
        : `https://pstream.mov/embed/tmdb-movie-${tmdbId}`;

    case 'flaxmovies':
      return isTV
        ? `https://flaxmovies.xyz/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://flaxmovies.xyz/embed/movie/${tmdbId}`;

    case 'moviesapi':
      return isTV
        ? `https://moviesapi.club/tv/${tmdbId}-${season}-${episode}`
        : `https://moviesapi.club/movie/${tmdbId}`;

    case 'vidlink':
      return isTV
        ? `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?primaryColor=${color}&autoplay=true&nextbutton=true${startSec > 0 ? `&start=${startSec}` : ''}`
        : `https://vidlink.pro/movie/${tmdbId}?primaryColor=${color}&autoplay=true${startSec > 0 ? `&start=${startSec}` : ''}`;

    case 'vidsrc-embed':
      return isTV
        ? `https://vidsrc.xyz/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidsrc.xyz/embed/movie/${tmdbId}`;

    case 'videasy':
      return isTV
        ? `https://player.videasy.net/tv/${tmdbId}/${season}/${episode}?color=${color}`
        : `https://player.videasy.net/movie/${tmdbId}?color=${color}`;

    case '111movies':
      return isTV
        ? `https://111movies.com/tv/${tmdbId}/${season}/${episode}`
        : `https://111movies.com/movie/${tmdbId}`;

    case 'vidzee':
      return isTV
        ? `https://player.vidzee.wtf/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://player.vidzee.wtf/embed/movie/${tmdbId}`;

    case 'vidsrc':
      return isTV
        ? `https://vidsrc.to/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidsrc.to/embed/movie/${tmdbId}`;

    case '2embed':
      return isTV
        ? `https://www.2embed.cc/embedtv/${tmdbId}&s=${season}&e=${episode}`
        : `https://www.2embed.cc/embed/${tmdbId}`;

    case 'mapple':
      return isTV
        ? `https://mapple.fun/watch/tv/${tmdbId}-${season}-${episode}`
        : `https://mapple.fun/watch/movie/${tmdbId}`;

    case 'primesrc':
      return isTV
        ? `https://primesrc.me/embed/tv?tmdb=${tmdbId}&season=${season}&episode=${episode}`
        : `https://primesrc.me/embed/movie?tmdb=${tmdbId}`;

    case 'multiembed':
      return isTV
        ? `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1&s=${season}&e=${episode}`
        : `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1`;

    case 'autoembed':
      return isTV
        ? `https://autoembed.me/tv/tmdb/${tmdbId}-${season}-${episode}`
        : `https://autoembed.me/movie/tmdb/${tmdbId}`;

    case 'vixsrc':
      return isTV
        ? `https://vixsrc.to/tv/${tmdbId}/${season}/${episode}`
        : `https://vixsrc.to/movie/${tmdbId}`;

    case 'vidlove':
      return isTV
        ? `https://vidlove.to/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidlove.to/embed/movie/${tmdbId}`;

    case 'vidfast':
      return isTV
        ? `https://vidfast.vc/tv/${tmdbId}/${season}/${episode}?autoPlay=true`
        : `https://vidfast.vc/movie/${tmdbId}?autoPlay=true`;

    case 'filmu':
      return isTV
        ? `https://filmu.in/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://filmu.in/embed/movie/${tmdbId}`;

    case 'vidcore':
      return isTV
        ? `https://vidcore.org/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidcore.org/embed/movie/${tmdbId}`;

    case 'vaplayer':
      return isTV
        ? `https://vaplayer.ru/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vaplayer.ru/embed/movie/${tmdbId}`;

    case 'vares':
      return isTV
        ? `https://vares.me/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vares.me/embed/movie/${tmdbId}`;

    case 'vidking':
      return isTV
        ? `${VIDKING_BASE}/tv/${tmdbId}/${season}/${episode}?color=${color}&autoPlay=${autoPlay}&nextEpisode=true&episodeSelector=true${timeParamVidKing}`
        : `${VIDKING_BASE}/movie/${tmdbId}?color=${color}&autoPlay=${autoPlay}${timeParamVidKing}`;

    case 'vidbolt':
      return isTV
        ? `https://vidbolt.net/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidbolt.net/embed/movie/${tmdbId}`;

    case 'vidnest':
      return isTV
        ? `https://vidnest.fun/tv/${tmdbId}/${season}/${episode}`
        : `https://vidnest.fun/movie/${tmdbId}`;

    case 'vidsrcsu':
      return isTV
        ? `https://vidsrc.su/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidsrc.su/embed/movie/${tmdbId}`;

    case 'vidsrcme':
      return isTV
        ? `https://vidsrcme.ru/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidsrcme.ru/embed/movie/${tmdbId}`;

    case 'vidqueen':
      return isTV
        ? `https://vidqueen.st/embed/tv/${tmdbId}/${season}/${episode}?autoplay=true`
        : `https://vidqueen.st/embed/movie/${tmdbId}?autoplay=true`;

    case 'vidmario':
      return isTV
        ? `https://player.vidmario.net/embed/tv/${tmdbId}/${season}/${episode}?autoplay=true`
        : `https://player.vidmario.net/embed/movie/${tmdbId}?autoplay=true`;

    case 'vidora':
      return isTV
        ? `https://vidora.ac/tv/${tmdbId}/${season}/${episode}`
        : `https://vidora.ac/movie/${tmdbId}`;

    case '1embed':
      return isTV
        ? `https://1embed.net/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://1embed.net/embed/movie/${tmdbId}`;

    default:
      return isTV
        ? `https://cinesrc.st/embed/tv/${tmdbId}?s=${season}&e=${episode}`
        : `https://cinesrc.st/embed/movie/${tmdbId}`;
  }
};

const SERVER_DEFINITIONS: Array<{
  id: string;
  name: string;
  quality?: string;
  features: string;
  icon: StreamServer['icon'];
}> = [
    { id: 'cinezo', name: 'Cinezo (No Ads)', quality: '4K UHD', features: 'Ad-free high-speed stream', icon: 'sparkles' },
    { id: 'cinesrc', name: 'CineSrc (No Ads)', quality: '4K UHD', features: 'Ad-free multi-server stream', icon: 'flame' },
    { id: 'vidqueen', name: 'VidQueen', quality: '4K UHD', features: '4K Ultra HD multi-server player', icon: 'sparkles' },
    { id: 'vidmario', name: 'VidMario', quality: '4K UHD', features: '4K Ultra HD adaptive player', icon: 'sparkles' },
    { id: 'vidora', name: 'Vidora', quality: '4K UHD', features: 'Fast 4K & HD mirror player', icon: 'monitor' },
    { id: 'indian-hindi', name: '#1 Indian (Hindi/Dubbed)', quality: 'HD/4K', features: 'Hindi, Indian & dubbed audio streams', icon: 'flame' },
    { id: 'vidrift', name: 'VidRift', quality: 'HD/4K', features: 'Fast clean embed player', icon: 'sparkles' },
    { id: 'peestream', name: 'PeeStream (No Ads)', features: 'Clean ad-free player', icon: 'zap' },
    { id: 'flaxmovies', name: 'FlaxMovies (No Ads)', features: 'Ad-free HD playback with subtitles', icon: 'play' },
    { id: 'moviesapi', name: 'MoviesAPI (No Ads)', features: 'Ad-free multi-quality HLS', icon: 'server' },
    { id: 'vidlink', name: 'VidLink', features: 'Ultra-fast CDN & instant seeking', icon: 'sparkles' },
    { id: 'vidsrc-embed', name: 'VidSrc Embed', features: 'Reliable primary embed mirror', icon: 'globe' },
    { id: 'videasy', name: 'VidEasy', features: 'Fast adaptive player', icon: 'zap' },
    { id: '111movies', name: '111Movies', features: 'Multi-source fallback mirror', icon: 'layers' },
    { id: 'vidzee', name: 'VidZee', features: 'High-bitrate HD stream', icon: 'flame' },
    { id: 'vidsrc', name: 'VidSrc', features: 'Classic multi-mirror source', icon: 'globe' },
    { id: '2embed', name: '2Embed', features: 'Wide catalog backup server', icon: 'layers' },
    { id: 'mapple', name: 'Mapple', features: 'Clean minimalist player', icon: 'play' },
    { id: 'primesrc', name: 'PrimeSrc', features: 'Multi-provider aggregator', icon: 'sparkles' },
    { id: 'multiembed', name: 'MultiEmbed', features: 'Deep archive & classic releases', icon: 'monitor' },
    { id: 'autoembed', name: 'AutoEmbed', features: 'Automated TMDB server routing', icon: 'radio' },
    { id: 'vixsrc', name: 'VixSrc', features: 'Fast direct HLS embed', icon: 'zap' },
    { id: 'vidlove', name: 'VidLove', features: 'HD backup streaming server', icon: 'play' },
    { id: 'vidfast', name: 'VidFast', features: 'Low-latency fast start player', icon: 'flame' },
    { id: 'filmu', name: 'Filmu', features: 'Alternative HD mirror', icon: 'server' },
    { id: 'vidcore', name: 'VidCore', features: 'Modern HTML5 stream engine', icon: 'sparkles' },
    { id: 'vaplayer', name: 'VAPlayer', features: 'International audio & subs', icon: 'globe' },
    { id: 'vares', name: 'Vares', features: 'Lightweight backup player', icon: 'radio' },
    { id: 'vidking', name: 'VidKing', features: '1080p bufferless player', icon: 'zap' },
    { id: 'vidbolt', name: 'VidBolt', features: 'High-speed CDN mirror', icon: 'flame' },
    { id: 'vidnest', name: 'VidNest', features: 'Multi-language subtitle support', icon: 'layers' },
    { id: 'vidsrcsu', name: 'VidSrc.su', features: 'Multi-audio & subtitle tracks', icon: 'globe' },
    { id: 'vidsrcme', name: 'VidSrc.me', features: 'Deep international archive', icon: 'play' },
    { id: '1embed', name: '1Embed', features: 'Universal fallback embed', icon: 'server' },
  ];

export const generateServers = (
  tmdbId: number,
  season?: number,
  episode?: number,
  options?: { startSec?: number; autoPlay?: boolean; color?: string }
): StreamServer[] => {
  const params = { tmdbId, season, episode, ...options };

  return SERVER_DEFINITIONS.map((srv) => ({
    id: srv.id,
    name: srv.name,
    quality: srv.quality,
    features: srv.features,
    type: 'embed' as const,
    icon: srv.icon,
    url: getEmbedUrl(srv.id, params),
  }));
};

const defaultSources: StreamSource[] = [
  {
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    type: 'hls',
    quality: 'auto',
    server: 'Primary HLS Edge',
  },
  {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    type: 'mp4',
    quality: '1080p',
    server: 'Direct CDN Fallback',
  },
];

const FALLBACK_MOVIES: Movie[] = [
  {
    id: 1003596,
    title: 'Avengers: Doomsday',
    overview: 'Beloved heroes from distinct universes are set on a deadly collision course and face an existential threat unlike anything they have ever encountered.',
    poster_path: null,
    backdrop_path: null,
    release_date: '2026-12-18',
    vote_average: 7.8,
    vote_count: 1200,
    popularity: 450.0,
    genre_ids: [28, 12, 878],
    runtime: 155,
    media_type: 'movie',
  },
  {
    id: 83533,
    title: 'Avatar: Fire and Ash',
    overview: 'Jake and Neytiri\'s family grapples with grief after Neteyam\'s death, encountering a new, aggressive Na\'vi tribe, the Ash People.',
    poster_path: '/g96wadhHzlo3NRZRzkAOkLW0dN0.jpg',
    backdrop_path: '/3V4kLQg0kSqPLctI5ziYWabAZYF.jpg',
    release_date: '2025-12-19',
    vote_average: 7.6,
    vote_count: 3400,
    popularity: 380.0,
    genre_ids: [878, 12, 14],
    runtime: 192,
    media_type: 'movie',
  },
  {
    id: 950387,
    title: 'A Minecraft Movie',
    overview: 'Four misfits find themselves struggling with ordinary problems when they are suddenly pulled through a mysterious portal into the Overworld.',
    poster_path: '/yFHHfHcUgGAxziP1C3lLt0q2T4s.jpg',
    backdrop_path: '/2Nti3gYAX513wvhp8IiLL6ZDyOm.jpg',
    release_date: '2025-04-04',
    vote_average: 6.5,
    vote_count: 2100,
    popularity: 310.0,
    genre_ids: [10751, 35, 12, 14],
    runtime: 101,
    media_type: 'movie',
  },
  {
    id: 533535,
    title: 'Deadpool & Wolverine',
    overview: 'A listless Wade Wilson toils away in civilian life until his homeworld faces an existential threat, forcing him to team up with Wolverine.',
    poster_path: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    backdrop_path: '/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg',
    release_date: '2024-07-24',
    vote_average: 7.7,
    vote_count: 6800,
    popularity: 290.0,
    genre_ids: [28, 35, 878],
    runtime: 128,
    media_type: 'movie',
  },
  {
    id: 157336,
    title: 'Interstellar',
    overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel.',
    poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    release_date: '2014-11-05',
    vote_average: 8.4,
    vote_count: 35000,
    popularity: 120.0,
    genre_ids: [12, 18, 878],
    runtime: 169,
    media_type: 'movie',
  },
];

const FALLBACK_TV: TVShow[] = [
  {
    id: 100088,
    name: 'The Last of Us',
    overview: 'Twenty years after modern civilization has been destroyed, Joel, a hardened survivor, is hired to smuggle Ellie out of an oppressive quarantine zone.',
    poster_path: '/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg',
    backdrop_path: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
    first_air_date: '2023-01-15',
    vote_average: 8.6,
    vote_count: 5400,
    popularity: 260.0,
    genre_ids: [18],
    number_of_seasons: 2,
    media_type: 'tv',
  },
  {
    id: 1399,
    name: 'Game of Thrones',
    overview: 'Seven noble families fight for control of the mythical land of Westeros. Friction between the houses leads to full-scale war.',
    poster_path: '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg',
    backdrop_path: '/zZqpAXxVSBtxV9qPBcscfXBcL2w.jpg',
    first_air_date: '2011-04-17',
    vote_average: 8.4,
    vote_count: 24000,
    popularity: 130.0,
    genre_ids: [10765, 18, 10759],
    number_of_seasons: 8,
    media_type: 'tv',
  },
  {
    id: 1396,
    name: 'Breaking Bad',
    overview: 'Walter White, a New Mexico chemistry teacher, is diagnosed with Stage III cancer and given a prognosis of only two years left to live.',
    poster_path: '/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    backdrop_path: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    first_air_date: '2008-01-20',
    vote_average: 8.9,
    vote_count: 14000,
    popularity: 125.0,
    genre_ids: [18, 80],
    number_of_seasons: 5,
    media_type: 'tv',
  },
];

export const api = {
  // Movies
  getTrendingMovies: async (page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/trending/movie/day', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_MOVIES : [];
    }
  },
  // Mixed Trending (latest movies + TV series)
  getTrendingAll: async (page = 1): Promise<(Movie | TVShow)[]> => {
    try {
      const res = await tmdbClient.get('/trending/all/day', { params: { page } });
      return (res.data.results || []).filter(
        (item: any) => item.media_type === 'movie' || item.media_type === 'tv'
      );
    } catch {
      if (page !== 1) return [];
      const mixed: (Movie | TVShow)[] = [];
      const maxLen = Math.max(FALLBACK_MOVIES.length, FALLBACK_TV.length);
      for (let i = 0; i < maxLen; i++) {
        if (FALLBACK_MOVIES[i]) mixed.push({ ...FALLBACK_MOVIES[i], media_type: 'movie' });
        if (FALLBACK_TV[i]) mixed.push({ ...FALLBACK_TV[i], media_type: 'tv' });
      }
      return mixed;
    }
  },
  getPopularMovies: async (page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/movie/popular', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_MOVIES : [];
    }
  },
  getTopRatedMovies: async (page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/movie/top_rated', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_MOVIES : [];
    }
  },
  getNowPlayingMovies: async (page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/movie/now_playing', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_MOVIES : [];
    }
  },
  getMovieDetails: async (id: number): Promise<Movie> => {
    try {
      const res = await tmdbClient.get(`/movie/${id}`);
      return res.data;
    } catch {
      return (
        FALLBACK_MOVIES.find((m) => m.id === id) || {
          ...FALLBACK_MOVIES[0],
          id,
          title: `Movie #${id}`,
          overview: 'Metadata temporarily unavailable. You can still stream this title using the source servers.',
        }
      );
    }
  },
  getMovieCredits: async (id: number): Promise<MediaCredits> => {
    try {
      const res = await tmdbClient.get(`/movie/${id}/credits`);
      return res.data;
    } catch {
      return { id, cast: [] };
    }
  },
  getSimilarMovies: async (id: number): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get(`/movie/${id}/similar`);
      return res.data.results || [];
    } catch {
      return [];
    }
  },
  getSimilarTV: async (id: number): Promise<TVShow[]> => {
    try {
      const res = await tmdbClient.get(`/tv/${id}/similar`);
      return res.data.results || [];
    } catch {
      return [];
    }
  },
  getCollection: async (
    collectionId: number
  ): Promise<{ id: number; name: string; parts: Movie[] } | null> => {
    if (!collectionId) return null;
    try {
      const res = await tmdbClient.get(`/collection/${collectionId}`);
      const parts: Movie[] = (res.data?.parts || [])
        .map((p: any) => ({ ...p, media_type: 'movie' as const }))
        .sort((a: Movie, b: Movie) =>
          (a.release_date || '9999-12-31').localeCompare(b.release_date || '9999-12-31')
        );
      return {
        id: res.data.id,
        name: res.data.name || 'Collection',
        parts,
      };
    } catch {
      return null;
    }
  },
  getMoviesByGenre: async (genreId: number, page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/discover/movie', {
        params: { with_genres: genreId, sort_by: 'popularity.desc', page },
      });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_MOVIES : [];
    }
  },

  // TV Shows
  getPopularTV: async (page = 1): Promise<TVShow[]> => {
    try {
      const res = await tmdbClient.get('/tv/popular', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_TV : [];
    }
  },
  getTopRatedTV: async (page = 1): Promise<TVShow[]> => {
    try {
      const res = await tmdbClient.get('/tv/top_rated', { params: { page } });
      return res.data.results || [];
    } catch {
      return page === 1 ? FALLBACK_TV : [];
    }
  },
  getTVByNetwork: async (networkId: number, page = 1): Promise<TVShow[]> => {
    try {
      const res = await tmdbClient.get('/discover/tv', {
        params: { with_networks: networkId, sort_by: 'popularity.desc', page },
      });
      return (res.data.results || []).map((item: any) => ({ ...item, media_type: 'tv' as const }));
    } catch {
      return page === 1 ? FALLBACK_TV : [];
    }
  },
  getByWatchProvider: async (
    mediaType: 'movie' | 'tv',
    watchProviderId: number,
    page = 1,
    networkId?: number
  ): Promise<(Movie | TVShow)[]> => {
    try {
      const endpoint = mediaType === 'tv' ? '/discover/tv' : '/discover/movie';
      const res = await tmdbClient.get(endpoint, {
        params: {
          with_watch_providers: watchProviderId,
          watch_region: 'US',
          sort_by: 'popularity.desc',
          page,
        },
      });
      const results = res.data.results || [];
      if (results.length > 0) {
        return results.map((item: any) => ({ ...item, media_type: mediaType }));
      }
      if (mediaType === 'tv' && networkId) {
        return await api.getTVByNetwork(networkId, page);
      }
      return [];
    } catch {
      if (mediaType === 'tv' && networkId) {
        return await api.getTVByNetwork(networkId, page);
      }
      return page === 1 ? (mediaType === 'tv' ? FALLBACK_TV : FALLBACK_MOVIES) : [];
    }
  },
  getTVDetails: async (id: number): Promise<TVShow> => {
    try {
      const res = await tmdbClient.get(`/tv/${id}`);
      return res.data;
    } catch {
      return (
        FALLBACK_TV.find((t) => t.id === id) || {
          ...FALLBACK_TV[0],
          id,
          name: `Series #${id}`,
          overview: 'Metadata temporarily unavailable. You can still stream this series using the source servers.',
        }
      );
    }
  },
  getTVSeason: async (id: number, season: number): Promise<SeasonDetails> => {
    try {
      const res = await tmdbClient.get(`/tv/${id}/season/${season}`);
      return res.data;
    } catch {
      return {
        id: season,
        season_number: season,
        name: `Season ${season}`,
        overview: '',
        poster_path: null,
        air_date: '',
        episodes: Array.from({ length: 10 }, (_, idx) => ({
          id: season * 100 + idx + 1,
          name: `Episode ${idx + 1}`,
          overview: '',
          still_path: null,
          air_date: '',
          episode_number: idx + 1,
          season_number: season,
          vote_average: 0,
        })),
      };
    }
  },
  getTVCredits: async (id: number): Promise<MediaCredits> => {
    try {
      const res = await tmdbClient.get(`/tv/${id}/credits`);
      return res.data;
    } catch {
      return { id, cast: [] };
    }
  },

  // Search (with franchise collection expansion in chronological order + relevance for non-franchise queries)
  search: async (query: string, page = 1): Promise<(Movie | TVShow)[]> => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];

    const searchFallbackCatalog = (): (Movie | TVShow)[] => {
      if (page > 1) return [];
      const movieHits: Movie[] = FALLBACK_MOVIES.filter(
        (m) =>
          (m.title || '').toLowerCase().includes(normalizedQuery) ||
          (m.overview || '').toLowerCase().includes(normalizedQuery)
      ).map((m) => ({ ...m, media_type: 'movie' as const }));
      const tvHits: TVShow[] = FALLBACK_TV.filter(
        (t) =>
          (t.name || '').toLowerCase().includes(normalizedQuery) ||
          (t.overview || '').toLowerCase().includes(normalizedQuery)
      ).map((t) => ({ ...t, media_type: 'tv' as const }));
      return [...movieHits, ...tvHits];
    };

    try {
      const apiQuery = query.trim();
      let rawResults: (Movie | TVShow)[] = [];

      try {
        const res = await tmdbClient.get('/search/multi', {
          params: { query: apiQuery, page, include_adult: false },
        });
        rawResults = (res.data.results || []).filter(
          (item: any) => item.media_type === 'movie' || item.media_type === 'tv'
        );
      } catch {
        // Secondary fallback: query movie and tv endpoints separately
        const [movieRes, tvRes] = await Promise.allSettled([
          tmdbClient.get('/search/movie', { params: { query: apiQuery, page, include_adult: false } }),
          tmdbClient.get('/search/tv', { params: { query: apiQuery, page, include_adult: false } }),
        ]);
        const movies: Movie[] =
          movieRes.status === 'fulfilled'
            ? (movieRes.value.data.results || []).map((m: any) => ({ ...m, media_type: 'movie' as const }))
            : [];
        const shows: TVShow[] =
          tvRes.status === 'fulfilled'
            ? (tvRes.value.data.results || []).map((t: any) => ({ ...t, media_type: 'tv' as const }))
            : [];
        rawResults = [...movies, ...shows];
        if (rawResults.length === 0 && movieRes.status === 'rejected' && tvRes.status === 'rejected') {
          return searchFallbackCatalog();
        }
      }

      if (rawResults.length === 0 && page === 1) {
        // Typo/fuzzy fallback for queries like "panchat" -> "panch" (matches "Panchayat")
        const fuzzyCandidates: string[] = [];
        if (apiQuery.length >= 6) {
          fuzzyCandidates.push(apiQuery.slice(0, apiQuery.length - 2));
        }
        if (apiQuery.length >= 5) {
          fuzzyCandidates.push(apiQuery.slice(0, Math.max(4, Math.floor(apiQuery.length * 0.65))));
        }
        if (apiQuery.length >= 4 && !apiQuery.includes(' ')) {
          fuzzyCandidates.push(apiQuery.slice(0, 4));
        }
        const uniqueFuzzy = Array.from(new Set(fuzzyCandidates)).filter(
          (c) => c.length >= 3 && c.toLowerCase() !== normalizedQuery
        );

        for (const candidate of uniqueFuzzy) {
          try {
            const fuzzyRes = await tmdbClient.get('/search/multi', {
              params: { query: candidate, page: 1, include_adult: false },
            });
            const hits: (Movie | TVShow)[] = (fuzzyRes.data.results || []).filter(
              (item: any) => item.media_type === 'movie' || item.media_type === 'tv'
            );
            if (hits.length > 0) {
              rawResults = hits;
              break;
            }
          } catch {
            // Continue to next candidate
          }
        }
      }

      if (rawResults.length === 0 && page === 1) {
        return searchFallbackCatalog();
      }

      const getDateKey = (item: Movie | TVShow) =>
        (item as Movie).release_date || (item as TVShow).first_air_date || '9999-12-31';

      // On page 1, if the top match is a movie (or top 2 has a movie matching query),
      // expand its TMDB collection so every part of the franchise appears in chronological order.
      if (page === 1 && rawResults.length > 0) {
        const candidateMovie =
          rawResults[0]?.media_type === 'movie'
            ? rawResults[0]
            : rawResults.slice(0, 3).find((item) => {
              if (item.media_type !== 'movie') return false;
              const title = ((item as Movie).title || '').toLowerCase();
              return title.includes(normalizedQuery);
            });

        if (candidateMovie) {
          try {
            const detailsRes = await tmdbClient.get(`/movie/${candidateMovie.id}`);
            const collectionId = detailsRes.data?.belongs_to_collection?.id;
            if (collectionId) {
              const colRes = await tmdbClient.get(`/collection/${collectionId}`);
              const parts: Movie[] = (colRes.data?.parts || []).map((p: any) => ({
                ...p,
                media_type: 'movie' as const,
              }));

              const seen = new Set<string>();
              const sortedParts = [...parts]
                .sort((a, b) => getDateKey(a).localeCompare(getDateKey(b)))
                .filter((part) => {
                  const key = `movie-${part.id}`;
                  if (seen.has(key)) return false;
                  seen.add(key);
                  return true;
                });

              const remaining = rawResults.filter(
                (item) => !seen.has(`${item.media_type}-${item.id}`)
              );

              // If top result was a TV show (e.g. "Avatar" TV vs Movie), keep non-collection matches after franchise parts
              return [...sortedParts, ...remaining];
            }
          } catch {
            // Fall through to standard results
          }
        }
      }

      return rawResults;
    } catch {
      return searchFallbackCatalog();
    }
  },

  // Discover & Genre Explorer
  discoverMedia: async (filters: DiscoverFilters): Promise<(Movie | TVShow)[]> => {
    const {
      mediaType = 'movie',
      genres = [],
      sortBy = 'popularity.desc',
      year,
      yearRange,
      minRating,
      page = 1,
    } = filters;

    const endpoint = mediaType === 'tv' ? '/discover/tv' : '/discover/movie';
    const params: Record<string, any> = {
      page,
      sort_by: sortBy,
    };

    if (genres && genres.length > 0) {
      params.with_genres = genres.join(',');
    }

    if (minRating && minRating > 0) {
      params['vote_average.gte'] = minRating;
      params['vote_count.gte'] = 50;
    } else if (sortBy === 'vote_average.desc') {
      params['vote_count.gte'] = 100;
    }

    if (year) {
      if (mediaType === 'movie') {
        params.primary_release_year = year;
      } else {
        params.first_air_date_year = year;
      }
    } else if (yearRange && yearRange !== 'all') {
      const isMovie = mediaType === 'movie';
      const gteKey = isMovie ? 'primary_release_date.gte' : 'first_air_date.gte';
      const lteKey = isMovie ? 'primary_release_date.lte' : 'first_air_date.lte';

      switch (yearRange) {
        case '2025':
          if (isMovie) params.primary_release_year = 2025;
          else params.first_air_date_year = 2025;
          break;
        case '2024':
          if (isMovie) params.primary_release_year = 2024;
          else params.first_air_date_year = 2024;
          break;
        case '2023':
          if (isMovie) params.primary_release_year = 2023;
          else params.first_air_date_year = 2023;
          break;
        case '2022':
          if (isMovie) params.primary_release_year = 2022;
          else params.first_air_date_year = 2022;
          break;
        case '2020s':
          params[gteKey] = '2020-01-01';
          params[lteKey] = '2029-12-31';
          break;
        case '2010s':
          params[gteKey] = '2010-01-01';
          params[lteKey] = '2019-12-31';
          break;
        case '2000s':
          params[gteKey] = '2000-01-01';
          params[lteKey] = '2009-12-31';
          break;
        case '1990s':
          params[gteKey] = '1990-01-01';
          params[lteKey] = '1999-12-31';
          break;
        case 'classic':
          params[lteKey] = '1989-12-31';
          break;
      }
    }

    try {
      const res = await tmdbClient.get(endpoint, { params });
      const results = res.data.results || [];
      return results.map((item: any) => ({
        ...item,
        media_type: mediaType,
      }));
    } catch (err) {
      console.warn('TMDB Discover failed, falling back to popular list:', err);
      return mediaType === 'tv'
        ? await api.getPopularTV(page)
        : await api.getPopularMovies(page);
    }
  },

  // Trailers & Videos (with fallback YouTube trailer keys when TMDB is unreachable)
  getMovieVideos: async (id: number): Promise<VideoResult[]> => {
    try {
      const res = await tmdbClient.get(`/movie/${id}/videos`);
      const list = res.data.results || [];
      if (list.length > 0) return list;
    } catch {
      // Fall through to fallback trailer map
    }
    const fallbackKeys: Record<number, { key: string; name: string }> = {
      1003596: { key: 'TcMBFSGVi1c', name: 'Marvel Studios Trailer' },
      83533: { key: 'nb_fFj_0rq8', name: 'Avatar: Fire and Ash Trailer' },
      950387: { key: 'wJO_vIDZn-I', name: 'A Minecraft Movie Official Trailer' },
      533535: { key: '73_1biulkYk', name: 'Deadpool & Wolverine Official Trailer' },
      157336: { key: 'zSWdZVtXT7E', name: 'Interstellar Official Trailer' },
    };
    const fb = fallbackKeys[id];
    return fb
      ? [
        {
          id: `fb-${id}`,
          key: fb.key,
          name: fb.name,
          site: 'YouTube',
          size: 1080,
          type: 'Trailer',
          official: true,
          published_at: '2025-01-01',
        },
      ]
      : [];
  },

  getTVVideos: async (id: number): Promise<VideoResult[]> => {
    try {
      const res = await tmdbClient.get(`/tv/${id}/videos`);
      const list = res.data.results || [];
      if (list.length > 0) return list;
    } catch {
      // Fall through to fallback trailer map
    }
    const fallbackKeys: Record<number, { key: string; name: string }> = {
      100088: { key: 'uLtkt8BonwM', name: 'The Last of Us Official Trailer' },
      1399: { key: 'KPLWWIOCOOQ', name: 'Game of Thrones Official Trailer' },
      1396: { key: 'HhesaQXLuRY', name: 'Breaking Bad Official Trailer' },
    };
    const fb = fallbackKeys[id];
    return fb
      ? [
        {
          id: `fb-tv-${id}`,
          key: fb.key,
          name: fb.name,
          site: 'YouTube',
          size: 1080,
          type: 'Trailer',
          official: true,
          published_at: '2025-01-01',
        },
      ]
      : [];
  },

  // Playback Stream Generation (Client-Side)
  getMovieStream: async (
    id: number,
    options?: { startSec?: number; autoPlay?: boolean; color?: string }
  ): Promise<PlaybackResponse> => {
    const servers = generateServers(id, undefined, undefined, options);
    return {
      tmdbId: id,
      title: `Movie ${id}`,
      mediaType: 'movie',
      servers,
      sources: defaultSources,
      subtitles: [
        {
          label: 'English',
          lang: 'en',
          url: 'https://raw.githubusercontent.com/brenopolanski/html5-video-webvtt-example/master/subtitles/subtitles-en.vtt',
          default: true,
        },
        {
          label: 'Spanish',
          lang: 'es',
          url: 'https://raw.githubusercontent.com/brenopolanski/html5-video-webvtt-example/master/subtitles/subtitles-es.vtt',
        },
      ],
    };
  },

  getEpisodeStream: async (
    id: number,
    season: number,
    episode: number,
    options?: { startSec?: number; autoPlay?: boolean; color?: string }
  ): Promise<PlaybackResponse> => {
    const servers = generateServers(id, season, episode, options);
    return {
      tmdbId: id,
      title: `TV ${id} S${season}E${episode}`,
      mediaType: 'tv',
      season,
      episode,
      servers,
      sources: defaultSources,
      subtitles: [
        {
          label: 'English',
          lang: 'en',
          url: 'https://raw.githubusercontent.com/brenopolanski/html5-video-webvtt-example/master/subtitles/subtitles-en.vtt',
          default: true,
        },
      ],
    };
  },

  // Watchlist (localStorage)
  getWatchlist: async (): Promise<WatchlistItem[]> => {
    return guestStorage.getWatchlist();
  },
  addToWatchlist: async (item: { tmdbId: number; mediaType: 'movie' | 'tv'; title: string; posterPath: string | null; voteAverage?: number }): Promise<WatchlistItem> => {
    guestStorage.toggleWatchlist(item);
    return {
      id: `local_${item.tmdbId}`,
      tmdbId: item.tmdbId,
      mediaType: item.mediaType,
      title: item.title,
      posterPath: item.posterPath,
      voteAverage: item.voteAverage,
      createdAt: new Date().toISOString(),
    };
  },
  removeFromWatchlist: async (id: string): Promise<{ success: boolean }> => {
    const numericId = parseInt(id.replace('local_', '').replace('guest_', ''), 10);
    if (!isNaN(numericId)) {
      guestStorage.toggleWatchlist({ tmdbId: numericId, mediaType: 'movie', title: '', posterPath: null });
    }
    return { success: true };
  },
  syncWatchlist: async (items: any[]) => items,

  // History (localStorage)
  getHistory: async (): Promise<WatchHistoryItem[]> => {
    return guestStorage.getHistory();
  },
  updateHistory: async (item: {
    tmdbId: number;
    mediaType: 'movie' | 'tv';
    title: string;
    posterPath: string | null;
    season?: number | null;
    episode?: number | null;
    progress: number;
    duration: number;
  }): Promise<WatchHistoryItem> => {
    guestStorage.saveHistory(item);
    return {
      ...item,
      updatedAt: new Date().toISOString(),
    };
  },
  deleteHistory: async (_id: string): Promise<{ success: boolean }> => {
    return { success: true };
  },
  syncHistory: async (items: any[]) => items,

  // Upcoming movies (release calendar)
  getUpcomingMovies: async (page = 1): Promise<Movie[]> => {
    try {
      const res = await tmdbClient.get('/movie/upcoming', { params: { page, region: 'IN' } });
      return (res.data.results || []) as Movie[];
    } catch {
      try {
        const res = await tmdbClient.get('/movie/upcoming', { params: { page } });
        return (res.data.results || []) as Movie[];
      } catch {
        return page === 1 ? FALLBACK_MOVIES : [];
      }
    }
  },

  // Language-filtered rows (Hindi, Tamil/Telugu, Korean, Japanese Anime, etc.)
  getMediaByLanguage: async (
    mediaType: 'movie' | 'tv',
    language: string,
    extraGenres?: number[],
    page = 1
  ): Promise<(Movie | TVShow)[]> => {
    try {
      const params: Record<string, string | number> = {
        with_original_language: language,
        sort_by: 'popularity.desc',
        page,
      };
      if (extraGenres && extraGenres.length > 0) {
        params.with_genres = extraGenres.join(',');
      }
      const res = await tmdbClient.get(`/discover/${mediaType}`, { params });
      return (res.data.results || []).map((item: any) => ({ ...item, media_type: mediaType }));
    } catch {
      return [];
    }
  },

  // Person details & filmography (Actor / Director page)
  getPersonDetails: async (personId: number): Promise<any | null> => {
    if (!personId) return null;
    try {
      const res = await tmdbClient.get(`/person/${personId}`);
      return res.data || null;
    } catch {
      return null;
    }
  },

  getPersonCredits: async (personId: number): Promise<(Movie | TVShow)[]> => {
    if (!personId) return [];
    try {
      const res = await tmdbClient.get(`/person/${personId}/combined_credits`);
      const cast: any[] = res.data?.cast || [];
      const crew: any[] = (res.data?.crew || []).filter((c: any) => c.job === 'Director');
      const seen = new Set<string>();
      const combined: (Movie | TVShow)[] = [];
      for (const item of [...cast, ...crew]) {
        if (item.media_type !== 'movie' && item.media_type !== 'tv') continue;
        const k = `${item.media_type}-${item.id}`;
        if (seen.has(k)) continue;
        seen.add(k);
        combined.push(item);
      }
      return combined.sort((a, b) => {
        const da = (a as Movie).release_date || (a as TVShow).first_air_date || '0000-00-00';
        const db = (b as Movie).release_date || (b as TVShow).first_air_date || '0000-00-00';
        return db.localeCompare(da);
      });
    } catch {
      return [];
    }
  },

  // Auth mock for graceful transition
  register: async () => ({ user: null, token: '' }),
  login: async () => ({ user: null, token: '' }),
  getProfile: async () => null,
};
