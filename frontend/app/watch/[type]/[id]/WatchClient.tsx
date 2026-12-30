'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useRouter, useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Loader2, Maximize, Maximize2, Minimize, Minimize2, Moon, RefreshCw, Share2, ShieldCheck } from 'lucide-react';
import { usePlayback, useMovieDetails, useTVDetails, useTVSeason, useHistory, useSimilarMovies, useSimilarTV, useCollection } from '../../../../hooks/useMedia';
import { VideoPlayer } from '../../../../components/player/VideoPlayer';
import { EpisodeSelector } from '../../../../components/player/EpisodeSelector';
import { ServerSelector } from '../../../../components/player/ServerSelector';
import { MovieRow } from '../../../../components/movie-row/MovieRow';
import { guestStorage } from '../../../../lib/guestStorage';
import { StreamServer } from '../../../../types';

export default function WatchClient({
  type,
  id: propId,
}: {
  type?: string;
  id?: string;
}) {
  const clientParams = useParams();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  // Route parameters with Cloudflare Pages SPA rewrite fallback (synchronous check)
  const [resolvedType, setResolvedType] = useState<'movie' | 'tv'>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/watch\/(movie|tv)\/([^/?#]+)/);
      if (match) return match[1] as 'movie' | 'tv';
    }
    const rawType = type || (clientParams?.type as string) || 'movie';
    return rawType === 'tv' ? 'tv' : 'movie';
  });

  const [resolvedId, setResolvedId] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/watch\/(movie|tv)\/([^/?#]+)/);
      if (match) {
        const parsed = parseInt(match[2], 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    const rawId = propId || (clientParams?.id as string);
    const parsed = rawId ? parseInt(rawId, 10) : 550;
    return !isNaN(parsed) && parsed > 0 ? parsed : 550;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/watch\/(movie|tv)\/([^/?#]+)/);
      if (match) {
        const parsed = parseInt(match[2], 10);
        if (!isNaN(parsed) && parsed > 0) {
          setResolvedType(match[1] as 'movie' | 'tv');
          setResolvedId(parsed);
        }
      }
    }
  }, [pathname, type, propId]);

  const mediaType = resolvedType;
  const id = resolvedId;

  const seasonNumber = parseInt(searchParams.get('season') || '1', 10);
  const episodeNumber = parseInt(searchParams.get('episode') || '1', 10);

  // Metadata queries
  const { data: movie } = useMovieDetails(mediaType === 'movie' ? id : 0);
  const { data: tv } = useTVDetails(mediaType === 'tv' ? id : 0);
  const { data: seasonDetails } = useTVSeason(mediaType === 'tv' ? id : 0, seasonNumber);
  const collectionId = mediaType === 'movie' ? (movie as any)?.belongs_to_collection?.id : undefined;
  const { data: collection } = useCollection(collectionId);
  const { data: similarMovies = [], isLoading: isSimilarMoviesLoading } = useSimilarMovies(mediaType === 'movie' ? id : 0);
  const { data: similarTV = [], isLoading: isSimilarTVLoading } = useSimilarTV(mediaType === 'tv' ? id : 0);
  const similarItems = mediaType === 'movie' ? similarMovies : similarTV;
  const isSimilarLoading = mediaType === 'movie' ? isSimilarMoviesLoading : isSimilarTVLoading;

  // Playback stream query
  const {
    data: playback,
    isLoading: isStreamLoading,
    isError: isStreamError,
  } = usePlayback(mediaType, id, seasonNumber, episodeNumber);

  // Watch history tracking
  const { saveProgress } = useHistory();

  // Active Server State (persisted preference, default CineSrc No Ads)
  const [activeServerId, setActiveServerId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cinevo_preferred_server') || 'cinesrc';
    }
    return 'cinesrc';
  });
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [hasIframeLoaded, setHasIframeLoaded] = useState<boolean>(false);
  const [autoFailover, setAutoFailover] = useState<boolean>(true);
  const [failoverNotice, setFailoverNotice] = useState<string | null>(null);
  const [autoSwitchCount, setAutoSwitchCount] = useState<number>(0);
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number>(0);
  const [isSleepPaused, setIsSleepPaused] = useState<boolean>(false);
  const [nextEpCountdown, setNextEpCountdown] = useState<number | null>(null);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const exitFullscreenBtnRef = useRef<HTMLButtonElement>(null);

  // Restore last working server saved specifically for this title
  useEffect(() => {
    if (!id || id <= 0) return;
    const saved = guestStorage.getTitleServer(mediaType, id);
    if (saved) {
      setActiveServerId(saved);
    }
  }, [mediaType, id]);

  // Sleep Timer countdown
  useEffect(() => {
    if (sleepSecondsLeft <= 0) return;
    const t = setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsSleepPaused(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sleepSecondsLeft]);

  const cycleSleepTimer = useCallback(() => {
    const presets = [0, 15, 30, 60, 90];
    const currentMin = sleepSecondsLeft > 0 ? Math.ceil(sleepSecondsLeft / 60) : 0;
    const nextMin = presets.find((p) => p > currentMin) ?? 0;
    setIsSleepPaused(false);
    setSleepSecondsLeft(nextMin * 60);
  }, [sleepSecondsLeft]);

  const formatSleepTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleShareWatchLink = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cinevo-1rf.pages.dev';
      const url =
        mediaType === 'tv'
          ? `${origin}/watch/tv/${id}?season=${seasonNumber}&episode=${episodeNumber}`
          : `${origin}/watch/movie/${id}`;
      await navigator.clipboard?.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  useEffect(() => {
    if (isFullscreen) {
      const t = setTimeout(() => {
        exitFullscreenBtnRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => clearTimeout(t);
    }
  }, [isFullscreen]);

  const selectServer = useCallback((serverId: string, isAuto = false) => {
    setIsIframeLoading(true);
    setHasIframeLoaded(false);
    setIsSleepPaused(false);
    setActiveServerId(serverId);
    if (!isAuto) {
      setAutoSwitchCount(0);
      setFailoverNotice(null);
      if (typeof window !== 'undefined') {
        localStorage.setItem('cinevo_preferred_server', serverId);
        guestStorage.saveTitleServer(mediaType, id, serverId);
      }
    }
  }, [mediaType, id]);

  // Auto-record progress to localStorage history so "Continue Watching" works on any server
  useEffect(() => {
    if (!id || id <= 0) return;
    const mediaTitle =
      mediaType === 'movie'
        ? movie?.title
        : tv?.name;

    const poster = mediaType === 'movie' ? movie?.poster_path : tv?.poster_path;

    if (mediaTitle) {
      saveProgress({
        tmdbId: id,
        mediaType,
        title: mediaTitle,
        posterPath: poster || null,
        season: mediaType === 'tv' ? seasonNumber : undefined,
        episode: mediaType === 'tv' ? episodeNumber : undefined,
        progress: 1, // Marks as initiated
        duration: 100,
      });
    }
  }, [id, mediaType, movie, tv, seasonNumber, episodeNumber, saveProgress]);

  useEffect(() => {
    setIsIframeLoading(true);
    setHasIframeLoaded(false);
    const spinnerTimer = setTimeout(() => setIsIframeLoading(false), 3000);
    return () => clearTimeout(spinnerTimer);
  }, [activeServerId, id, seasonNumber, episodeNumber]);

  // Auto-failover if embed iframe does not trigger onLoad within 8s
  useEffect(() => {
    if (!autoFailover || hasIframeLoaded || !playback?.servers?.length || autoSwitchCount >= 3) {
      return;
    }
    const failoverTimer = setTimeout(() => {
      const currentIndex = playback.servers.findIndex((s) => s.id === activeServerId);
      const nextServer = playback.servers[(currentIndex + 1) % playback.servers.length];
      if (nextServer && nextServer.id !== activeServerId) {
        setAutoSwitchCount((c) => c + 1);
        setFailoverNotice(`Auto-switched to ${nextServer.name} (previous server timed out)`);
        selectServer(nextServer.id, true);
      }
    }, 8000);
    return () => clearTimeout(failoverTimer);
  }, [autoFailover, hasIframeLoaded, playback, activeServerId, autoSwitchCount, selectServer]);

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (!next) {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } else if (playerContainerRef.current?.requestFullscreen) {
        await playerContainerRef.current.requestFullscreen();
      }
    } catch {
      // Android TV WebView often rejects div.requestFullscreen(); CSS fixed fullscreen remains active
    }
  }, [isFullscreen]);

  useEffect(() => {
    if (isFullscreen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      } else {
        setIsFullscreen(true);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Keyboard shortcuts: T for Theater Mode, F for Fullscreen, Escape to exit fullscreen, N for Next Server
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } else if (e.key.toLowerCase() === 't') {
        setIsTheaterMode((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'n' && playback?.servers?.length) {
        const currentIndex = playback.servers.findIndex((s) => s.id === activeServerId);
        const nextServer = playback.servers[(currentIndex + 1) % playback.servers.length];
        if (nextServer) selectServer(nextServer.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playback, activeServerId, selectServer, toggleFullscreen, isFullscreen]);

  useEffect(() => {
    if (playback?.servers && playback.servers.length > 0) {
      if (!playback.servers.some((s) => s.id === activeServerId)) {
        setActiveServerId(playback.servers[0].id);
      }
    }
  }, [playback, activeServerId]);

  const activeServer: StreamServer | undefined =
    playback?.servers?.find((s) => s.id === activeServerId) || playback?.servers?.[0];

  const title =
    mediaType === 'movie'
      ? movie?.title || `Movie ${id}`
      : tv?.name || `TV Series ${id}`;

  const posterPath =
    mediaType === 'movie' ? movie?.poster_path : tv?.poster_path;

  const currentEp = seasonDetails?.episodes.find(
    (e) => e.episode_number === episodeNumber
  );

  const hasPrevEpisode =
    mediaType === 'tv' &&
    episodeNumber > 1;

  const hasNextEpisode =
    mediaType === 'tv' &&
    seasonDetails !== undefined &&
    seasonDetails.episodes.some((e) => e.episode_number === episodeNumber + 1);

  const handlePrevEpisode = () => {
    if (hasPrevEpisode) {
      router.push(`/watch/tv/${id}?season=${seasonNumber}&episode=${episodeNumber - 1}`);
    }
  };

  const handleNextEpisode = () => {
    if (hasNextEpisode) {
      setNextEpCountdown(null);
      router.push(`/watch/tv/${id}?season=${seasonNumber}&episode=${episodeNumber + 1}`);
    }
  };

  useEffect(() => {
    if (nextEpCountdown === null) return;
    if (nextEpCountdown <= 0) {
      setNextEpCountdown(null);
      if (hasNextEpisode) {
        router.push(`/watch/tv/${id}?season=${seasonNumber}&episode=${episodeNumber + 1}`);
      }
      return;
    }
    const t = setTimeout(() => setNextEpCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [nextEpCountdown, hasNextEpisode, router, id, seasonNumber, episodeNumber]);

  const backUrl = mediaType === 'movie' ? `/movie/${id}` : `/tv/${id}`;

  return (
    <div className={`min-h-screen flex flex-col pt-20 md:pt-20 pb-20 transition-colors duration-300 ${isTheaterMode ? 'bg-[#030305]' : 'bg-[#070709]'}`}>
      {/* Main Cinema Player Container */}
      <div className={`w-full mx-auto transition-all duration-300 ${isTheaterMode ? 'max-w-none px-0 md:px-3' : 'max-w-7xl px-0 md:px-6'}`}>
        {isStreamLoading ? (
          <div className="w-full aspect-video max-h-[85vh] bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 gap-3 border border-white/5 md:rounded-2xl overflow-hidden">
            <div className="w-12 h-12 border-4 border-brand-red border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-medium">Resolving streaming servers...</p>
          </div>
        ) : isStreamError || !playback ? (
          <div className="w-full aspect-video max-h-[85vh] bg-zinc-950 flex flex-col items-center justify-center text-zinc-300 p-8 border border-white/5 md:rounded-2xl">
            <AlertCircle className="w-16 h-16 text-brand-red mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Playback Temporarily Unavailable</h2>
            <p className="text-sm text-zinc-400 max-w-md text-center mb-6">
              The streaming source for this title could not be established. Please verify server connectivity and try again.
            </p>
            <Link
              href={backUrl}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Details</span>
            </Link>
          </div>
        ) : (
          <div className="relative">
            {/* Subtle Ambient Glow Behind Player (pure CSS, zero JS overhead) */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute -inset-4 rounded-3xl opacity-35 blur-3xl -z-0"
              style={{
                background: 'radial-gradient(circle at 50% 50%, var(--brand-red) 0%, transparent 70%)',
              }}
            />
            <div className="w-full md:rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black relative z-10">
            {/* Embed Player vs Native HLS Player */}
            {activeServer && activeServer.type === 'embed' ? (
              <div
                ref={playerContainerRef}
                data-tv-fullscreen={isFullscreen ? 'true' : undefined}
                className={`bg-black ${
                  isFullscreen
                    ? 'fixed inset-0 z-[9999] w-screen h-screen'
                    : 'relative w-full aspect-video max-h-[85vh]'
                }`}
              >
                {/* Header Back & Info Bar */}
                <div className="absolute top-0 left-0 right-0 p-3.5 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-30 pointer-events-none">
                  <div className="flex items-center gap-3 pointer-events-auto">
                    <Link
                      href={backUrl}
                      className="p-1.5 rounded-full bg-black/70 hover:bg-white/20 text-white transition focus:outline-none focus:ring-2 focus:ring-amber-400"
                      title="Back"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <span className="text-xs md:text-sm font-bold text-white drop-shadow">
                      {currentEp ? `${title}: ${currentEp.name}` : title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pointer-events-auto">
                    {isFullscreen && mediaType === 'tv' && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevEpisode}
                          disabled={!hasPrevEpisode}
                          className="px-2.5 py-1 rounded-full bg-black/75 hover:bg-zinc-800 text-white border border-white/20 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleNextEpisode}
                          disabled={!hasNextEpisode}
                          className="px-2.5 py-1 rounded-full bg-black/75 hover:bg-zinc-800 text-white border border-white/20 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-black/70 border border-white/10 text-zinc-300">
                      {activeServer.name}
                    </span>
                    <button
                      ref={exitFullscreenBtnRef}
                      type="button"
                      onClick={toggleFullscreen}
                      title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                      className="p-1.5 rounded-full bg-black/80 hover:bg-brand-red text-white border border-white/20 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isIframeLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-10">
                    <Loader2 className="w-10 h-10 text-brand-red animate-spin" />
                  </div>
                )}

                {isSleepPaused ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-20 p-6 text-center gap-4">
                    <Moon className="w-12 h-12 text-amber-400" />
                    <h3 className="text-xl font-bold text-white">Sleep Timer Ended</h3>
                    <p className="text-sm text-zinc-400 max-w-sm">
                      Playback was paused automatically so you can rest easily.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSleepPaused(false)}
                      className="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-red-700 text-white text-sm font-bold transition cursor-pointer"
                    >
                      Resume Watching
                    </button>
                  </div>
                ) : (
                  <iframe
                    key={`${activeServer.id}-${id}-${seasonNumber}-${episodeNumber}`}
                    tabIndex={0}
                    src={activeServer.url}
                    title={title}
                    allowFullScreen
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; screen-wake-lock"
                    referrerPolicy="no-referrer"
                    onLoad={() => {
                      setIsIframeLoading(false);
                      setHasIframeLoaded(true);
                    }}
                    className="w-full h-full border-0"
                  />
                )}
              </div>
            ) : (
              <VideoPlayer
                playback={playback}
                title={currentEp ? `${title}: ${currentEp.name}` : title}
                posterUrl={posterPath || undefined}
                backUrl={backUrl}
                onNextEpisode={handleNextEpisode}
                hasNextEpisode={hasNextEpisode}
              />
            )}
            </div>
          </div>
        )}

        {/* Server Selector Bar & Quick Failover Helper */}
        {playback?.servers && playback.servers.length > 0 && (
          <div className={`mt-3 px-3 md:px-0 space-y-2 ${isTheaterMode ? 'max-w-7xl mx-auto' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-zinc-900/60 rounded-xl border border-white/5 text-xs text-zinc-400">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Playing on <strong className="text-zinc-200">{activeServer?.name}</strong></span>
                {failoverNotice && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/25">
                    {failoverNotice}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {mediaType === 'tv' && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevEpisode}
                      disabled={!hasPrevEpisode}
                      title="Previous Episode"
                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer bg-zinc-800/80 text-zinc-200 border-white/10 hover:text-white hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev Ep</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (hasNextEpisode) setNextEpCountdown(10);
                      }}
                      disabled={!hasNextEpisode}
                      title="Auto-next episode countdown (10s)"
                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer bg-zinc-800/80 text-zinc-200 border-white/10 hover:text-white hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span>Next Ep</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={cycleSleepTimer}
                  title="Sleep timer (Off / 15m / 30m / 60m / 90m)"
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
                    sleepSecondsLeft > 0
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                      : 'bg-zinc-800/80 text-zinc-300 border-white/10 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{sleepSecondsLeft > 0 ? formatSleepTimer(sleepSecondsLeft) : 'Sleep'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareWatchLink}
                  title="Copy Watch Party share link"
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer bg-zinc-800/80 text-zinc-300 border-white/10 hover:text-white"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedShare ? 'Copied!' : 'Share'}</span>
                </button>

                {activeServer?.type === 'embed' && (
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
                      isFullscreen
                        ? 'bg-brand-red text-white border-brand-red'
                        : 'bg-zinc-800/80 text-zinc-200 border-white/10 hover:text-white hover:border-white/30'
                    }`}
                  >
                    {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
                    <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                  </button>
                )}

                <button
                  onClick={() => setAutoFailover((prev) => !prev)}
                  title="Automatically switch servers if current one times out"
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
                    autoFailover
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-zinc-800/80 text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Auto-Failover</span>
                </button>

                <button
                  onClick={() => setIsTheaterMode((prev) => !prev)}
                  title="Toggle Theater Mode (T)"
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
                    isTheaterMode
                      ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                      : 'bg-zinc-800/80 text-zinc-300 border-white/10 hover:text-white'
                  }`}
                >
                  {isTheaterMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isTheaterMode ? 'Exit Theater' : 'Theater'}</span>
                </button>

                <button
                  onClick={() => {
                    const currentIndex = playback.servers.findIndex((s) => s.id === activeServerId);
                    const nextServer = playback.servers[(currentIndex + 1) % playback.servers.length];
                    if (nextServer) {
                      selectServer(nextServer.id);
                    }
                  }}
                  title="Switch to next server (N)"
                  className="px-2.5 py-1 rounded-lg bg-red-600/20 text-brand-red border border-red-500/30 font-bold hover:bg-brand-red hover:text-white transition flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Next Server</span>
                </button>
              </div>
            </div>

            <ServerSelector
              servers={playback.servers}
              activeServerId={activeServerId}
              onSelectServer={(s) => selectServer(s.id)}
            />
          </div>
        )}
      </div>

      {/* Media Details & Series Episode Drawer Below Player */}
      <div className={`max-w-7xl w-full mx-auto px-4 md:px-6 py-6 transition-opacity duration-300 ${isTheaterMode ? 'opacity-35 hover:opacity-100' : ''}`}>
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 text-xs text-zinc-400 mb-2">
              <span className="uppercase font-bold text-brand-red tracking-wider">
                Now Streaming
              </span>
              <span>•</span>
              <span className="capitalize">{mediaType}</span>
              {mediaType === 'tv' && (
                <>
                  <span>•</span>
                  <span>Season {seasonNumber}</span>
                  <span>•</span>
                  <span>Episode {episodeNumber}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-white mb-2">
              {title}
            </h1>

            {currentEp && (
              <h3 className="text-lg font-semibold text-zinc-300 mb-3">
                {currentEp.episode_number}. {currentEp.name}
              </h3>
            )}

            <p className="text-sm text-zinc-400 max-w-3xl leading-relaxed">
              {currentEp?.overview || movie?.overview || tv?.overview}
            </p>
          </div>

          {/* Series Episode Selector (if TV) */}
          {mediaType === 'tv' && (
            <div className="w-full lg:w-96 bg-zinc-900/60 p-5 rounded-2xl border border-white/10">
              <EpisodeSelector
                tvId={id}
                seasonDetails={seasonDetails}
                currentSeason={seasonNumber}
                currentEpisode={episodeNumber}
                totalSeasons={tv?.number_of_seasons || 1}
                onSelectSeason={(s) => {
                  router.push(`/watch/tv/${id}?season=${s}&episode=1`);
                }}
                onSelectEpisode={(ep) => {
                  router.push(`/watch/tv/${id}?season=${ep.season_number}&episode=${ep.episode_number}`);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Franchise Collection Parts (Chronological Order) */}
      {mediaType === 'movie' && collection && collection.parts.length > 1 && (
        <div className={`w-full max-w-7xl mx-auto pb-4 transition-opacity duration-300 ${isTheaterMode ? 'opacity-35 hover:opacity-100' : ''}`}>
          <MovieRow
            title={`${collection.name} — All Parts`}
            items={collection.parts}
            mediaType="movie"
          />
        </div>
      )}

      {/* Similar Titles Suggestions Below Player */}
      {(isSimilarLoading || similarItems.length > 0) && (
        <div className={`w-full max-w-7xl mx-auto pb-8 transition-opacity duration-300 ${isTheaterMode ? 'opacity-35 hover:opacity-100' : ''}`}>
          <MovieRow
            title={mediaType === 'movie' ? 'More Like This' : 'Similar Series'}
            items={similarItems}
            isLoading={isSimilarLoading}
            mediaType={mediaType}
          />
        </div>
      )}
      {/* Auto-Next Episode Countdown Pill */}
      {nextEpCountdown !== null && hasNextEpisode && (
        <div className="fixed bottom-5 right-5 z-[80] rounded-2xl bg-[#111115] border border-amber-400/40 shadow-2xl p-4 flex items-center gap-4 max-w-sm">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Up Next</p>
            <p className="text-sm font-bold text-white">
              Episode {episodeNumber + 1} in {nextEpCountdown}s
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNextEpisode}
              className="px-3 py-1.5 rounded-lg bg-brand-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              Play Now
            </button>
            <button
              type="button"
              onClick={() => setNextEpCountdown(null)}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
