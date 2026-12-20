'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { X, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CHANGELOG_ENTRIES } from '../../lib/changelog';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BADGE_STYLES: Record<'New' | 'Fix' | 'App', string> = {
  New: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Fix: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  App: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
};

export function WhatsNewModal({ isOpen, onClose }: WhatsNewModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[82vh] rounded-3xl bg-[#0e1015] border border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-zinc-900/50">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-white leading-tight">
                What&apos;s New in Cinevo
              </h2>
              <p className="text-xs text-zinc-400">Latest features, fixes &amp; app updates</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close What's New"
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Changelog List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {CHANGELOG_ENTRIES.map((entry, idx) => (
            <div
              key={entry.id}
              className={`rounded-2xl p-4 border transition ${
                idx === 0
                  ? 'bg-gradient-to-br from-amber-500/10 via-zinc-900/60 to-zinc-900/40 border-amber-400/30'
                  : 'bg-zinc-900/40 border-white/5'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-white/10 text-white">
                    {entry.version}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${BADGE_STYLES[entry.badge]}`}
                  >
                    {entry.badge}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-zinc-500">{entry.date}</span>
              </div>

              <h3 className="text-sm sm:text-base font-bold text-white mb-2.5">
                {entry.title}
              </h3>

              <ul className="space-y-2">
                {entry.highlights.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {entry.actionHref && entry.actionLabel && (
                <Link
                  href={entry.actionHref}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 mt-3.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold transition"
                >
                  <span>{entry.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-[#0a0b0e] flex items-center justify-between text-xs text-zinc-500">
          <span>Installed apps update automatically</span>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-300 hover:text-white font-semibold cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
