'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { Play, Plus, Check, Star, Clock, Calendar, ArrowLeft, Film } from 'lucide-react';
import { useMovieDetails, useMovieCredits, useSimilarMovies, useWatchlist, useCollection } from '../../../hooks/useMedia';
import { getTmdbImageUrl, formatMinutes, formatReleaseYear, formatScore } from '../../../lib/utils';
import { MovieCard } from '../../../components/movie-card/MovieCard';
import { Skeleton } from '../../../components/ui/Skeleton';
import { TrailerModal } from '../../../components/trailer/TrailerModal';
import { RatingWidget } from '../../../components/ui/RatingWidget';

export default function MovieDetailsClient({ id }: { id?: string }) {
  const clientParams = useParams();
  const pathname = usePathname();
  const [resolvedId, setResolvedId] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/movie\/(\d+)/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    const rawId = id || (clientParams?.id as string);
    const parsed = rawId ? parseInt(rawId, 10) : 550;
    return !isNaN(parsed) && parsed > 0 ? parsed : 550;
  });
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/movie\/(\d+)/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!isNaN(parsed) && parsed > 0) setResolvedId(parsed);
      }
    }
  }, [pathname, id]);

  const movieId = resolvedId;

  const { data: movie, isLoading: isMovieLoading } = useMovieDetails(movieId);
  const { data: credits } = useMovieCredits(movieId);
  const { data: similar = [] } = useSimilarMovies(movieId);
  const collectionId = (movie as any)?.belongs_to_collection?.id;
  const { data: collection } = useCollection(collectionId);
  const { data: watchlist = [], toggleWatchlist } = useWatchlist();

  if (isMovieLoading) {
    return (
      <div className="pt-24 px-6 md:px-16 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-[60vh] w-full rounded-2xl" />
        <Skeleton className="h-10 w-1/3 rounded-lg" />
        <Skeleton className="h-24 w-2/3 rounded-lg" />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="pt-32 text-center text-zinc-400">
        <h2 className="text-2xl font-bold text-white mb-2">Movie Not Found</h2>
        <p className="mb-6">The film you requested could not be located.</p>
        <Link href="/" className="px-6 py-2.5 rounded-xl bg-brand-red text-white font-semibold">
          Return Home
        </Link>
      </div>
    );
  }

  const isBookmarked = watchlist.some((w) => w.tmdbId === movie.id && w.mediaType === 'movie');
  const backdropUrl = getTmdbImageUrl(movie.backdrop_path, 'original');
  const posterUrl = getTmdbImageUrl(movie.poster_path, 'w500');

  const handleToggle = () => {
    toggleWatchlist({
      tmdbId: movie.id,
      mediaType: 'movie',
      title: movie.title,
      posterPath: movie.poster_path,
      voteAverage: movie.vote_average,
    });
  };

  return (
    <div className="min-h-screen">
      {/* Backdrop Header */}
      <div className="relative w-full h-[65vh] md:h-[75vh] overflow-hidden">
        <Image
          src={backdropUrl}
          alt={movie.title}
          fill
          priority
          className="object-cover object-top opacity-40 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-transparent" />

        {/* Back navigation */}
        <div className="absolute top-20 left-6 md:left-16 z-20">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 hover:bg-black/80 text-zinc-300 hover:text-white backdrop-blur-md text-xs font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse</span>
          </Link>
        </div>
      </div>

      {/* Details Container */}
      <div className="max-w-7xl mx-auto px-6 md:px-16 -mt-48 relative z-20">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
          {/* Poster */}
          <div className="relative flex-shrink-0 w-56 sm:w-64 md:w-72 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-zinc-900 mx-auto md:mx-0">
            <Image src={posterUrl} alt={movie.title} fill priority className="object-cover" />
          </div>

          {/* Info */}
          <div className="flex-1 text-left">
            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center gap-3 text-sm mb-3">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                <Star className="w-4 h-4 fill-current" />
                {formatScore(movie.vote_average)}
              </span>
              <span className="flex items-center gap-1.5 text-zinc-300 font-medium">
                <Calendar className="w-4 h-4 text-zinc-500" />
                {formatReleaseYear(movie.release_date)}
              </span>
              <span className="text-zinc-500">•</span>
              <span className="flex items-center gap-1.5 text-zinc-300 font-medium">
                <Clock className="w-4 h-4 text-zinc-500" />
                {formatMinutes(movie.runtime) || '120m'}
              </span>
              <span className="px-2 py-0.5 text-xs rounded bg-white/10 text-zinc-300 uppercase tracking-wider">
                Ultra HD
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-2">
              {movie.title}
            </h1>

            {movie.tagline && (
              <p className="text-base sm:text-lg italic text-zinc-400 mb-3 font-normal">
                &ldquo;{movie.tagline}&rdquo;
              </p>
            )}

            {/* Clickable Genre Pills */}
            {movie.genres && movie.genres.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {movie.genres.map((genre) => (
                  <Link
                    key={genre.id}
                    href={`/discover?type=movie&genre=${genre.id}`}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800/80 hover:bg-red-600/20 hover:text-brand-red border border-white/10 hover:border-red-500/30 text-zinc-300 transition"
                  >
                    {genre.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Synopsis */}
            <div className="mb-8">
              <h3 className="text-sm uppercase tracking-wider text-zinc-400 font-bold mb-2">Overview</h3>
              <p className="text-sm md:text-base text-zinc-300 leading-relaxed font-normal max-w-3xl">
                {movie.overview}
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 mb-8">
              <Link
                href={`/watch/movie/${movie.id}`}
                className="flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold transition shadow-xl shadow-red-900/30 hover:scale-105"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Watch Movie</span>
              </Link>

              <button
                onClick={() => setIsTrailerOpen(true)}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold transition backdrop-blur-md hover:scale-105"
              >
                <Film className="w-5 h-5 text-brand-red" />
                <span>Watch Trailer</span>
              </button>

              <button
                onClick={handleToggle}
                className={`flex items-center gap-2 px-6 py-3.5 rounded-xl font-medium border backdrop-blur-md transition hover:scale-105 ${
                  isBookmarked
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-zinc-900/80 border-white/15 text-zinc-200 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {isBookmarked ? <Check className="w-5 h-5 text-emerald-400" /> : <Plus className="w-5 h-5" />}
                <span>{isBookmarked ? 'In Watchlist' : 'Add to List'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Personal Rating & Note */}
        <RatingWidget
          mediaType="movie"
          tmdbId={movie.id}
          title={movie.title}
          posterPath={movie.poster_path}
        />

        {/* All Parts in Franchise Collection (Chronological Order) */}
        {collection && collection.parts.length > 1 && (
          <div className="mt-12 pt-8 border-t border-white/10">
            <h3 className="text-xl font-bold text-white mb-6">
              {collection.name} — All Parts
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {collection.parts.map((part) => (
                <MovieCard
                  key={part.id}
                  item={part}
                  mediaType="movie"
                  className="w-full"
                />
              ))}
            </div>
          </div>
        )}

        {/* Cast Section */}
        {credits && credits.cast && credits.cast.length > 0 && (
          <div className="mt-16 pt-8 border-t border-white/10">
            <h3 className="text-xl font-bold text-white mb-6">Top Cast</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {credits.cast.slice(0, 6).map((actor) => (
                <Link
                  key={actor.id}
                  href={`/person?id=${actor.id}`}
                  className="flex items-center gap-3 p-2 rounded-xl bg-zinc-900/60 border border-white/5 hover:border-amber-400/40 hover:bg-zinc-900 transition"
                >
                  <div className="relative w-12 h-12 rounded-full overflow-hidden bg-zinc-800 flex-shrink-0">
                    <Image
                      src={getTmdbImageUrl(actor.profile_path, 'w500')}
                      alt={actor.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{actor.name}</h4>
                    <p className="text-[11px] text-zinc-400 truncate">{actor.character}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {similar.length > 0 && (
          <div className="mt-16 pt-8 border-t border-white/10">
            <h3 className="text-xl font-bold text-white mb-6">More Like This</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {similar.slice(0, 5).map((sim) => (
                <MovieCard key={sim.id} item={sim} mediaType="movie" />
              ))}
            </div>
          </div>
        )}
      </div>

      <TrailerModal
        isOpen={isTrailerOpen}
        onClose={() => setIsTrailerOpen(false)}
        mediaType="movie"
        tmdbId={movie.id}
        title={movie.title}
      />
    </div>
  );
}
