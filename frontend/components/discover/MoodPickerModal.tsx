'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, X, Play, Info, RotateCcw, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { Movie, TVShow } from '../../types';
import { FallbackImage } from '../ui/FallbackImage';
import { formatReleaseYear, formatScore } from '../../lib/utils';

const MOODS = [
  { id: 'action', label: 'Action & Adrenaline', genre: 28 },
  { id: 'comedy', label: 'Light & Funny', genre: 35 },
  { id: 'scifi', label: 'Mind-Bending Sci-Fi', genre: 878 },
  { id: 'thriller', label: 'Edge-of-Seat Thriller', genre: 53 },
  { id: 'drama', label: 'Emotional Drama', genre: 18 },
  { id: 'horror', label: 'Late-Night Horror', genre: 27 },
];

const LANGUAGES = [
  { id: 'any', label: 'Any Language' },
  { id: 'hi', label: 'Hindi' },
  { id: 'en', label: 'English' },
  { id: 'te', label: 'South Indian (Telugu)' },
  { id: 'ko', label: 'Korean' },
];

interface MoodPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MoodPickerModal({ isOpen, onClose }: MoodPickerModalProps) {
  const [mood, setMood] = useState(MOODS[0]);
  const [lang, setLang] = useState(LANGUAGES[0]);
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [loading, setLoading] = useState(false);
  const [picks, setPicks] = useState<(Movie | TVShow)[]>([]);
  const [pickIdx, setPickIdx] = useState(0);

  if (!isOpen) return null;

  const findPick = async () => {
    setLoading(true);
    try {
      const results =
        lang.id === 'any'
          ? await api.discoverMedia({
              mediaType,
              genres: [mood.genre],
              sortBy: 'vote_average.desc',
              minRating: 6.5,
              page: 1,
            })
          : await api.getMediaByLanguage(mediaType, lang.id, [mood.genre], 1);

      const clean = results.length > 0 ? results : await api.getTrendingAll(1);
      setPicks(clean);
      setPickIdx(Math.floor(Math.random() * Math.min(clean.length, 10)));
    } finally {
      setLoading(false);
    }
  };

  const currentPick = picks[pickIdx];
  const pickType = currentPick
    ? (currentPick as any).media_type || ((currentPick as Movie).title ? 'movie' : 'tv')
    : mediaType;
  const pickTitle = currentPick
    ? (currentPick as Movie).title || (currentPick as TVShow).name || 'Untitled'
    : '';
  const pickYear = currentPick
    ? formatReleaseYear((currentPick as Movie).release_date || (currentPick as TVShow).first_air_date)
    : '';

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl bg-[#111115] border border-white/15 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close picker"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart Mood Picker</span>
          </div>
          <h2 className="text-2xl font-black text-white">What Should I Watch?</h2>
        </div>

        {!currentPick ? (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">1. Format</p>
              <div className="flex gap-2">
                {(['movie', 'tv'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMediaType(t)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      mediaType === t
                        ? 'bg-white text-black border-white'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
                    }`}
                  >
                    {t === 'movie' ? 'Movie' : 'TV Series'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">2. Mood</p>
              <div className="grid grid-cols-2 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition text-left cursor-pointer ${
                      mood.id === m.id
                        ? 'bg-brand-red text-white border-brand-red'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">3. Language</p>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      lang.id === l.id
                        ? 'bg-amber-400 text-black border-amber-400'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={findPick}
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Picking...' : 'Pick Something For Me'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-4 p-3 rounded-2xl bg-zinc-900 border border-white/10">
              <div className="relative w-24 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0">
                <FallbackImage
                  path={currentPick.poster_path}
                  tmdbSize="w500"
                  alt={pickTitle}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-amber-400 font-bold mb-1">
                  ★ {formatScore(currentPick.vote_average)} {pickYear ? `• ${pickYear}` : ''}
                </p>
                <h3 className="text-lg font-black text-white leading-tight">{pickTitle}</h3>
                <p className="text-xs text-zinc-400 mt-1.5 line-clamp-4">{currentPick.overview}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/watch/${pickType}/${currentPick.id}`}
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Watch Now
              </Link>
              <Link
                href={`/${pickType}/${currentPick.id}`}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Info className="w-3.5 h-3.5" /> Details
              </Link>
              <button
                type="button"
                onClick={() => setPickIdx((prev) => (prev + 1) % picks.length)}
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Spin Again
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPicks([])}
              className="w-full text-center text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Change Mood / Language
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
