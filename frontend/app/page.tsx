'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Flame, Sparkles, ChevronDown, ChevronLeft, ChevronRight, Check, Layers, Rocket, Trophy, Skull, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { guestStorage } from '../lib/guestStorage';
import { TopTenRow } from '../components/movie-row/TopTenRow';
import {
  useTrendingAll,
  usePopularMovies,
  useTopRatedMovies,
  useNowPlayingMovies,
  usePopularTV,
  useTopRatedTV,
  useMoviesByGenre,
  useTVByNetwork,
  useHistory,
  useMediaByLanguage,
} from '../hooks/useMedia';
import { HeroBanner } from '../components/hero/HeroBanner';
import { MovieRow } from '../components/movie-row/MovieRow';
import { MovieCard } from '../components/movie-card/MovieCard';
import { FallbackImage } from '../components/ui/FallbackImage';
import { HeroSkeleton, MovieRowSkeleton } from '../components/ui/Skeleton';
import { getTmdbImageUrl } from '../lib/utils';

const MOOD_TABS = [
  { id: 'trending', emoji: '🔥', label: 'All Trending', genreId: 0 },
  { id: 'action', emoji: '💥', label: 'Action & Rush', genreId: 28 },
  { id: 'comedy', emoji: '😂', label: 'Laugh Out Loud', genreId: 35 },
  { id: 'scifi', emoji: '🧠', label: 'Sci-Fi & Cosmic', genreId: 878 },
  { id: 'horror', emoji: '💀', label: 'Spooky & Horror', genreId: 27 },
  { id: 'drama', emoji: '🎭', label: 'Gripping Drama', genreId: 18 },
  { id: 'mystery', emoji: '🕵️', label: 'Mystery & Thrill', genreId: 9648 },
  { id: 'fantasy', emoji: '🔮', label: 'Magic & Fantasy', genreId: 14 },
];

const STREAMING_PROVIDERS = [
  { id: 213, name: 'Netflix', badge: 'N', badgeBg: 'bg-red-600 text-white' },
  { id: 1024, name: 'Prime Video', badge: 'P', badgeBg: 'bg-sky-500 text-white' },
  { id: 49, name: 'Max', badge: 'M', badgeBg: 'bg-zinc-800 text-white border border-white/20' },
  { id: 2739, name: 'Disney+', badge: 'D+', badgeBg: 'bg-blue-700 text-white' },
  { id: 2552, name: 'Apple TV+', badge: 'tv', badgeBg: 'bg-zinc-900 text-white border border-white/20' },
  { id: 4330, name: 'Paramount+', badge: 'P+', badgeBg: 'bg-blue-600 text-white' },
  { id: 453, name: 'Hulu', badge: 'H', badgeBg: 'bg-emerald-500 text-zinc-950' },
  { id: 3353, name: 'Peacock', badge: 'PC', badgeBg: 'bg-zinc-800 text-white border border-white/20' },
  { id: 1112, name: 'Crunchyroll', badge: 'CR', badgeBg: 'bg-orange-500 text-white' },
  { id: 318, name: 'Starz', badge: 'SZ', badgeBg: 'bg-teal-900 text-amber-300 border border-white/20' },
];

const CHANNELS_APPS = [
  {
    slug: 'netflix',
    providerId: 213,
    label: 'Netflix',
    tileClass: 'bg-black border border-white/10',
    logo: <span className="text-4xl font-black text-[#e50914] tracking-tighter">N</span>,
  },
  {
    slug: 'prime-video',
    providerId: 1024,
    label: 'Amazon Prime Video',
    tileClass: 'bg-white text-[#00a8e1]',
    logo: (
      <div className="flex flex-col items-center leading-none">
        <span className="text-sm font-black tracking-tight text-[#00a8e1]">prime</span>
        <span className="text-sm font-black tracking-tight text-[#00a8e1]">video</span>
        <span className="w-10 h-1 rounded-full bg-[#00a8e1] mt-1" />
      </div>
    ),
  },
  {
    slug: 'disney-plus',
    providerId: 2739,
    label: 'Disney Plus',
    tileClass: 'bg-gradient-to-b from-[#061830] via-[#0a365c] to-[#0c6978] border border-cyan-400/20',
    logo: <span className="text-lg font-extrabold tracking-tight text-white">Disney+</span>,
  },
  {
    slug: 'apple-tv',
    providerId: 2552,
    label: 'Apple TV+',
    tileClass: 'bg-[#09090b] border border-white/15',
    logo: <span className="text-xl font-bold tracking-tight text-white">tv</span>,
  },
  {
    slug: 'hulu',
    providerId: 453,
    label: 'Hulu',
    tileClass: 'bg-[#1ce783] text-white',
    logo: <span className="text-2xl font-black tracking-tight text-white drop-shadow-sm">hulu</span>,
  },
  {
    slug: 'hbo-max',
    providerId: 49,
    label: 'HBO Max',
    tileClass: 'bg-black border border-white/15',
    logo: (
      <div className="flex flex-col items-center leading-none text-white">
        <span className="text-lg font-black tracking-wider">HBO</span>
        <span className="text-sm font-bold tracking-tight">max</span>
      </div>
    ),
  },
  {
    slug: 'paramount-plus',
    providerId: 4330,
    label: 'Paramount Plus',
    tileClass: 'bg-[#0064ff] text-white',
    logo: (
      <div className="flex flex-col items-center leading-tight text-white">
        <span className="text-xs font-extrabold italic tracking-tight">Paramount+</span>
        <span className="text-[10px] font-semibold opacity-90">Premium</span>
      </div>
    ),
  },
  {
    slug: 'peacock',
    providerId: 3353,
    label: 'Peacock Premium',
    tileClass: 'bg-[#1f2024] border border-white/10 text-white',
    logo: (
      <div className="flex items-center gap-1">
        <span className="text-sm font-extrabold tracking-tight text-white">peacock</span>
        <span className="flex flex-col gap-0.5">
          <span className="w-1 h-1 rounded-full bg-amber-400" />
          <span className="w-1 h-1 rounded-full bg-emerald-400" />
          <span className="w-1 h-1 rounded-full bg-sky-400" />
        </span>
      </div>
    ),
  },
  {
    slug: 'crunchyroll',
    providerId: 1112,
    label: 'Crunchyroll',
    tileClass: 'bg-[#f47521] text-white',
    logo: (
      <div className="w-10 h-10 rounded-full border-[5px] border-white flex items-center justify-center relative">
        <span className="w-4 h-4 rounded-full bg-white translate-x-1" />
      </div>
    ),
  },
  {
    slug: 'starz',
    providerId: 318,
    label: 'STARZ',
    tileClass: 'bg-gradient-to-br from-[#0f292e] to-[#090d10] border border-white/15',
    logo: <span className="text-lg font-black tracking-widest text-amber-300">STARZ</span>,
  },
];

const THEMATIC_COLLECTIONS = [
  {
    tag: 'SCI-FI VAULT',
    title: 'Mind-Bending Sci-Fi',
    description: 'Space, AI, Time Travel & Parallel...',
    href: '/discover?type=movie&genre=878&minRating=7',
    icon: Rocket,
    gradient: 'from-blue-950/90 via-[#0d1528] to-[#0a0b10]',
    border: 'border-blue-500/25 hover:border-blue-400/60',
    iconClass: 'text-sky-400 bg-sky-500/10 border-sky-400/20',
    tagClass: 'bg-blue-500/15 text-blue-200 border-blue-400/20',
  },
  {
    tag: 'TOP RATED',
    title: 'Award-Winning Masterpieces',
    description: 'Oscar Winners & Critically Acclaimed...',
    href: '/discover?type=movie&sort=vote_average.desc&minRating=8',
    icon: Trophy,
    gradient: 'from-amber-950/80 via-[#1f1308] to-[#0a0b10]',
    border: 'border-amber-500/25 hover:border-amber-400/60',
    iconClass: 'text-amber-400 bg-amber-500/10 border-amber-400/20',
    tagClass: 'bg-amber-500/15 text-amber-200 border-amber-400/20',
  },
  {
    tag: 'ACTION RUSH',
    title: 'High-Octane Adrenaline',
    description: 'Action, Heists, Martial Arts & Car...',
    href: '/discover?type=movie&genre=28',
    icon: Flame,
    gradient: 'from-red-950/85 via-[#220a0e] to-[#0a0b10]',
    border: 'border-red-500/25 hover:border-red-400/60',
    iconClass: 'text-rose-400 bg-rose-500/10 border-rose-400/20',
    tagClass: 'bg-rose-500/15 text-rose-200 border-rose-400/20',
  },
  {
    tag: 'SPOOKY NIGHTS',
    title: 'Midnight Horror & Spine-Chills',
    description: 'Supernatural, Psychological & Monsters',
    href: '/discover?type=movie&genre=27',
    icon: Skull,
    gradient: 'from-purple-950/85 via-[#180c24] to-[#0a0b10]',
    border: 'border-purple-500/25 hover:border-purple-400/60',
    iconClass: 'text-purple-400 bg-purple-500/10 border-purple-400/20',
    tagClass: 'bg-purple-500/15 text-purple-200 border-purple-400/20',
  },
];

export default function HomePage() {
  const [selectedMood, setSelectedMood] = useState(MOOD_TABS[0]);
  const [selectedProvider, setSelectedProvider] = useState(STREAMING_PROVIDERS[0]);
  const [isProviderOpen, setIsProviderOpen] = useState(false);

  const providerDropdownRef = useRef<HTMLDivElement>(null);
  const channelsRowRef = useRef<HTMLDivElement>(null);
  const providerRowRef = useRef<HTMLDivElement>(null);
  const theatreRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (providerDropdownRef.current && !providerDropdownRef.current.contains(e.target as Node)) {
        setIsProviderOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: trending = [], isLoading: isTrendingLoading } = useTrendingAll();
  const { data: moodGenreMovies = [], isLoading: isMoodGenreLoading } = useMoviesByGenre(selectedMood.genreId);
  const { data: nowPlaying = [], isLoading: isNowPlayingLoading } = useNowPlayingMovies();
  const { data: providerShows = [], isLoading: isProviderLoading } = useTVByNetwork(selectedProvider.id);

  const { data: popularMovies = [], isLoading: isPopMoviesLoading } = usePopularMovies();
  const { data: topRatedMovies = [], isLoading: isTopMoviesLoading } = useTopRatedMovies();
  const { data: popularTV = [], isLoading: isPopTVLoading } = usePopularTV();
  const { data: topRatedTV = [], isLoading: isTopTVLoading } = useTopRatedTV();
  const { data: actionMovies = [], isLoading: isActionLoading } = useMoviesByGenre(28);
  const { data: scifiMovies = [], isLoading: isScifiLoading } = useMoviesByGenre(878);
  const { data: comedyMovies = [], isLoading: isComedyLoading } = useMoviesByGenre(35);
  const { data: hindiMovies = [], isLoading: isHindiLoading } = useMediaByLanguage('movie', 'hi');
  const { data: southMovies = [], isLoading: isSouthLoading } = useMediaByLanguage('movie', 'te');
  const { data: kdramaShows = [], isLoading: isKdramaLoading } = useMediaByLanguage('tv', 'ko');
  const { data: animeShows = [], isLoading: isAnimeLoading } = useMediaByLanguage('tv', 'ja', [16]);
  const { data: history = [] } = useHistory();
  const continueRowRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const handleRemoveContinueItem = (
    e: React.MouseEvent,
    tmdbId: number,
    mediaType: 'movie' | 'tv',
    season?: number | null,
    episode?: number | null
  ) => {
    e.preventDefault();
    e.stopPropagation();
    guestStorage.removeHistoryItem(tmdbId, mediaType, season, episode);
    queryClient.invalidateQueries({ queryKey: ['history'] });
  };

  const handleClearContinue = () => {
    guestStorage.clearHistory();
    queryClient.invalidateQueries({ queryKey: ['history'] });
  };

  const heroItem = trending[0] || popularMovies[0];
  const moodItems = selectedMood.genreId === 0 ? trending : moodGenreMovies;
  const isMoodLoading = selectedMood.genreId === 0 ? isTrendingLoading : isMoodGenreLoading;

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => {
    if (ref.current) {
      const amount = window.innerWidth * 0.7;
      ref.current.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      {isTrendingLoading ? (
        <HeroSkeleton />
      ) : (
        <HeroBanner
          items={trending.length > 0 ? trending.slice(0, 5) : popularMovies.slice(0, 5)}
          item={heroItem}
        />
      )}

      {/* Continue Watching Section */}
      {history.length > 0 && (
        <div className="px-4 md:px-12 mt-8 mb-4">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span className="w-1.5 h-6 bg-brand-red rounded-full inline-block" />
              Continue Watching
            </h2>
            <button
              type="button"
              onClick={handleClearContinue}
              className="text-xs font-semibold text-zinc-400 hover:text-brand-red transition cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <div className="relative group/cw">
            {/* Left Side Floating Arrow */}
            <button
              type="button"
              onClick={() => scrollRow(continueRowRef, 'left')}
              aria-label="Scroll Continue Watching left"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-brand-red border border-white/20 text-white shadow-xl flex items-center justify-center transition cursor-pointer hover:scale-110"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div ref={continueRowRef} className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth py-2">
            {history.slice(0, 10).map((item, idx) => {
              const watchUrl =
                item.mediaType === 'movie'
                  ? `/watch/movie/${item.tmdbId}`
                  : `/watch/tv/${item.tmdbId}?season=${item.season || 1}&episode=${item.episode || 1}`;
              const percent = Math.min(100, Math.round((item.progress / (item.duration || 1)) * 100));

              return (
                <div
                  key={`${item.tmdbId}-${item.mediaType}-${idx}`}
                  className="relative flex-shrink-0 w-64"
                >
                  <button
                    type="button"
                    onClick={(e) =>
                      handleRemoveContinueItem(e, item.tmdbId, item.mediaType, item.season, item.episode)
                    }
                    title="Remove from Continue Watching"
                    aria-label={`Remove ${item.title}`}
                    className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-black/80 hover:bg-brand-red border border-white/20 text-zinc-200 hover:text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href={watchUrl}
                    data-tv-card="true"
                    className="group relative w-full rounded-xl overflow-hidden bg-zinc-900 border border-white/5 hover:border-brand-red/50 focus:outline-none focus:ring-2 focus:ring-amber-400 transition duration-300 block cursor-pointer"
                  >
                    <div className="block relative aspect-video w-full bg-zinc-800">
                      <FallbackImage
                        path={item.posterPath}
                        tmdbSize="w500"
                        alt={item.title}
                        fill
                        sizes="256px"
                        className="object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-black/25 group-hover:bg-black/45 flex items-center justify-center transition">
                        <div className="w-11 h-11 rounded-full bg-brand-red/90 group-hover:bg-brand-red text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>

                    <div className="w-full bg-zinc-800 h-1">
                      <div className="bg-brand-red h-full" style={{ width: `${percent}%` }} />
                    </div>

                    <div className="p-3">
                      <h4 className="text-sm font-semibold text-white truncate">{item.title}</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {item.mediaType === 'tv' ? `S${item.season || 1} E${item.episode || 1} • ` : ''}
                        {percent}% watched
                      </p>
                    </div>
                  </Link>
                </div>
              );
            })}
            </div>

            {/* Right Side Floating Arrow */}
            <button
              type="button"
              onClick={() => scrollRow(continueRowRef, 'right')}
              aria-label="Scroll Continue Watching right"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-brand-red border border-white/20 text-white shadow-xl flex items-center justify-center transition cursor-pointer hover:scale-110"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Rows */}
      <div className={`relative z-20 space-y-6 pb-8 ${history.length > 0 ? 'mt-4' : '-mt-12 md:-mt-20'}`}>
        {/* 1. Explore by Mood & Genre */}
        <section className="pt-4">
          <div className="px-4 md:px-12 mb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-zinc-400 mb-3">
              <Flame className="w-4 h-4 text-brand-red" />
              <span>EXPLORE BY MOOD &amp; GENRE</span>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {MOOD_TABS.map((mood) => {
                const isActive = mood.id === selectedMood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => setSelectedMood(mood)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold flex-shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-brand-red text-white shadow-lg shadow-red-900/40'
                        : 'bg-[#12141a] hover:bg-[#1a1d26] text-zinc-200 border border-white/10'
                    }`}
                  >
                    <span>{mood.emoji}</span>
                    <span>{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <MovieRow
            title={selectedMood.genreId === 0 ? 'Trending Now' : `${selectedMood.emoji} ${selectedMood.label}`}
            items={moodItems}
            mediaType={selectedMood.genreId === 0 ? undefined : 'movie'}
            isLoading={isMoodLoading}
          />
        </section>

        {/* 2. Channels & Apps */}
        <section className="relative group/channels my-8 px-4 md:px-12">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5 mb-4">
            <span className="w-1 h-6 bg-sky-400 rounded-full inline-block" />
            <span>Channels &amp; Apps</span>
          </h2>

          <div className="relative">
            <button
              type="button"
              onClick={() => scrollRow(channelsRowRef, 'left')}
              className="absolute -left-2 md:-left-4 top-12 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/80 hover:bg-black border border-white/15 text-white backdrop-blur-md flex items-center justify-center shadow-xl opacity-0 group-hover/channels:opacity-100 transition-all hover:scale-105 cursor-pointer"
              aria-label="Scroll channels left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div
              ref={channelsRowRef}
              className="flex items-start gap-4 overflow-x-auto no-scrollbar scroll-smooth py-2"
            >
              {CHANNELS_APPS.map((app) => (
                <Link
                  key={app.slug}
                  href={`/channel/${app.slug}`}
                  className="group flex flex-col items-center gap-2 flex-shrink-0 w-24 sm:w-28 cursor-pointer"
                >
                  <div
                    className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl flex items-center justify-center shadow-lg transition-all duration-200 group-hover:scale-105 ${app.tileClass}`}
                  >
                    {app.logo}
                  </div>
                  <span className="text-xs font-medium text-zinc-300 group-hover:text-white text-center leading-tight line-clamp-2">
                    {app.label}
                  </span>
                </Link>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollRow(channelsRowRef, 'right')}
              className="absolute -right-2 md:-right-4 top-12 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/80 hover:bg-black border border-white/15 text-white backdrop-blur-md flex items-center justify-center shadow-xl transition-all hover:scale-105 cursor-pointer"
              aria-label="Scroll channels right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* 3. Only on [Streaming Provider] */}
        <section id="only-on-provider" className="relative group/row my-8 px-4 md:px-12">
          <div className="flex items-center gap-3 mb-4 relative z-30">
            <span className="w-1.5 h-6 bg-brand-red rounded-full inline-block" />
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">Only on</h2>

            <div ref={providerDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setIsProviderOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-brand-red font-bold text-base md:text-lg transition cursor-pointer"
              >
                <span>{selectedProvider.name}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isProviderOpen ? 'rotate-180' : ''}`} />
              </button>

              {isProviderOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl bg-[#111318] border border-white/15 shadow-2xl overflow-hidden z-50 animate-scale-in">
                  <div className="px-4 py-2.5 border-b border-white/10">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      SELECT STREAMING PROVIDER
                    </span>
                  </div>
                  <div className="py-1.5">
                    {STREAMING_PROVIDERS.map((prov) => {
                      const isActive = prov.id === selectedProvider.id;
                      return (
                        <button
                          key={prov.id}
                          type="button"
                          onClick={() => {
                            setSelectedProvider(prov);
                            setIsProviderOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                            isActive ? 'bg-white/10 text-white' : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${prov.badgeBg}`}
                            >
                              {prov.badge}
                            </span>
                            <span>{prov.name}</span>
                          </div>
                          {isActive && <Check className="w-4 h-4 text-brand-red" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {isProviderLoading ? (
            <MovieRowSkeleton />
          ) : (
            <div className="relative">
              <button
                onClick={() => scrollRow(providerRowRef, 'left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-30 w-10 h-14 bg-black/60 hover:bg-black/90 text-white rounded-r-lg backdrop-blur-md opacity-0 group-hover/row:opacity-100 transition-all flex items-center justify-center -ml-4 md:-ml-12 shadow-xl hover:scale-105"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div
                ref={providerRowRef}
                className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth py-3 px-1"
              >
                {providerShows.map((item) => (
                  <MovieCard key={item.id} item={item} mediaType="tv" />
                ))}
              </div>
              <button
                onClick={() => scrollRow(providerRowRef, 'right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-30 w-10 h-14 bg-black/60 hover:bg-black/90 text-white rounded-l-lg backdrop-blur-md opacity-0 group-hover/row:opacity-100 transition-all flex items-center justify-center -mr-4 md:-mr-12 shadow-xl hover:scale-105"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          )}
        </section>

        {/* 3. In Theatres Spotlight */}
        <section className="relative group/row my-8 px-4 md:px-12">
          <div className="mb-4">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-red" />
              <span>🌟 In Theatres Spotlight</span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Currently playing in theatres &amp; exclusive early streaming releases
            </p>
          </div>

          {isNowPlayingLoading ? (
            <MovieRowSkeleton />
          ) : (
            <div className="relative">
              <button
                onClick={() => scrollRow(theatreRowRef, 'left')}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-30 w-10 h-14 bg-black/60 hover:bg-black/90 text-white rounded-r-lg backdrop-blur-md opacity-0 group-hover/row:opacity-100 transition-all flex items-center justify-center -ml-4 md:-ml-12 shadow-xl hover:scale-105"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div
                ref={theatreRowRef}
                className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth py-3 px-1"
              >
                {nowPlaying.map((item) => (
                  <MovieCard key={item.id} item={item} mediaType="movie" />
                ))}
              </div>
              <button
                onClick={() => scrollRow(theatreRowRef, 'right')}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-30 w-10 h-14 bg-black/60 hover:bg-black/90 text-white rounded-l-lg backdrop-blur-md opacity-0 group-hover/row:opacity-100 transition-all flex items-center justify-center -mr-4 md:-mr-12 shadow-xl hover:scale-105"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          )}
        </section>

        {/* 4. Curated Thematic Collections */}
        <section className="my-8 px-4 md:px-12">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2.5 mb-5">
            <Layers className="w-5 h-5 text-brand-red" />
            <span>Curated Thematic Collections</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {THEMATIC_COLLECTIONS.map((col) => {
              const Icon = col.icon;
              return (
                <Link
                  key={col.tag}
                  href={col.href}
                  className={`group relative rounded-2xl bg-gradient-to-br ${col.gradient} border ${col.border} p-5 flex flex-col justify-between min-h-[190px] transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl`}
                >
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${col.tagClass}`}
                    >
                      {col.tag}
                    </span>
                    <span
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center ${col.iconClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-white leading-snug mb-1.5 group-hover:text-white">
                      {col.title}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-1 mb-4">{col.description}</p>
                    <div className="flex items-center gap-1 text-xs font-bold text-zinc-200 group-hover:text-white group-hover:gap-2 transition-all">
                      <span>Explore Collection</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <MovieRow
          title="Popular Movies"
          items={popularMovies}
          mediaType="movie"
          isLoading={isPopMoviesLoading}
        />

        <MovieRow
          title="✨ Trending TV Shows"
          items={popularTV}
          mediaType="tv"
          isLoading={isPopTVLoading}
        />

        <MovieRow
          title="⭐ Top Rated Masterpieces"
          items={topRatedMovies}
          mediaType="movie"
          isLoading={isTopMoviesLoading}
        />

        <MovieRow
          title="Top Rated TV Shows"
          items={topRatedTV}
          mediaType="tv"
          isLoading={isTopTVLoading}
        />

        <MovieRow
          title="High-Octane Action & Adventure"
          items={actionMovies}
          mediaType="movie"
          isLoading={isActionLoading}
        />

        <MovieRow
          title="Sci-Fi & Cosmic Worlds"
          items={scifiMovies}
          mediaType="movie"
          isLoading={isScifiLoading}
        />

        {/* Top 10 Today Ranked Row */}
        {trending.length > 0 && <TopTenRow items={trending} />}

        {/* Movie Collections / Franchise Hubs */}
        <section className="px-4 md:px-12 py-2">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-red" />
            <span>Franchise Collections</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { name: 'Avengers / MCU', q: 'Avengers', grad: 'from-red-600/30 to-zinc-900' },
              { name: 'Batman / DC', q: 'Batman', grad: 'from-amber-500/25 to-zinc-900' },
              { name: 'Harry Potter', q: 'Harry Potter', grad: 'from-indigo-500/30 to-zinc-900' },
              { name: 'John Wick', q: 'John Wick', grad: 'from-zinc-600/40 to-zinc-900' },
              { name: 'Fast & Furious', q: 'Fast & Furious', grad: 'from-orange-500/30 to-zinc-900' },
              { name: 'Dune Saga', q: 'Dune', grad: 'from-yellow-600/25 to-zinc-900' },
            ].map((col) => (
              <Link
                key={col.name}
                href={`/search?q=${encodeURIComponent(col.q)}`}
                data-tv-card="true"
                className={`p-4 rounded-2xl bg-gradient-to-br ${col.grad} border border-white/10 hover:border-brand-red/60 transition text-center flex items-center justify-center min-h-[72px]`}
              >
                <span className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
                  {col.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <MovieRow
          title="🇮🇳 Hindi & Bollywood Hits"
          items={hindiMovies}
          mediaType="movie"
          isLoading={isHindiLoading}
        />

        <MovieRow
          title="South Indian Blockbusters"
          items={southMovies}
          mediaType="movie"
          isLoading={isSouthLoading}
        />

        <MovieRow
          title="K-Drama Favorites"
          items={kdramaShows}
          mediaType="tv"
          isLoading={isKdramaLoading}
        />

        <MovieRow
          title="Anime Series"
          items={animeShows}
          mediaType="tv"
          isLoading={isAnimeLoading}
        />

        <MovieRow
          title="Feel-Good Comedies"
          items={comedyMovies}
          mediaType="movie"
          isLoading={isComedyLoading}
        />
      </div>
    </div>
  );
}
