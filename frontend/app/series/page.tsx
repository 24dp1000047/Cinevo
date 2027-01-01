'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { api, TV_GENRES } from '../../lib/api';
import { TVShow } from '../../types';
import { MovieCard } from '../../components/movie-card/MovieCard';
import { MovieCardSkeleton } from '../../components/ui/Skeleton';
import { Tv, Loader2, Compass } from 'lucide-react';

export default function SeriesPage() {
  const [tab, setTab] = useState<'popular' | 'topRated'>('popular');
  const [selectedGenre, setSelectedGenre] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<TVShow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Fetch initial page on tab change
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setPage(1);

    const fetchFirstPage = async () => {
      try {
        const results =
          selectedGenre > 0
            ? ((await api.discoverMedia({
                mediaType: 'tv',
                genres: [selectedGenre],
                sortBy: tab === 'topRated' ? 'vote_average.desc' : 'popularity.desc',
                minRating: tab === 'topRated' ? 6.5 : 0,
                page: 1,
              })) as TVShow[])
            : tab === 'popular'
            ? await api.getPopularTV(1)
            : await api.getTopRatedTV(1);
        if (isMounted) {
          setItems(results);
          setHasMore(results.length > 0);
        }
      } catch (err) {
        console.error('Failed to fetch series:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchFirstPage();
    return () => {
      isMounted = false;
    };
  }, [tab, selectedGenre]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || isLoading) return;
    setIsLoadingMore(true);
    const nextPage = page + 1;
    try {
      const nextResults =
        selectedGenre > 0
          ? ((await api.discoverMedia({
              mediaType: 'tv',
              genres: [selectedGenre],
              sortBy: tab === 'topRated' ? 'vote_average.desc' : 'popularity.desc',
              minRating: tab === 'topRated' ? 6.5 : 0,
              page: nextPage,
            })) as TVShow[])
          : tab === 'popular'
          ? await api.getPopularTV(nextPage)
          : await api.getTopRatedTV(nextPage);
      if (nextResults.length === 0) {
        setHasMore(false);
      } else {
        setItems((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const uniqueNew = nextResults.filter((s) => !existingIds.has(s.id));
          return [...prev, ...uniqueNew];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error('Failed to load more series:', err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, isLoading, page, tab, selectedGenre]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '400px' }
    );

    const el = sentinelRef.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, [handleLoadMore]);

  return (
    <div className="pt-24 pb-20 px-4 md:px-12 max-w-7xl mx-auto min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
            <Tv className="w-8 h-8 text-indigo-500" />
            <span>TV Series</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Discover multi-season sagas, serialized drama, and binge-worthy television.
          </p>
        </div>

        {/* Controls: Advanced Discover & Filter Tabs */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <Link
            href="/discover?type=tv"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600/20 to-purple-600/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold transition shadow-sm"
          >
            <Compass className="w-4 h-4" />
            <span>Advanced Discover</span>
          </Link>

          <div className="flex items-center gap-2 bg-zinc-900/80 p-1.5 rounded-xl border border-white/10">
            <button
              onClick={() => setTab('popular')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'popular' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Popular Series
            </button>
            <button
              onClick={() => setTab('topRated')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'topRated' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Top Rated
            </button>
          </div>
        </div>
      </div>

      {/* Explore by Genre Pills */}
      <div className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400 mb-3">
          Explore by Genre
        </p>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedGenre(0)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              selectedGenre === 0
                ? 'bg-brand-red border-brand-red text-white shadow'
                : 'bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white hover:border-white/30'
            }`}
          >
            All Genres
          </button>
          {TV_GENRES.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => setSelectedGenre(genre.id)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                selectedGenre === genre.id
                  ? 'bg-brand-red border-brand-red text-white shadow font-bold'
                  : 'bg-zinc-900/80 border-white/10 text-zinc-300 hover:text-white hover:border-white/30'
              }`}
            >
              {genre.name}
            </button>
          ))}
        </div>
      </div>

      {/* Series Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {Array.from({ length: 15 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {items.map((tv) => (
              <MovieCard key={tv.id} item={tv} mediaType="tv" />
            ))}
          </div>

          {/* Infinite Scroll Sentinel & Loading Indicator */}
          {hasMore && (
            <div ref={sentinelRef} className="mt-12 flex justify-center pb-8 min-h-[60px]">
              {isLoadingMore && (
                <div className="flex items-center gap-2.5 px-6 py-3 rounded-full bg-zinc-900/90 border border-white/10 text-zinc-300 text-sm font-medium shadow-xl backdrop-blur-md">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                  <span>Loading more series...</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
