'use client';

import React, { useState, useEffect } from 'react';
import { Star, Check } from 'lucide-react';
import { guestStorage } from '../../lib/guestStorage';

interface RatingWidgetProps {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  posterPath: string | null;
}

export function RatingWidget({ mediaType, tmdbId, title, posterPath }: RatingWidgetProps) {
  const [stars, setStars] = useState(0);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = guestStorage.getUserRating(mediaType, tmdbId);
    if (existing) {
      setStars(existing.stars);
      setNote(existing.note || '');
    } else {
      setStars(0);
      setNote('');
    }
  }, [mediaType, tmdbId]);

  const handleSave = (nextStars = stars) => {
    guestStorage.saveUserRating({
      mediaType,
      tmdbId,
      title,
      posterPath,
      stars: nextStars,
      note: note.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="mt-8 p-4 rounded-2xl bg-zinc-900/60 border border-white/10 max-w-xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Your Rating &amp; Note
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                const next = stars === n ? 0 : n;
                setStars(next);
                handleSave(next);
              }}
              aria-label={`Rate ${n} out of 5`}
              className="p-1 cursor-pointer transition hover:scale-110"
            >
              <Star
                className={`w-5 h-5 ${
                  n <= stars ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {stars > 0 && (
        <div className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write a short note (saved locally)..."
            className="flex-1 bg-zinc-950 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            onClick={() => handleSave(stars)}
            className="px-3.5 py-1.5 rounded-xl bg-brand-red text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : null}
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
