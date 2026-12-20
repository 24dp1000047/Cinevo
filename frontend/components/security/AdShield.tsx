'use client';

import { useEffect } from 'react';

const ALLOWED_EXTERNAL_HOSTS = ['github.com', 'cinevo-1rf.pages.dev', 'cinevo.local'];

function isAllowedUrl(href: string): boolean {
  try {
    const url = new URL(href, window.location.href);
    if (url.origin === window.location.origin) return true;
    const host = url.hostname.toLowerCase();
    return ALLOWED_EXTERNAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

export function AdShield() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as typeof window & { __cinevoWebShield?: boolean };
    if (w.__cinevoWebShield) return;
    w.__cinevoWebShield = true;

    // 1. Block unsolicited window.open popups/popunders (skip if native WebView already locked window.open)
    let originalOpen: typeof window.open | null = null;
    try {
      const desc = Object.getOwnPropertyDescriptor(window, 'open');
      if (!desc || desc.writable !== false) {
        originalOpen = window.open.bind(window);
        window.open = ((url?: string | URL, target?: string, features?: string) => {
          if (url && isAllowedUrl(String(url))) {
            return originalOpen!(url, target, features);
          }
          return null;
        }) as typeof window.open;
      }
    } catch {
      // Native Android WebView may define window.open as non-writable/non-configurable
    }

    // 2. Block unexpected third-party target="_blank" hijacks in top-level DOM
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
      if (!anchor || !anchor.href) return;
      if (!isAllowedUrl(anchor.href)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener('click', handleClick, true);

    // 3. Cosmetic hiding of injected ad containers
    const styleId = 'cinevo-ad-shield-style';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .adsbygoogle,
        [id^="google_ads_"],
        [class*="popunder"],
        [id*="adsterra"],
        [class*="ad-banner"],
        [id*="monetag"] {
          display: none !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
      `;
      document.head.appendChild(style);
    }

    return () => {
      document.removeEventListener('click', handleClick, true);
      if (originalOpen) {
        try {
          window.open = originalOpen;
        } catch {
          // Ignore if read-only
        }
      }
      w.__cinevoWebShield = false;
    };
  }, []);

  return null;
}
