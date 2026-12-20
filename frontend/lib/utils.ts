import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMinutes(minutes?: number): string {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatReleaseYear(dateStr?: string): string {
  if (!dateStr) return '';
  return dateStr.split('-')[0];
}

export function formatScore(score?: number): string {
  if (!score) return '0.0';
  return score.toFixed(1);
}

const FALLBACK_POSTER_URL =
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1000&auto=format&fit=crop';
const DEFAULT_PAGES_IMAGE_PROXY_URL = 'https://cinevo-1rf.pages.dev/img';
const DIRECT_TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

const TMDB_IMAGE_BASES: string[] = (() => {
  const raw: string[] = [];
  const primary = process.env.NEXT_PUBLIC_TMDB_IMAGE_PROXY_URL?.trim();
  const extra = process.env.NEXT_PUBLIC_TMDB_IMAGE_PROXY_URLS?.trim();
  if (primary) raw.push(primary);
  if (extra) {
    for (const entry of extra.split(',')) {
      if (entry.trim()) raw.push(entry.trim());
    }
  }
  const seen = new Set<string>();
  const bases: string[] = [];
  for (const item of raw) {
    const clean = item.replace(/\/+$/, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      bases.push(clean);
    }
  }
  if (!seen.has(DEFAULT_PAGES_IMAGE_PROXY_URL)) {
    bases.push(DEFAULT_PAGES_IMAGE_PROXY_URL);
  }
  if (!seen.has(DIRECT_TMDB_IMAGE_BASE)) {
    bases.push(DIRECT_TMDB_IMAGE_BASE);
  }
  return bases;
})();

export function getTmdbImageFallbackUrls(
  path: string | null | undefined,
  size: 'w500' | 'original' = 'w500'
): string[] {
  if (!path) return [FALLBACK_POSTER_URL];
  if (path.startsWith('http')) return [path, FALLBACK_POSTER_URL];
  return [...TMDB_IMAGE_BASES.map((base) => `${base}/${size}${path}`), FALLBACK_POSTER_URL];
}

export function getTmdbImageUrl(path: string | null | undefined, size: 'w500' | 'original' = 'w500'): string {
  return getTmdbImageFallbackUrls(path, size)[0];
}
