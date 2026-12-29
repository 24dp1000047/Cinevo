'use client';

import React, { useState, useEffect } from 'react';
import { Play, CheckCircle2, Check } from 'lucide-react';
import { SeasonDetails, Episode } from '../../types';
import { guestStorage } from '../../lib/guestStorage';
import { FallbackImage } from '../ui/FallbackImage';

interface EpisodeSelectorProps {
  tvId?: number;
  seasonDetails?: SeasonDetails | null;
  currentEpisode: number;
  onSelectEpisode: (ep: Episode) => void;
  totalSeasons?: number;
  currentSeason: number;
  onSelectSeason: (seasonNumber: number) => void;
}

export function EpisodeSelector({
  tvId = 0,
  seasonDetails,
  currentEpisode,
  onSelectEpisode,
  totalSeasons = 1,
  currentSeason,
  onSelectSeason,
}: EpisodeSelectorProps) {
  const [watchedEps, setWatchedEps] = useState<number[]>([]);

  useEffect(() => {
    if (tvId > 0) {
      setWatchedEps(guestStorage.getWatchedEpisodes(tvId, currentSeason));
    }
  }, [tvId, currentSeason]);

  const handleToggleWatched = (e: React.MouseEvent, episodeNumber: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (tvId <= 0) return;
    setWatchedEps(guestStorage.toggleEpisodeWatched(tvId, currentSeason, episodeNumber));
  };

  const totalEps = seasonDetails?.episodes.length || 0;
  const watchedCount = seasonDetails
    ? seasonDetails.episodes.filter((ep) => watchedEps.includes(ep.episode_number)).length
    : 0;
  const progressPct = totalEps > 0 ? Math.round((watchedCount / totalEps) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Season Picker Tabs + Progress Bar */}
      <div className="space-y-2.5 border-b border-white/10 pb-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white">Episodes</h3>
          <span className="text-xs text-zinc-400">
            S{currentSeason}/{totalSeasons}
            {totalEps > 0 ? ` • ${watchedCount}/${totalEps} watched` : ''}
          </span>
        </div>

        {totalEps > 0 && (
          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: totalSeasons }, (_, i) => i + 1).map((s) => {
            const active = s === currentSeason;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onSelectSeason(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border focus:outline-none focus:ring-2 focus:ring-brand-red ${
                  active
                    ? 'bg-brand-red border-brand-red text-white shadow-sm shadow-brand-red/30'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                S{s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Episode Cards Grid / List */}
      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
        {seasonDetails?.episodes.map((ep) => {
          const isSelected = ep.episode_number === currentEpisode;
          const isWatched = watchedEps.includes(ep.episode_number);

          return (
            <div
              key={ep.id}
              className={`group flex items-start gap-3 p-3 rounded-xl transition border ${
                isSelected
                  ? 'bg-brand-red/15 border-brand-red text-white'
                  : 'bg-zinc-900/60 border-white/5 hover:bg-zinc-800/80 hover:border-white/20 text-zinc-300'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectEpisode(ep)}
                className="flex-1 min-w-0 text-left flex items-start gap-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-red rounded-lg"
              >
                <div className="relative flex-shrink-0 w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-zinc-800">
                  <FallbackImage
                    path={ep.still_path}
                    tmdbSize="w500"
                    alt={ep.name}
                    fill
                    sizes="112px"
                    className={`object-cover transition duration-300 ${isWatched ? 'opacity-60' : 'group-hover:scale-105'}`}
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                    <Play className="w-6 h-6 text-white fill-current" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-semibold truncate group-hover:text-white transition">
                      {ep.episode_number}. {ep.name}
                    </h4>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-red flex-shrink-0" />}
                  </div>
                  <p className="text-xs text-zinc-400 line-clamp-2">{ep.overview}</p>
                  <div className="text-[11px] text-zinc-500 mt-1 font-medium">
                    {ep.runtime ? `${ep.runtime} min` : '45 min'}
                    {isWatched ? ' • Watched' : ''}
                  </div>
                </div>
              </button>

              {tvId > 0 && (
                <button
                  type="button"
                  onClick={(e) => handleToggleWatched(e, ep.episode_number)}
                  title={isWatched ? 'Mark unwatched' : 'Mark as watched'}
                  aria-label={isWatched ? `Mark episode ${ep.episode_number} unwatched` : `Mark episode ${ep.episode_number} watched`}
                  className={`flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center transition cursor-pointer mt-1 ${
                    isWatched
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'bg-zinc-800/80 border-white/15 text-zinc-500 hover:text-white hover:border-emerald-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
