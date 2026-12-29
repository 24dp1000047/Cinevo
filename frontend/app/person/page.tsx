'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, User, Calendar, MapPin } from 'lucide-react';
import { usePersonDetails, usePersonCredits } from '../../hooks/useMedia';
import { FallbackImage } from '../../components/ui/FallbackImage';
import { MovieCard } from '../../components/movie-card/MovieCard';

function PersonContent() {
  const searchParams = useSearchParams();
  const personId = parseInt(searchParams.get('id') || '0', 10);

  const { data: person, isLoading: isPersonLoading } = usePersonDetails(personId);
  const { data: credits = [], isLoading: isCreditsLoading } = usePersonCredits(personId);

  if (!personId || isNaN(personId)) {
    return (
      <div className="pt-28 pb-20 px-4 text-center min-h-screen">
        <User className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-300 font-semibold">No actor or director selected.</p>
        <Link href="/" className="inline-block mt-4 px-5 py-2 rounded-xl bg-brand-red text-white text-sm font-bold">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-4 md:px-12 max-w-7xl mx-auto min-h-screen">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>

      {isPersonLoading ? (
        <div className="flex items-center justify-center py-20 text-zinc-400 gap-3">
          <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading profile...</span>
        </div>
      ) : !person ? (
        <div className="text-center py-20 text-zinc-500">
          <p className="text-lg font-semibold">Could not load this profile.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-6 mb-10 p-6 rounded-3xl bg-zinc-900/60 border border-white/10">
            <div className="relative w-36 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-800 flex-shrink-0 mx-auto sm:mx-0">
              <FallbackImage
                path={person.profile_path}
                tmdbSize="w500"
                alt={person.name || 'Actor'}
                fill
                sizes="176px"
                className="object-cover"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-2">
                  {person.known_for_department || 'Artist'}
                </span>
                <h1 className="text-3xl font-black text-white">{person.name}</h1>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                {person.birthday && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                    {person.birthday}
                  </span>
                )}
                {person.place_of_birth && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                    {person.place_of_birth}
                  </span>
                )}
              </div>

              {person.biography && (
                <p className="text-sm text-zinc-300 leading-relaxed line-clamp-6">
                  {person.biography}
                </p>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-white mb-5">
              Filmography ({credits.length})
            </h2>
            {isCreditsLoading ? (
              <div className="py-12 text-center text-zinc-500 text-sm">Loading credits...</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {credits.slice(0, 40).map((item) => {
                  const type = (item as any).media_type === 'tv' ? 'tv' : 'movie';
                  return (
                    <MovieCard
                      key={`${type}-${item.id}`}
                      item={item}
                      mediaType={type}
                      className="w-full"
                    />
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function PersonPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PersonContent />
    </Suspense>
  );
}
