'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { Movie, TVShow } from '../../types';
import { FallbackImage } from '../ui/FallbackImage';

interface TopTenRowProps {
  items: (Movie | TVShow)[];
}

export function TopTenRow({ items }: TopTenRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const top = items.slice(0, 10);

  if (top.length === 0) return null;

  const scroll = (dir: 'left' | 'right') => {
    if (!rowRef.current) return;
    const amount = window.innerWidth * 0.65;
    rowRef.current.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  return (
    <section className="px-4 md:px-12 py-2">
      <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white mb-4 flex items-center gap-2">
        <Flame className="w-5 h-5 text-brand-red" />
        <span>Top 10 Today</span>
      </h2>

      <div className="relative">
        <button
          type="button"
          onClick={() => scroll('left')}
          aria-label="Scroll Top 10 left"
          className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-black/75 hover:bg-brand-red border border-white/20 text-white items-center justify-center transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div ref={rowRef} className="flex items-end gap-4 overflow-x-auto no-scrollbar py-2 pl-2 pr-4">
          {top.map((item, idx) => {
            const type = (item as any).media_type || ((item as Movie).title ? 'movie' : 'tv');
            const title = (item as Movie).title || (item as TVShow).name || 'Untitled';
            return (
              <Link
                key={`top10-${type}-${item.id}`}
                href={`/${type}/${item.id}`}
                data-tv-card="true"
                className="group relative flex items-end flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-amber-400 rounded-xl"
              >
                <span
                  aria-hidden="true"
                  className="select-none font-black leading-none text-[110px] sm:text-[135px] tracking-tighter -mr-6 z-0 text-transparent transition-transform duration-200 group-hover:scale-105"
                  style={{
                    WebkitTextStroke: '3px rgba(255,255,255,0.45)',
                  }}
                >
                  {idx + 1}
                </span>
                <div className="relative w-32 sm:w-36 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-900 border border-white/10 group-hover:border-brand-red/60 shadow-xl z-10 transition-transform duration-200 group-hover:-translate-y-1">
                  <FallbackImage
                    path={item.poster_path}
                    tmdbSize="w500"
                    alt={title}
                    fill
                    sizes="144px"
                    className="object-cover"
                  />
                </div>
              </Link>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scroll('right')}
          aria-label="Scroll Top 10 right"
          className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-black/75 hover:bg-brand-red border border-white/20 text-white items-center justify-center transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
