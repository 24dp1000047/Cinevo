'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bookmark, Clock, Tv, Settings, Trash2, CheckCircle2, Download, Upload, Copy, AlertCircle, Palette, Star } from 'lucide-react';
import { useWatchlist, useHistory } from '../../hooks/useMedia';
import { ACCENT_THEMES, AccentThemeId, guestStorage, UserRatingItem } from '../../lib/guestStorage';
import { useQueryClient } from '@tanstack/react-query';

export default function ProfilePage() {
  const { data: watchlist = [] } = useWatchlist();
  const { data: history = [] } = useHistory();
  const queryClient = useQueryClient();
  const [clearedMessage, setClearedMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncCode, setSyncCode] = useState('');
  const [activeTheme, setActiveTheme] = useState<AccentThemeId>('red');
  const [ratings, setRatings] = useState<UserRatingItem[]>([]);

  useEffect(() => {
    setActiveTheme(guestStorage.getAccentTheme());
    setRatings(guestStorage.getAllUserRatings());
  }, []);

  const handleThemeChange = (id: AccentThemeId) => {
    guestStorage.saveAccentTheme(id);
    setActiveTheme(id);
    setClearedMessage(`Theme switched to ${ACCENT_THEMES[id].name}.`);
    setTimeout(() => setClearedMessage(null), 2500);
  };

  const handleExportJson = () => {
    try {
      const payload = guestStorage.exportBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cinevo-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setClearedMessage('Backup JSON downloaded.');
      setSyncError(null);
      setTimeout(() => setClearedMessage(null), 3000);
    } catch {
      setSyncError('Could not export backup.');
    }
  };

  const handleCopySyncCode = async () => {
    try {
      const payload = guestStorage.exportBackup();
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      setSyncCode(encoded);
      await navigator.clipboard?.writeText(encoded);
      setClearedMessage('Sync code copied to clipboard! Paste it on another device to sync.');
      setSyncError(null);
      setTimeout(() => setClearedMessage(null), 4000);
    } catch {
      setSyncError('Could not generate sync code.');
    }
  };

  const handleImportCode = () => {
    const trimmed = syncCode.trim();
    if (!trimmed) {
      setSyncError('Paste a sync code or JSON backup first.');
      return;
    }
    try {
      const rawJson = trimmed.startsWith('{')
        ? trimmed
        : decodeURIComponent(escape(atob(trimmed)));
      const parsed = JSON.parse(rawJson);
      const result = guestStorage.importBackup(parsed);
      queryClient.invalidateQueries({ queryKey: ['watchlist'] });
      queryClient.invalidateQueries({ queryKey: ['history'] });
      setClearedMessage(`Synced! ${result.watchlistCount} in My List, ${result.historyCount} in History.`);
      setSyncError(null);
      setSyncCode('');
      setTimeout(() => setClearedMessage(null), 4000);
    } catch {
      setSyncError('Invalid sync code or JSON file.');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const result = guestStorage.importBackup(parsed);
        queryClient.invalidateQueries({ queryKey: ['watchlist'] });
        queryClient.invalidateQueries({ queryKey: ['history'] });
        setClearedMessage(`Imported! ${result.watchlistCount} in My List, ${result.historyCount} in History.`);
        setSyncError(null);
        setTimeout(() => setClearedMessage(null), 4000);
      } catch {
        setSyncError('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearHistory = () => {
    if (confirm('Are you sure you want to clear your entire watch history?')) {
      guestStorage.clearHistory();
      queryClient.invalidateQueries({ queryKey: ['history'] });
      setClearedMessage('Watch history cleared.');
      setTimeout(() => setClearedMessage(null), 3000);
    }
  };

  const handleClearWatchlist = () => {
    if (confirm('Are you sure you want to clear all bookmarked titles in My List?')) {
      guestStorage.clearWatchlist();
      queryClient.invalidateQueries({ queryKey: ['watchlist'] });
      setClearedMessage('My List cleared.');
      setTimeout(() => setClearedMessage(null), 3000);
    }
  };

  return (
    <div className="pt-24 px-4 md:px-12 max-w-4xl mx-auto min-h-screen pb-20">
      <div className="pb-6 border-b border-white/10 mb-8">
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-brand-red" />
          <span>Library & Preferences</span>
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Manage your local library, saved bookmarks, and streaming playback settings.
        </p>
      </div>

      {clearedMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span>{clearedMessage}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-brand-red/10 text-brand-red">
                <Bookmark className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{watchlist.length}</div>
                <div className="text-xs text-zinc-400">Bookmarked Titles in My List</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/5">
              <Link href="/my-list" className="text-xs text-brand-red font-semibold hover:underline">
                Open My List →
              </Link>
              {watchlist.length > 0 && (
                <button
                  onClick={handleClearWatchlist}
                  className="text-xs text-zinc-500 hover:text-red-400 transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">{history.length}</div>
                <div className="text-xs text-zinc-400">Streamed Titles in History</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/5">
              <Link href="/history" className="text-xs text-indigo-400 font-semibold hover:underline">
                Open History →
              </Link>
              {history.length > 0 && (
                <button
                  onClick={handleClearHistory}
                  className="text-xs text-zinc-500 hover:text-red-400 transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Accent Color Themes */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-white/10 space-y-4 shadow-xl">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Palette className="w-5 h-5 text-brand-red" />
              <span>Color Theme (Buttons, Highlights &amp; Background)</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Instantly changes accent buttons, gradient pills, active indicators, ambient glow, and backdrop tone.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(Object.entries(ACCENT_THEMES) as [AccentThemeId, (typeof ACCENT_THEMES)[AccentThemeId]][]).map(
              ([id, theme]) => {
                const selected = id === activeTheme;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleThemeChange(id)}
                    className={`group text-left p-3 rounded-2xl border transition cursor-pointer flex flex-col gap-2.5 ${
                      selected
                        ? 'bg-zinc-800 border-white ring-2 ring-white/40 shadow-xl'
                        : 'bg-zinc-950/90 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div
                      className="w-full h-9 rounded-xl flex items-center justify-center shadow-md"
                      style={{
                        background: `linear-gradient(135deg, ${theme.hex}, ${theme.hexTo})`,
                      }}
                    >
                      <span className="text-[10px] font-black uppercase tracking-wider text-white drop-shadow">
                        {selected ? 'Active' : 'Preview'}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white leading-tight">{theme.name}</p>
                      <p className="text-[10px] text-zinc-400 truncate mt-0.5">{theme.tagline}</p>
                    </div>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Your Rated Titles */}
        {ratings.length > 0 && (
          <div className="p-6 rounded-3xl bg-zinc-900/60 border border-white/10 space-y-3 shadow-xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <span>Your Ratings ({ratings.length})</span>
            </h3>
            <div className="space-y-2">
              {ratings.slice(0, 10).map((r) => (
                <Link
                  key={`${r.mediaType}-${r.tmdbId}`}
                  href={`/${r.mediaType}/${r.tmdbId}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-950/70 border border-white/5 hover:border-amber-400/40 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{r.title}</p>
                    {r.note && <p className="text-xs text-zinc-400 truncate mt-0.5">{r.note}</p>}
                  </div>
                  <span className="flex items-center gap-1 text-amber-400 text-xs font-bold flex-shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.stars}/5
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Playback Settings */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-white/10 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Tv className="w-5 h-5 text-zinc-400" />
            <span>Playback Preferences</span>
          </h3>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <div>
                <div className="text-sm font-semibold text-white">Default Resolution</div>
                <div className="text-xs text-zinc-400">Preferred video quality for verified stream providers</div>
              </div>
              <span className="text-xs px-3 py-1 rounded bg-zinc-800 text-zinc-300 font-mono font-semibold">
                1080p HD (Auto)
              </span>
            </div>

            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <div>
                <div className="text-sm font-semibold text-white">Auto-Play Next Episode</div>
                <div className="text-xs text-zinc-400">Transition automatically when series episode finishes</div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                Enabled
              </span>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <div className="text-sm font-semibold text-white">Audio & Subtitle Sync</div>
                <div className="text-xs text-zinc-400">Auto-load primary English subtitles track</div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300 font-semibold">
                English (CC)
              </span>
            </div>
          </div>
        </div>

        {/* Backup & Cross-Device Sync (Zero Account Required) */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-white/10 space-y-4 shadow-xl">
          <div>
            <h3 className="text-lg font-bold text-white">Backup &amp; Sync (No Login Needed)</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Sync My List, History, watched episodes, pinned servers, and per-title servers between Phone, PC, and Mi TV.
            </p>
          </div>

          {syncError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{syncError}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" /> Export JSON
            </button>
            <button
              type="button"
              onClick={handleCopySyncCode}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-amber-400" /> Copy Sync Code
            </button>
            <label className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-white flex items-center gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-sky-400" /> Import JSON
              <input type="file" accept="application/json,.json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <input
              type="text"
              value={syncCode}
              onChange={(e) => setSyncCode(e.target.value)}
              placeholder="Paste sync code or JSON backup here..."
              className="flex-1 bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleImportCode}
              className="px-4 py-2 rounded-xl bg-brand-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              Import &amp; Merge
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
