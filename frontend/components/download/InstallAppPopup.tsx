'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Smartphone, Tv, X, ShieldCheck } from 'lucide-react';

const MOBILE_APK_URL =
  'https://github.com/24dp1000047/Cinevo/releases/latest/download/cinevo-mobile.apk';
const TV_APK_URL =
  'https://github.com/24dp1000047/Cinevo/releases/latest/download/cinevo-tv.apk';
const DISMISS_KEY = 'cinevo_install_banner_last_dismissed_at';
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

export function InstallAppPopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Never show inside the installed Android / Android TV APK wrapper
    if (window.location.hostname === 'cinevo.local') return;

    // Show at most once every 24 hours
    try {
      const last = Number(localStorage.getItem(DISMISS_KEY) || '0');
      if (last > 0 && Date.now() - last < COOLDOWN_MS) {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setIsOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[70] w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#111115]/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden animate-fade-in">
      {/* Top Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-brand-red via-amber-400 to-brand-red" />

      <button
        type="button"
        onClick={dismiss}
        aria-label="Close install banner"
        className="absolute top-3 right-3 p-1 rounded-full bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white transition cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="p-4 space-y-3.5">
        <div className="flex items-start gap-3 pr-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-red to-red-500 flex items-center justify-center shadow-lg shadow-red-900/40 flex-shrink-0">
            <Download className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white leading-tight">
              Install Cinevo App
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
              Faster streaming, built-in ad blocker &amp; auto-updates on Android &amp; Mi TV.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={MOBILE_APK_URL}
            onClick={dismiss}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white text-xs font-bold shadow-md shadow-red-900/40 transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile APK</span>
          </a>

          <a
            href={TV_APK_URL}
            onClick={dismiss}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-white text-xs font-bold transition"
          >
            <Tv className="w-3.5 h-3.5 text-amber-400" />
            <span>TV APK</span>
          </a>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-white/10 text-[11px]">
          <span className="flex items-center gap-1 text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Ad-Free</span>
          </span>
          <div className="flex items-center gap-3">
            <Link
              href="/download"
              onClick={dismiss}
              className="text-amber-300 hover:text-amber-200 font-semibold transition"
            >
              Details
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="text-zinc-400 hover:text-white font-medium transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
