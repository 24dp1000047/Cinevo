'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search as SearchIcon, X, Film, Tv, Star, Play, ArrowRight } from 'lucide-react';
import { useSearch } from '../../hooks/useMedia';
import { FallbackImage } from '../ui/FallbackImage';
import { VoiceSearchButton } from './VoiceSearchButton';
import { formatReleaseYear, formatScore } from '../../lib/utils';
import { Movie, TVShow } from '../../types';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 200);
    return () => clearTimeout(handler);
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setDebouncedQuery('');
      setActiveIndex(-1);
    }
  }, [isOpen]);

  const { data: results = [], isLoading } = useSearch(debouncedQuery);
  const suggestions = results.slice(0, 8);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown' && suggestions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp' && suggestions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && suggestions[activeIndex]) {
          const item = suggestions[activeIndex];
          const type = (item as any).media_type || ((item as Movie).title !== undefined ? 'movie' : 'tv');
          onClose();
          router.push(`/${type}/${item.id}`);
        } else if (query.trim()) {
          onClose();
          router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, suggestions, activeIndex, query, router]);

  if (!isOpen || typeof document === 'undefined') return null;

  const fullSearchUrl = query.trim()
    ? `/search?q=${encodeURIComponent(query.trim())}`
    : '/search';

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-start justify-center pt-14 sm:pt-20 px-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#0d0e12] border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Input Row */}
        <div className="shrink-0 flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <SearchIcon className="w-5 h-5 text-brand-red flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            placeholder="Search movies, series..."
            className="flex-1 min-w-0 bg-black/40 border-2 border-brand-red rounded-md px-3 py-1.5 text-sm sm:text-base text-white placeholder-zinc-500 focus:outline-none"
          />
          <VoiceSearchButton
            onResult={(text) => {
              setQuery(text);
              setDebouncedQuery(text);
              setActiveIndex(-1);
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setDebouncedQuery('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white transition cursor-pointer"
              title="Clear"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300 cursor-pointer flex-shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        {query.trim().length > 0 && (
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/5">
            {isLoading ? (
              <div className="flex items-center gap-3 px-5 py-6 text-sm text-zinc-400">
                <div className="w-4 h-4 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
                <span>Searching...</span>
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-zinc-500">
                No results found for &ldquo;{query.trim()}&rdquo;
              </div>
            ) : (
              suggestions.map((item, idx) => {
                const isMovie = (item as any).media_type
                  ? (item as any).media_type === 'movie'
                  : (item as Movie).title !== undefined;
                const type = isMovie ? 'movie' : 'tv';
                const title = (item as Movie).title || (item as TVShow).name || 'Untitled';
                const date = (item as Movie).release_date || (item as TVShow).first_air_date;
                const year = formatReleaseYear(date);
                const isHighlighted = idx === activeIndex;

                return (
                  <div
                    key={`so-${type}-${item.id}`}
                    className={`flex items-center gap-3.5 px-4 py-3 transition ${
                      isHighlighted ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <Link
                      href={`/${type}/${item.id}`}
                      onClick={onClose}
                      className="flex items-center gap-3.5 flex-1 min-w-0"
                    >
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-800 flex-shrink-0">
                        <FallbackImage
                          path={item.poster_path}
                          tmdbSize="w500"
                          alt={title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate">{title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            {isMovie ? (
                              <Film className="w-3 h-3 text-brand-red" />
                            ) : (
                              <Tv className="w-3 h-3 text-sky-400" />
                            )}
                            <span>{isMovie ? 'Movie' : 'Tv'}</span>
                          </span>
                          {year && <span>• {year}</span>}
                          {item.vote_average > 0 && (
                            <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                              <Star className="w-3 h-3 fill-amber-400" />
                              {formatScore(item.vote_average)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <Link
                      href={`/watch/${type}/${item.id}`}
                      onClick={onClose}
                      className="flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-red/15 hover:bg-brand-red border border-brand-red/40 text-brand-red hover:text-white text-xs font-bold transition"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Play</span>
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Bottom Footer Bar */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-t border-white/10 bg-black/30 text-xs">
          <div className="flex items-center gap-2 text-zinc-400">
            <kbd className="px-2 py-0.5 rounded bg-zinc-800 border border-white/15 text-[11px] font-mono font-semibold text-zinc-200">
              ↵ Enter
            </kbd>
            <span className="hidden sm:inline">to open full search page</span>
          </div>

          <Link
            href={fullSearchUrl}
            onClick={onClose}
            className="inline-flex items-center gap-1 font-bold text-brand-red hover:opacity-85 transition"
          >
            <span>Full Search</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
