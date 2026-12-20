'use client';

import React from 'react';
import Link from 'next/link';
import {
  Download,
  Smartphone,
  Tv,
  ShieldCheck,
  Zap,
  Gamepad2,
  ExternalLink,
  CheckCircle2,
  Globe,
  ArrowLeft,
} from 'lucide-react';

const RELEASES_BASE = 'https://github.com/24dp1000047/Cinevo/releases';
const MOBILE_APK_URL = `${RELEASES_BASE}/latest/download/cinevo-mobile.apk`;
const TV_APK_URL = `${RELEASES_BASE}/latest/download/cinevo-tv.apk`;

export default function DownloadPage() {
  return (
    <div className="min-h-screen pt-24 md:pt-10 pb-20 px-4 md:px-12 max-w-6xl mx-auto">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>

      {/* Hero Header */}
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-red/15 border border-brand-red/30 text-brand-red text-xs font-bold uppercase tracking-wider mb-4">
          <Download className="w-3.5 h-3.5" />
          <span>Official Cinevo Apps</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-3">
          Download Cinevo
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
          Install Cinevo natively on your Android phone, tablet, or Android TV (including{' '}
          <strong className="text-zinc-200">Mi TV 43&quot;</strong>) with full-screen playback,
          30 streaming servers, and TV remote navigation.
        </p>
      </div>

      {/* Download Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        {/* Android Phone & Tablet APK */}
        <div className="rounded-3xl bg-gradient-to-br from-[#14151c] to-[#0d0e12] border border-white/10 p-6 sm:p-8 flex flex-col justify-between shadow-2xl hover:border-brand-red/40 transition">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-14 h-14 rounded-2xl bg-brand-red/15 border border-brand-red/30 flex items-center justify-center text-brand-red">
                <Smartphone className="w-7 h-7" />
              </div>
              <span className="px-3 py-1 rounded-full bg-zinc-800/90 border border-white/10 text-[11px] font-bold text-zinc-300">
                v1.0.0 • APK
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white mb-2">
              Cinevo for Android
            </h2>
            <p className="text-sm text-zinc-400 mb-6">
              Optimized for Android phones and tablets (Android 5.0+). Full-screen video player,
              saved watchlist, and instant search.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 mb-8">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Hardware-accelerated fullscreen streaming</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>All 30 streaming servers with Auto-Failover</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Automatic &ldquo;New Update Available&rdquo; notifications &amp; in-app updates</span>
              </li>
            </ul>
          </div>

          <a
            href={MOBILE_APK_URL}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-brand-red hover:bg-red-700 text-white font-bold text-sm shadow-lg shadow-red-900/40 transition hover:scale-[1.01]"
          >
            <Download className="w-4 h-4" />
            <span>Download cinevo-mobile.apk</span>
          </a>
        </div>

        {/* Android TV / Mi TV 43" APK */}
        <div className="rounded-3xl bg-gradient-to-br from-[#17161d] to-[#0d0e12] border border-amber-400/30 p-6 sm:p-8 flex flex-col justify-between shadow-2xl hover:border-amber-400/60 transition">
          <div>
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
                <Tv className="w-7 h-7" />
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-[11px] font-bold text-amber-300">
                TV Edition • D-Pad Ready
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-white mb-2">
              Cinevo TV (Mi 43&quot; &amp; Android TV)
            </h2>
            <p className="text-sm text-zinc-400 mb-6">
              Built for <strong className="text-zinc-200">Mi TV 43&quot;</strong>, PatchWall,
              Google TV, and Android TV boxes with a landscape banner and remote focus controls.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 mb-8">
              <li className="flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>D-Pad arrow navigation with glowing focus rings</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Android TV Leanback home screen banner</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Landscape 1080p/4K viewport + automatic in-app updates</span>
              </li>
            </ul>
          </div>

          <a
            href={TV_APK_URL}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-extrabold text-sm shadow-lg shadow-amber-500/20 transition hover:scale-[1.01]"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Download cinevo-tv.apk</span>
          </a>
        </div>
      </div>

      {/* How to Install on Mi 43" Android TV */}
      <div className="rounded-3xl bg-zinc-900/60 border border-white/10 p-6 sm:p-8 mb-8">
        <h3 className="text-xl font-bold text-white flex items-center gap-2.5 mb-5">
          <Tv className="w-5 h-5 text-amber-400" />
          <span>How to Install on Mi 43&quot; Android TV</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm text-zinc-300">
          <div className="rounded-2xl bg-black/40 border border-white/5 p-4">
            <div className="text-xs font-black text-amber-400 uppercase tracking-wider mb-1.5">
              Step 1
            </div>
            <p className="font-semibold text-white mb-1">Allow Unknown Apps</p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Open <strong className="text-zinc-200">Settings → Device Preferences → Security &amp; Restrictions → Unknown Sources</strong> and allow your file manager or Downloader app.
            </p>
          </div>
          <div className="rounded-2xl bg-black/40 border border-white/5 p-4">
            <div className="text-xs font-black text-amber-400 uppercase tracking-wider mb-1.5">
              Step 2
            </div>
            <p className="font-semibold text-white mb-1">Send APK to TV</p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Download <strong className="text-zinc-200">cinevo-tv.apk</strong> on your phone and send it via <strong className="text-zinc-200">Send Files to TV</strong>, a USB drive, or enter the link inside the TV&apos;s <strong className="text-zinc-200">Downloader</strong> app.
            </p>
          </div>
          <div className="rounded-2xl bg-black/40 border border-white/5 p-4">
            <div className="text-xs font-black text-amber-400 uppercase tracking-wider mb-1.5">
              Step 3
            </div>
            <p className="font-semibold text-white mb-1">Install &amp; Launch</p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Open the APK file on your Mi TV, click <strong className="text-zinc-200">Install</strong>, then launch <strong className="text-zinc-200">Cinevo TV</strong> from your Apps row and navigate with the remote arrows &amp; OK button.
            </p>
          </div>
        </div>
      </div>

      {/* Web App / Backup Release Link */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-zinc-900/40 border border-white/5 p-5">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-sky-400 flex-shrink-0" />
          <div className="text-xs sm:text-sm text-zinc-400">
            <span className="font-semibold text-white">On iPhone, PC, or Mac?</span>{' '}
            Open Cinevo in Chrome/Safari and choose <strong className="text-zinc-200">Add to Home Screen</strong> or <strong className="text-zinc-200">Install App</strong>.
          </div>
        </div>
        <a
          href={`${RELEASES_BASE}/latest`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-bold text-zinc-200 transition flex-shrink-0"
        >
          <span>All Releases</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
