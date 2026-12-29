'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Star, ArrowLeft } from 'lucide-react';
import { useUpcomingMovies } from '../../hooks/useMedia';
import { FallbackImage } from '../../components/ui/FallbackImage';
import { formatScore } from '../../lib/utils';

function getCountdownBadge(dateStr?: string): { label: string; highlight: boolean } {
  if (!dateStr) return { label: 'Coming Soon', highlight: false };
  const target = new Date(dateStr + 'T00:00:00');
  if (isNaN(target.getTime())) return { label: 'Coming Soon', highlight: false };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { label: 'Out Now', highlight: true };
  if (diffDays === 1) return { label: 'Tomorrow', highlight: true };
  return { label: `In ${diffDays} days`, highlight: diffDays <= 7 };
}

export default function UpcomingPage() {
  const { data: upcoming = [], isLoading } = useUpcomingMovies();

  const sorted = [...upcoming].sort((a, b) =>
    (a.release_date || '9999-12-31').localeCompare(b.release_date || '9999-12-31')
  );

  return (
    <div className="pt-24 pb-20 px-4 md:px-12 max-w-7xl mx-auto min-h-screen">
      <div className="mb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white mb-4 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <h1 className="text-3xl md:text-4xl font-black text-white flex items-center gap-3">
          <Calendar className="w-8 h-8 text-amber-400" />
          <span>Upcoming Releases</span>
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Countdown calendar for new theatrical and digital movie releases.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-zinc-400 gap-3">
          <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading release calendar...</span>
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-20 text-zinc-500">
          <p className="text-lg font-semibold">No upcoming releases available right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sorted.map((movie) => {
            const countdown = getCountdownBadge(movie.release_date);
            return (
              <Link
                key={movie.id}
                href={`/movie/${movie.id}`}
                className="group flex gap-4 p-3 rounded-2xl bg-zinc-900/70 border border-white/5 hover:border-amber-400/40 hover:bg-zinc-900 transition"
              >
                <div className="relative w-24 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0">
                  <FallbackImage
                    path={movie.poster_path}
                    tmdbSize="w500"
                    alt={movie.title}
                    fill
                    sizes="96px"
                    className="object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${
                        countdown.highlight
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {countdown.label}
                    </span>
                    <h2 className="text-sm font-bold text-white line-clamp-2 group-hover:text-amber-300 transition">
                      {movie.title}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                      {movie.overview || 'Release details coming soon.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 mt-2">
                    <span>{movie.release_date || 'TBA'}</span>
                    {movie.vote_average > 0 && (
                      <span className="flex items-center gap-1 text-amber-400 font-semibold">
                        <Star className="w-3 h-3 fill-current" />
                        {formatScore(movie.vote_average)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
