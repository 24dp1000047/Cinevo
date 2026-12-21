'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Play,
  Info,
  Star,
  Calendar,
  Film,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Movie, TVShow } from '../../types';
import { getTmdbImageUrl, formatScore, formatReleaseYear } from '../../lib/utils';
import { useMediaVideos } from '../../hooks/useMedia';
import { TrailerModal } from '../trailer/TrailerModal';

interface HeroBannerProps {
  item?: Movie | TVShow;
  items?: (Movie | TVShow)[];
}

const ROTATION_INTERVAL_MS = 7000;

export function HeroBanner({ item: singleItem, items: itemArray }: HeroBannerProps) {
  const activeItems =
    itemArray && itemArray.length > 0
      ? itemArray.slice(0, 8)
      : singleItem
      ? [singleItem]
      : [];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showBgTrailer, setShowBgTrailer] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const trailerIframeRef = useRef<HTMLIFrameElement | null>(null);

  const currentItem = activeItems[currentIndex] || activeItems[0];
  const currentIsMovie = currentItem ? (currentItem as Movie).title !== undefined : true;
  const currentType: 'movie' | 'tv' = currentIsMovie ? 'movie' : 'tv';
  const { data: videos = [] } = useMediaVideos(currentType, currentItem?.id || 0);

  const ytVideos = videos.filter((v) => v.site === 'YouTube');
  const bestTrailer =
    ytVideos.find((v) => v.type === 'Trailer' && v.official) ||
    ytVideos.find((v) => v.type === 'Trailer') ||
    ytVideos.find((v) => v.type === 'Teaser') ||
    ytVideos[0];
  const trailerKey = bestTrailer?.key || null;

  useEffect(() => {
    setShowBgTrailer(false);
    setIsMuted(true);
    if (!trailerKey) return;
    // Skip heavy auto-playing background YouTube iframe on Android TV for smooth performance
    if (typeof navigator !== 'undefined' && navigator.userAgent.includes('CinevoTV')) return;
    const t = setTimeout(() => setShowBgTrailer(true), 1200);
    return () => clearTimeout(t);
  }, [currentItem?.id, trailerKey]);

  const toggleTrailerMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const win = trailerIframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func: nextMuted ? 'mute' : 'unMute',
          args: [],
        }),
        '*'
      );
      if (!nextMuted) {
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      }
    }
  };

  const handleNext = useCallback(() => {
    if (activeItems.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeItems.length);
  }, [activeItems.length]);

  const handlePrev = useCallback(() => {
    if (activeItems.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeItems.length) % activeItems.length);
  }, [activeItems.length]);

  useEffect(() => {
    if (
      activeItems.length <= 1 ||
      isHovered ||
      isTrailerOpen ||
      (showBgTrailer && trailerKey && !isMuted)
    ) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const interval = showBgTrailer && trailerKey ? 22000 : ROTATION_INTERVAL_MS;
    timerRef.current = setInterval(() => {
      handleNext();
    }, interval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeItems.length, isHovered, isTrailerOpen, handleNext, currentIndex, showBgTrailer, trailerKey, isMuted]);

  if (!currentItem) return null;

  const isMovie = (currentItem as Movie).title !== undefined;
  const type = isMovie ? 'movie' : 'tv';
  const title = (currentItem as Movie).title || (currentItem as TVShow).name || 'Featured Title';
  const releaseDate = (currentItem as Movie).release_date || (currentItem as TVShow).first_air_date;
  const watchUrl = `/watch/${type}/${currentItem.id}`;
  const detailsUrl = `/${type}/${currentItem.id}`;

  return (
    <>
      <div
        className="relative w-full h-[78vh] sm:h-[84vh] md:h-[90vh] overflow-hidden select-none"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Backdrop Image Carousel Layer */}
        {activeItems.map((item, idx) => {
          const isActive = idx === currentIndex;
          const bgUrl = getTmdbImageUrl(item.backdrop_path, 'original');
          const itemTitle = (item as Movie).title || (item as TVShow).name || '';

          return (
            <div
              key={`${item.id}-${idx}`}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
              }`}
            >
              <Image
                src={bgUrl}
                alt={itemTitle}
                fill
                priority={idx === 0}
                className="object-cover object-top scale-[1.03] transition-transform duration-1000"
              />
            </div>
          );
        })}

        {/* Auto-Playing Background Trailer Layer */}
        {trailerKey && showBgTrailer && !isTrailerOpen && (
          <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
            <iframe
              ref={trailerIframeRef}
              key={trailerKey}
              src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${trailerKey}&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1&disablekb=1`}
              title={`${title} Trailer Background`}
              allow="autoplay; encrypted-media; picture-in-picture"
              className="absolute top-1/2 left-1/2 w-[140%] h-[140%] -translate-x-1/2 -translate-y-1/2 scale-110 opacity-75 pointer-events-none border-0 transition-opacity duration-1000"
            />
          </div>
        )}

        {/* Cinematic Gradient Overlays (bright backdrop with crisp left/bottom legibility) */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/25 to-black/25 z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b]/90 via-[#09090b]/45 to-transparent z-10 pointer-events-none" />

        {/* Unmute / Mute Trailer Pill (top-right area on hero) */}
        {trailerKey && showBgTrailer && !isTrailerOpen && (
          <button
            type="button"
            onClick={toggleTrailerMute}
            className="absolute right-5 md:right-12 top-24 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/50 hover:bg-black/80 border border-white/20 text-white text-xs font-semibold backdrop-blur-md shadow-xl transition cursor-pointer"
            aria-label={isMuted ? 'Unmute Trailer' : 'Mute Trailer'}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4" />
                <span>Unmute</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>Mute</span>
              </>
            )}
          </button>
        )}

        {/* Content Box (bottom-left matching reference screenshot) */}
        <div className="relative h-full flex flex-col justify-end px-6 sm:px-10 md:px-16 pb-16 sm:pb-20 z-20">
          <div className="max-w-xl">
            {/* Title */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white mb-4 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {title}
            </h1>

            {/* Compact Frosted Metadata Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white">
                <Star className="w-3.5 h-3.5 text-sky-400 fill-sky-400" />
                <span>{formatScore(currentItem.vote_average)}</span>
              </span>

              {formatReleaseYear(releaseDate) && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white">
                  <Calendar className="w-3.5 h-3.5 text-zinc-300" />
                  <span>{formatReleaseYear(releaseDate)}</span>
                </span>
              )}

              <span className="inline-flex items-center px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white">
                {isMovie ? 'Movie' : 'TV Series'}
              </span>
            </div>

            {/* Overview Synopsis */}
            <p className="text-sm md:text-base text-white/90 line-clamp-3 mb-6 font-normal leading-relaxed drop-shadow max-w-lg">
              {currentItem.overview}
            </p>

            {/* Primary White Play + Frosted More Info + Trailer */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={watchUrl}
                className="inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-white hover:bg-zinc-200 text-black text-sm font-bold transition shadow-2xl hover:scale-[1.03] active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </Link>

              <Link
                href={detailsUrl}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold transition backdrop-blur-md hover:scale-[1.03] active:scale-[0.98]"
              >
                <Info className="w-4 h-4" />
                <span>More info</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsTrailerOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-black/35 hover:bg-black/55 text-white border border-white/15 text-sm font-semibold transition backdrop-blur-md hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              >
                <Film className="w-4 h-4 text-brand-red" />
                <span>Trailer</span>
              </button>
            </div>
          </div>

          {/* Bottom-Right Carousel Arrows & Pill Dots */}
          {activeItems.length > 1 && (
            <div className="mt-6 sm:mt-0 sm:absolute sm:right-10 md:right-16 sm:bottom-20 flex items-center gap-3 z-30">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous featured title"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-white backdrop-blur-md flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                {activeItems.map((_, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next featured title"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-white backdrop-blur-md flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Trailer Modal */}
      <TrailerModal
        isOpen={isTrailerOpen}
        onClose={() => setIsTrailerOpen(false)}
        mediaType={type}
        tmdbId={currentItem.id}
        title={title}
      />
    </>
  );
}
