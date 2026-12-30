'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Search,
  Clapperboard,
  Tv,
  Compass,
  Bookmark,
  Download,
  Sparkles,
  Settings,
  Film,
  Menu,
  X,
  Clock,
  Calendar,
  Shuffle,
} from 'lucide-react';
import { SearchOverlay } from '../search/SearchOverlay';
import { WhatsNewModal } from './WhatsNewModal';
import { LATEST_UPDATE_ID } from '../../lib/changelog';
import { useWatchlist, useTrendingAll } from '../../hooks/useMedia';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: watchlist = [] } = useWatchlist();
  const { data: trendingPool = [] } = useTrendingAll();

  const handleSurpriseMe = () => {
    if (!trendingPool.length) return;
    const pick = trendingPool[Math.floor(Math.random() * trendingPool.length)];
    const type = (pick as any).media_type || ((pick as any).title ? 'movie' : 'tv');
    setIsMobileMenuOpen(false);
    router.push(`/${type}/${pick.id}`);
  };
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  const [hasUnreadUpdate, setHasUnreadUpdate] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNativeApp, setIsNativeApp] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const lastSeen = localStorage.getItem('cinevo_last_seen_update');
      setHasUnreadUpdate(lastSeen !== LATEST_UPDATE_ID);
      setIsNativeApp(window.location.hostname === 'cinevo.local');
    }
  }, []);

  const openWhatsNew = () => {
    setIsWhatsNewOpen(true);
    setHasUnreadUpdate(false);
    setIsMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cinevo_last_seen_update', LATEST_UPDATE_ID);
    }
  };

  // Global Ctrl+K or Cmd+K shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navItems = [
    { name: 'Home', href: '/', icon: Home, match: (p: string) => p === '/' },
    { name: 'Movies', href: '/movies', icon: Clapperboard, match: (p: string) => p.startsWith('/movies') || p.startsWith('/movie/') },
    { name: 'Shows', href: '/series', icon: Tv, match: (p: string) => p.startsWith('/series') || p.startsWith('/tv/') },
    { name: 'Upcoming', href: '/upcoming', icon: Calendar, match: (p: string) => p.startsWith('/upcoming') },
    { name: 'Discover', href: '/discover', icon: Compass, match: (p: string) => p.startsWith('/discover') },
    {
      name: 'My List',
      href: '/my-list',
      icon: Bookmark,
      badge: watchlist.length > 0 ? watchlist.length : undefined,
      match: (p: string) => p.startsWith('/my-list'),
    },
  ];

  const isWatchPage = pathname.startsWith('/watch');

  return (
    <>
      {/* Desktop & TV Centered Floating Frosted-Glass Pill Navbar */}
      <header className="hidden md:flex fixed top-4 left-0 right-0 z-40 items-center justify-center px-4 pointer-events-none select-none">
        <nav className="pointer-events-auto flex items-center gap-1 rounded-full bg-zinc-900/45 backdrop-blur-xl border border-white/15 shadow-[0_8px_32px_rgba(0,0,0,0.45)] px-2.5 py-1.5">
          {/* Brand Logo */}
          <Link
            href="/"
            title="Cinevo Home"
            className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-tr from-brand-red to-red-500 text-white shadow-md shadow-red-900/40 mr-1.5 hover:scale-105 transition flex-shrink-0"
          >
            <Film className="w-4 h-4" />
          </Link>

          {/* Main Navigation Pills */}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-sm transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-black font-bold shadow-md'
                    : 'text-white/75 hover:text-white hover:bg-white/10 font-medium'
                }`}
              >
                {isActive && <Icon className="w-4 h-4 stroke-[2.2]" />}
                <span>{item.name}</span>
                {item.badge !== undefined && (
                  <span
                    className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      isActive ? 'bg-brand-red text-white' : 'bg-white/20 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Subtle Divider */}
          <span className="w-px h-5 bg-white/20 mx-1.5" />

          {/* Search Icon */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search"
            title="Search (Ctrl+K)"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Surprise Me Random Picker */}
          <button
            type="button"
            onClick={handleSurpriseMe}
            aria-label="Surprise Me"
            title="Surprise Me (random trending title)"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
          </button>

          {/* History Icon */}
          <Link
            href="/history"
            aria-label="History"
            title="Watch History"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              pathname.startsWith('/history')
                ? 'bg-white text-black'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Clock className="w-4 h-4" />
          </Link>

          {/* What's New Icon */}
          <button
            type="button"
            onClick={openWhatsNew}
            aria-label="What's New"
            title="What's New"
            className="relative w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-amber-300 hover:bg-white/10 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {hasUnreadUpdate && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-red ring-2 ring-zinc-900" />
            )}
          </button>

          {/* Settings / Preferences Icon */}
          <Link
            href="/profile"
            aria-label="Preferences"
            title="Preferences"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              pathname.startsWith('/profile')
                ? 'bg-white text-black'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Settings className="w-4 h-4" />
          </Link>
        </nav>

        {/* Highlighted Get App Pill on Right (Web only, hidden on /watch) */}
        {!isNativeApp && !isWatchPage && (
          <Link
            href="/download"
            className="pointer-events-auto fixed top-4 right-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white text-xs font-bold shadow-xl shadow-red-900/40 ring-1 ring-red-400/50 transition hover:scale-105"
          >
            <Download className="w-4 h-4" />
            <span>Get App</span>
          </Link>
        )}
      </header>

      {/* Mobile Floating Frosted-Glass Pill Header */}
      <header className="md:hidden fixed top-3 left-3 right-3 z-40">
        <div className="flex items-center justify-between rounded-full bg-zinc-900/65 backdrop-blur-xl border border-white/15 shadow-2xl px-3 py-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-red to-red-500 flex items-center justify-center shadow-md shadow-red-900/40">
              <Film className="w-4 h-4 text-white" />
            </span>
            <span className="text-base font-black tracking-wider text-white uppercase">
              CINE<span className="text-brand-red">VO</span>
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            {!isNativeApp && (
              <Link
                href="/download"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-brand-red to-red-600 text-white text-[11px] font-bold shadow-md"
              >
                <Download className="w-3 h-3" />
                <span>App</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="w-8 h-8 rounded-full bg-white/10 text-white/90 flex items-center justify-center"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center"
              aria-label="Toggle Menu"
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="mt-2 p-3 rounded-3xl bg-zinc-900/90 backdrop-blur-xl border border-white/15 shadow-2xl flex flex-col gap-1">
            {navItems.map((link) => {
              const Icon = link.icon;
              const isActive = link.match(pathname);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between py-2.5 px-4 rounded-full text-sm font-semibold transition ${
                    isActive ? 'bg-white text-black' : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{link.name}</span>
                  </span>
                  {link.badge !== undefined && (
                    <span className={`px-2 py-0.5 text-xs rounded-full font-bold ${isActive ? 'bg-brand-red text-white' : 'bg-white/20 text-white'}`}>
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/history"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 py-2.5 px-4 rounded-full text-sm font-medium text-white/80 hover:bg-white/10"
            >
              <Clock className="w-4 h-4" /> History
            </Link>
            <button
              type="button"
              onClick={openWhatsNew}
              className="flex items-center justify-between py-2.5 px-4 rounded-full text-sm font-medium text-amber-300 hover:bg-white/10 border-t border-white/10 pt-3 mt-1 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4" /> What&apos;s New
              </span>
              {hasUnreadUpdate && (
                <span className="px-2 py-0.5 text-[10px] rounded-full bg-brand-red text-white font-bold">
                  New
                </span>
              )}
            </button>
            <Link
              href="/profile"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 py-2.5 px-4 rounded-full text-sm font-medium text-white/80 hover:bg-white/10"
            >
              <Settings className="w-4 h-4" /> Preferences
            </Link>
          </div>
        )}
      </header>

      {/* Global Search Overlay */}
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* What's New Changelog Modal */}
      <WhatsNewModal isOpen={isWhatsNewOpen} onClose={() => setIsWhatsNewOpen(false)} />
    </>
  );
}
