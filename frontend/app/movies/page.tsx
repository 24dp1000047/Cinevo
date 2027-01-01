'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { api, MOVIE_GENRES } from '../../lib/api';
import { Movie } from '../../types';
import { MovieCard } from '../../components/movie-card/MovieCard';
import { MovieCardSkeleton } from '../../components/ui/Skeleton';
import { Film, Loader2, Compass } from 'lucide-react';

export default function MoviesPage() {
  const [tab, setTab] = useState<'popular' | 'topRated' | 'trending'>('popular');
  const [selectedGenre, setSelectedGenre] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<Movie[]>([]);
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
        let results: Movie[] = [];
        if (selectedGenre > 0) {
          const sortBy = tab === 'topRated' ? 'vote_average.desc' : 'popularity.desc';
          results = (await api.discoverMedia({
            mediaType: 'movie',
            genres: [selectedGenre],
            sortBy,
            minRating: tab === 'topRated' ? 6.5 : 0,
            page: 1,
          })) as Movie[];
        } else if (tab === 'popular') results = await api.getPopularMovies(1);
        else if (tab === 'topRated') results = await api.getTopRatedMovies(1);
        else results = await api.getTrendingMovies(1);

        if (isMounted) {
          setItems(results);
          setHasMore(results.length > 0);
        }
      } catch (err) {
        console.error('Failed to fetch movies:', err);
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
      let nextResults: Movie[] = [];
      if (selectedGenre > 0) {
        const sortBy = tab === 'topRated' ? 'vote_average.desc' : 'popularity.desc';
        nextResults = (await api.discoverMedia({
          mediaType: 'movie',
          genres: [selectedGenre],
          sortBy,
          minRating: tab === 'topRated' ? 6.5 : 0,
          page: nextPage,
        })) as Movie[];
      } else if (tab === 'popular') nextResults = await api.getPopularMovies(nextPage);
      else if (tab === 'topRated') nextResults = await api.getTopRatedMovies(nextPage);
      else nextResults = await api.getTrendingMovies(nextPage);

      if (nextResults.length === 0) {
        setHasMore(false);
      } else {
        setItems((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueNew = nextResults.filter((m) => !existingIds.has(m.id));
          return [...prev, ...uniqueNew];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error('Failed to load more movies:', err);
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
            <Film className="w-8 h-8 text-brand-red" />
            <span>Movies</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Browse feature films, box office hits, and critically acclaimed cinema.
          </p>
        </div>

        {/* Controls: Advanced Discover & Filter Tabs */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <Link
            href="/discover?type=movie"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-red-600/20 to-brand-red/10 border border-brand-red/30 text-brand-red hover:bg-brand-red/20 text-xs font-bold transition shadow-sm"
          >
            <Compass className="w-4 h-4" />
            <span>Advanced Discover</span>
          </Link>

          <div className="flex items-center gap-2 bg-zinc-900/80 p-1.5 rounded-xl border border-white/10">
            <button
              onClick={() => setTab('popular')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'popular' ? 'bg-brand-red text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Popular
            </button>
            <button
              onClick={() => setTab('topRated')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'topRated' ? 'bg-brand-red text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Top Rated
            </button>
            <button
              onClick={() => setTab('trending')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                tab === 'trending' ? 'bg-brand-red text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Trending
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
          {MOVIE_GENRES.map((genre) => (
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

      {/* Movie Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {Array.from({ length: 15 }).map((_, i) => (
            <MovieCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {items.map((movie) => (
              <MovieCard key={movie.id} item={movie} mediaType="movie" />
            ))}
          </div>

          {/* Infinite Scroll Sentinel & Loading Indicator */}
          {hasMore && (
            <div ref={sentinelRef} className="mt-12 flex justify-center pb-8 min-h-[60px]">
              {isLoadingMore && (
                <div className="flex items-center gap-2.5 px-6 py-3 rounded-full bg-zinc-900/90 border border-white/10 text-zinc-300 text-sm font-medium shadow-xl backdrop-blur-md">
                  <Loader2 className="w-5 h-5 animate-spin text-brand-red" />
                  <span>Loading more movies...</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
