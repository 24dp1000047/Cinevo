'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Smartphone, Tv, X, ShieldCheck, Sparkles } from 'lucide-react';

const MOBILE_APK_URL =
  'https://github.com/24dp1000047/Cinevo/releases/latest/download/cinevo-mobile.apk';
const TV_APK_URL =
  'https://github.com/24dp1000047/Cinevo/releases/latest/download/cinevo-tv.apk';
const DISMISS_KEY = 'cinevo_install_popup_dismissed';

export function InstallAppPopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Never show inside the installed Android / Android TV APK wrapper
    if (window.location.hostname === 'cinevo.local') return;
    // Only show once per browser session
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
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
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-[#111115] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Glow */}
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-red via-amber-400 to-brand-red" />

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close install popup"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3.5 pr-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-red to-red-500 flex items-center justify-center shadow-lg shadow-red-900/40 flex-shrink-0">
              <Download className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                <Sparkles className="w-3 h-3" />
                <span>Recommended</span>
              </div>
              <h2 className="text-xl font-extrabold text-white leading-tight">
                Install Cinevo App
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Get faster streaming, built-in ad blocker, and auto-updates on Android Phone &amp; Mi TV.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={MOBILE_APK_URL}
              onClick={dismiss}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-bold shadow-lg shadow-red-900/40 transition"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile APK</span>
            </a>

            <a
              href={TV_APK_URL}
              onClick={dismiss}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-white text-sm font-bold transition"
            >
              <Tv className="w-4 h-4 text-amber-400" />
              <span>Android TV APK</span>
            </a>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Ad-Free &amp; Auto-Update</span>
            </span>

            <div className="flex items-center gap-3">
              <Link
                href="/download"
                onClick={dismiss}
                className="text-amber-300 hover:text-amber-200 font-semibold transition"
              >
                All details
              </Link>
              <button
                type="button"
                onClick={dismiss}
                className="text-zinc-400 hover:text-white font-medium transition cursor-pointer"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
