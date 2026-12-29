'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import Hls from 'hls.js';
import { Radio, Search, ArrowLeft, Tv, Loader2, AlertCircle, SkipForward, RefreshCw } from 'lucide-react';

interface LiveChannel {
  id: string;
  name: string;
  category: string;
  url: string;
}

// Instant-load verified HTTPS HLS Hindi channels (from IPTV-Org hin.m3u)
const STARTER_HINDI_CHANNELS: LiveChannel[] = [
  { id: 'aaj-tak-hd', name: 'Aaj Tak HD (1080p)', category: 'News', url: 'https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8' },
  { id: 'abp-news', name: 'ABP News (1080p)', category: 'News', url: 'https://abpmitv.akamaized.net/hls/live/2042842/abpnews/master.m3u8' },
  { id: 'abp-ganga', name: 'ABP Ganga (1080p)', category: 'News', url: 'https://d2l4ar6y3mrs4k.cloudfront.net/live-streaming/ganga-livetv/master.m3u8' },
  { id: 'aaj-tak-sd', name: 'Aaj Tak (720p)', category: 'News', url: 'https://d1rc86nwwc9fag.cloudfront.net/vglive-sk-791258/master.m3u8' },
  { id: 'apn-news', name: 'APN News (576p)', category: 'News', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/apnnews/playlist.m3u8' },
  { id: '9xm', name: '9XM (1080p)', category: 'Music', url: 'https://wiselp.wiseplayout.com/9XM/master.m3u8' },
  { id: '9x-jalwa', name: '9X Jalwa (1080p)', category: 'Music', url: 'https://wiselp.wiseplayout.com/9X_Jalwa/master.m3u8' },
  { id: 'aastha-hd', name: 'Aastha HD (720p)', category: 'Religious', url: 'https://aasthaott.akamaized.net/110923/smil:aasthatv.smil/index.m3u8' },
];

function parseM3U(text: string): LiveChannel[] {
  const lines = text.split(/\r?\n/);
  const result: LiveChannel[] = [];
  let currentName = '';
  let currentGroup = 'General';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const groupMatch = line.match(/group-title="([^"]+)"/i);
      currentGroup = groupMatch ? groupMatch[1].split(';')[0].trim() : 'General';
      const commaIdx = line.lastIndexOf(',');
      currentName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Channel';
    } else if (line.startsWith('https://') && currentName) {
      if (line.includes('.m3u8')) {
        // Infer News category if missing from group-title
        const lowerName = currentName.toLowerCase();
        const cat =
          currentGroup && currentGroup !== 'Undefined'
            ? currentGroup
            : lowerName.includes('news') || lowerName.includes('aaj') || lowerName.includes('abp') || lowerName.includes('ndtv') || lowerName.includes('tv9') || lowerName.includes('zee') || lowerName.includes('republic')
            ? 'News'
            : lowerName.includes('music') || lowerName.includes('9x')
            ? 'Music'
            : lowerName.includes('movie')
            ? 'Movies'
            : 'General';

        result.push({
          id: `hin-${result.length}-${currentName.slice(0, 12)}`,
          name: currentName,
          category: cat,
          url: line,
        });
      }
      currentName = '';
      if (result.length >= 250) break;
    } else if (line.startsWith('http://')) {
      // Skip insecure HTTP streams (blocked on HTTPS sites)
      currentName = '';
    }
  }
  return result;
}

function HlsLivePlayer({
  url,
  title,
  onNext,
}: {
  url: string;
  title: string;
  onNext: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setError(null);
    setLoading(true);
    let hls: Hls | null = null;

    const handlePlaying = () => setLoading(false);
    const handleNativeError = () => {
      setLoading(false);
      setError('This stream is offline, geo-restricted, or blocked by CORS.');
    };

    video.addEventListener('playing', handlePlaying);
    video.addEventListener('canplay', handlePlaying);

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        maxBufferLength: 15,
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls?.recoverMediaError();
          return;
        }
        setLoading(false);
        setError('This HLS stream is offline, geo-restricted, or blocked by CORS.');
        hls?.destroy();
        hls = null;
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.addEventListener('error', handleNativeError);
      video.play().catch(() => {});
    } else {
      setLoading(false);
      setError('HLS playback is not supported in this browser.');
    }

    return () => {
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('canplay', handlePlaying);
      video.removeEventListener('error', handleNativeError);
      if (hls) hls.destroy();
    };
  }, [url]);

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={videoRef}
        controls
        playsInline
        aria-label={title}
        className="w-full h-full bg-black"
      />
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 pointer-events-none">
          <Loader2 className="w-9 h-9 text-brand-red animate-spin" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-6 gap-3">
          <AlertCircle className="w-10 h-10 text-amber-400" />
          <p className="text-sm font-bold text-white">{title} is unavailable</p>
          <p className="text-xs text-zinc-400 max-w-sm">{error}</p>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" /> Try Next Channel
          </button>
        </div>
      )}
    </div>
  );
}

export default function LiveTVPage() {
  const [channels, setChannels] = useState<LiveChannel[]>(STARTER_HINDI_CHANNELS);
  const [selected, setSelected] = useState<LiveChannel>(STARTER_HINDI_CHANNELS[0]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [loadingM3U, setLoadingM3U] = useState(false);

  const loadHindiPlaylist = async () => {
    setLoadingM3U(true);
    try {
      const res = await fetch('https://iptv-org.github.io/iptv/languages/hin.m3u');
      if (!res.ok) return;
      const text = await res.text();
      const parsed = parseM3U(text);
      if (parsed.length === 0) return;

      const seen = new Set(STARTER_HINDI_CHANNELS.map((c) => c.url));
      const extras = parsed.filter((c) => !seen.has(c.url));
      setChannels([...STARTER_HINDI_CHANNELS, ...extras]);
    } catch {
      // Keep starter channels working silently
    } finally {
      setLoadingM3U(false);
    }
  };

  // Auto-load full Hindi HTTPS HLS list on open
  useEffect(() => {
    loadHindiPlaylist();
  }, []);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of channels) {
      counts.set(c.category, (counts.get(c.category) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => {
        if (a[0] === 'News') return -1;
        if (b[0] === 'News') return 1;
        return b[1] - a[1];
      })
      .map(([k]) => k)
      .slice(0, 10);
    return ['All', ...sorted];
  }, [channels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return channels.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [channels, category, query]);

  const selectNextChannel = () => {
    const list = filtered.length > 0 ? filtered : channels;
    const idx = list.findIndex((c) => c.id === selected.id);
    const next = list[(idx + 1) % list.length];
    if (next) setSelected(next);
  };

  return (
    <div className="pt-24 pb-20 px-4 md:px-12 max-w-7xl mx-auto min-h-screen">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white mb-3 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Radio className="w-7 h-7 text-brand-red" />
            <span>Hindi Live TV</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {channels.length} live HTTPS Hindi channels (News, Music, Movies, Devotional) powered by hls.js.
          </p>
        </div>

        <button
          type="button"
          onClick={loadHindiPlaylist}
          disabled={loadingM3U}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-white transition cursor-pointer disabled:opacity-60"
        >
          {loadingM3U ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4 text-amber-400" />}
          <span>{loadingM3U ? 'Syncing channels...' : 'Refresh Channels'}</span>
        </button>
      </div>

      {/* Active HLS Player */}
      <div className="rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl mb-6">
        <div className="relative aspect-video max-h-[65vh] w-full bg-black">
          <HlsLivePlayer
            key={selected.id}
            url={selected.url}
            title={selected.name}
            onNext={selectNextChannel}
          />
        </div>
        <div className="px-4 py-3 bg-zinc-950 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            <span className="text-sm font-bold text-white truncate">{selected.name}</span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 font-semibold">
              {selected.category} • HLS
            </span>
          </div>
          <button
            type="button"
            onClick={selectNextChannel}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-brand-red text-white text-[11px] font-bold cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" /> Next Channel
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Hindi channels..."
            className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-brand-red text-white'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Channel Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {filtered.map((ch) => {
          const active = ch.id === selected.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelected(ch)}
              className={`text-left p-3.5 rounded-xl border transition cursor-pointer flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                active
                  ? 'bg-brand-red/20 border-brand-red text-white'
                  : 'bg-zinc-900/70 border-white/5 hover:border-white/20 text-zinc-200'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0">
                <Tv className={`w-4 h-4 ${active ? 'text-brand-red' : 'text-zinc-400'}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{ch.name}</p>
                <p className="text-[10px] text-zinc-400 truncate">
                  {ch.category} • HLS
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
