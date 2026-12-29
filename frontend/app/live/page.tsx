'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import Hls from 'hls.js';
import { Radio, Search, ArrowLeft, Tv, Download, Loader2, ExternalLink, AlertCircle, SkipForward } from 'lucide-react';

interface LiveChannel {
  id: string;
  name: string;
  category: string;
  language: string;
  url: string;
  youtubeChannelId?: string;
  type: 'hls' | 'youtube';
}

const CURATED_INDIA_CHANNELS: LiveChannel[] = [
  { id: 'dd-news', name: 'DD News Live', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCKwucPzHZ7zCUIf7If-Wo1g', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCKwucPzHZ7zCUIf7If-Wo1g&autoplay=1', type: 'youtube' },
  { id: 'sansad-tv', name: 'Sansad TV', category: 'Public', language: 'Hindi', youtubeChannelId: 'UCZ1K98rB5M_p4fE7V04bNRA', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCZ1K98rB5M_p4fE7V04bNRA&autoplay=1', type: 'youtube' },
  { id: 'aaj-tak', name: 'Aaj Tak Live', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCt4t-jeY85JegMlZ-E5UWtA', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCt4t-jeY85JegMlZ-E5UWtA&autoplay=1', type: 'youtube' },
  { id: 'abp-news', name: 'ABP News', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCRWFSbif-RFENbBrSiez1DA', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCRWFSbif-RFENbBrSiez1DA&autoplay=1', type: 'youtube' },
  { id: 'ndtv-india', name: 'NDTV India', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UC9CYT9gSNLevX5ey2_6CK0Q', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UC9CYT9gSNLevX5ey2_6CK0Q&autoplay=1', type: 'youtube' },
  { id: 'india-tv', name: 'India TV', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCttspZesZIDEwwpVIgoZtWQ', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCttspZesZIDEwwpVIgoZtWQ&autoplay=1', type: 'youtube' },
  { id: 'zee-news', name: 'Zee News', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCIvaYmXn910QMdemBG3v1pQ', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCIvaYmXn910QMdemBG3v1pQ&autoplay=1', type: 'youtube' },
  { id: 'news18-india', name: 'News18 India', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCPP3etACgdUWvizcES1dJ8Q', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCPP3etACgdUWvizcES1dJ8Q&autoplay=1', type: 'youtube' },
  { id: 'tv9-bharatvarsh', name: 'TV9 Bharatvarsh', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCOutOIcn_oho8pyVN3Ng-Pg', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCOutOIcn_oho8pyVN3Ng-Pg&autoplay=1', type: 'youtube' },
  { id: 'republic-bharat', name: 'Republic Bharat', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UC7wXt18f2iA3EDXeqAVuKng', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UC7wXt18f2iA3EDXeqAVuKng&autoplay=1', type: 'youtube' },
  { id: 'news24', name: 'News24', category: 'Hindi News', language: 'Hindi', youtubeChannelId: 'UCuzS3rPQAYqHcLWqOFuY0pw', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCuzS3rPQAYqHcLWqOFuY0pw&autoplay=1', type: 'youtube' },
  { id: 'cnbc-awaaz', name: 'CNBC Awaaz', category: 'Business', language: 'Hindi', youtubeChannelId: 'UCQIycDaLsBpMKjOCeaKUYVg', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCQIycDaLsBpMKjOCeaKUYVg&autoplay=1', type: 'youtube' },
  { id: 'zee-business', name: 'Zee Business', category: 'Business', language: 'Hindi', youtubeChannelId: 'UCkXopQ3ubd-rnXnStZqCl2w', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCkXopQ3ubd-rnXnStZqCl2w&autoplay=1', type: 'youtube' },
  { id: 'india-today', name: 'India Today', category: 'English News', language: 'English', youtubeChannelId: 'UCYPvAwZP8pZhSMW8qs7cVCw', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCYPvAwZP8pZhSMW8qs7cVCw&autoplay=1', type: 'youtube' },
  { id: 'wion', name: 'WION World News', category: 'English News', language: 'English', youtubeChannelId: 'UC_gUM8rL-Lrg6O3adPW9K1g', url: 'https://www.youtube-nocookie.com/embed/live_stream?channel=UC_gUM8rL-Lrg6O3adPW9K1g&autoplay=1', type: 'youtube' },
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
      // Only include HTTPS HLS streams so browsers/WebView do not block mixed HTTP content
      if (line.includes('.m3u8')) {
        result.push({
          id: `m3u-${result.length}-${currentName.slice(0, 12)}`,
          name: currentName,
          category: currentGroup || 'General',
          language: 'Indian',
          url: line,
          type: 'hls',
        });
      }
      currentName = '';
      if (result.length >= 120) break;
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
      setError('Stream offline, geo-restricted, or blocked by CORS.');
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
      if (hls) {
        hls.destroy();
      }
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
  const [channels, setChannels] = useState<LiveChannel[]>(CURATED_INDIA_CHANNELS);
  const [selected, setSelected] = useState<LiveChannel>(CURATED_INDIA_CHANNELS[0]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [loadingM3U, setLoadingM3U] = useState(false);
  const [loadedM3U, setLoadedM3U] = useState(false);
  const [m3uError, setM3uError] = useState<string | null>(null);

  const loadIptvOrg = async () => {
    setLoadingM3U(true);
    setM3uError(null);
    try {
      const res = await fetch('https://iptv-org.github.io/iptv/languages/hin.m3u');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parseM3U(text).map((ch) => ({ ...ch, language: 'Hindi' }));
      if (parsed.length === 0) throw new Error('No HTTPS Hindi HLS channels found');
      const seen = new Set(CURATED_INDIA_CHANNELS.map((c) => c.url));
      const uniqueExtra = parsed.filter((c) => !seen.has(c.url));
      setChannels([...CURATED_INDIA_CHANNELS, ...uniqueExtra]);
      setLoadedM3U(true);
    } catch {
      setM3uError('Could not load extended Hindi IPTV-Org list on this network. Curated live channels still work.');
    } finally {
      setLoadingM3U(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const c of channels) set.add(c.category);
    return Array.from(set).slice(0, 12);
  }, [channels]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return channels.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.language.toLowerCase().includes(q)) return false;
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
            <span>Indian Live TV</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Free-to-air Indian news, public &amp; regional channels (HTTPS HLS powered by hls.js).
          </p>
        </div>

        {!loadedM3U && (
          <button
            type="button"
            onClick={loadIptvOrg}
            disabled={loadingM3U}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-white transition cursor-pointer disabled:opacity-60"
          >
            {loadingM3U ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-amber-400" />}
            <span>{loadingM3U ? 'Loading Hindi channels...' : 'Load More Hindi Channels (IPTV-Org)'}</span>
          </button>
        )}
      </div>

      {m3uError && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
          {m3uError}
        </div>
      )}

      {/* Active Player */}
      <div className="rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl mb-6">
        <div className="relative aspect-video max-h-[65vh] w-full bg-black">
          {selected.type === 'youtube' ? (
            <iframe
              key={selected.id}
              src={selected.url}
              title={selected.name}
              allowFullScreen
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              className="w-full h-full border-0"
            />
          ) : (
            <HlsLivePlayer
              key={selected.id}
              url={selected.url}
              title={selected.name}
              onNext={selectNextChannel}
            />
          )}
        </div>
        <div className="px-4 py-3 bg-zinc-950 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            <span className="text-sm font-bold text-white truncate">{selected.name}</span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 font-semibold">
              {selected.category} • {selected.type === 'youtube' ? 'YouTube Live' : 'HLS'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {selected.youtubeChannelId && (
              <a
                href={`https://www.youtube.com/channel/${selected.youtubeChannelId}/live`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold"
              >
                <ExternalLink className="w-3 h-3" /> Open on YouTube
              </a>
            )}
            <button
              type="button"
              onClick={selectNextChannel}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-brand-red text-white text-[11px] font-bold cursor-pointer"
            >
              <SkipForward className="w-3 h-3" /> Next
            </button>
          </div>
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
            placeholder="Filter channels..."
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
                  {ch.category} • {ch.type === 'youtube' ? 'Live HD' : 'HLS'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
