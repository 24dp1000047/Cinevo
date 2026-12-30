'use client';

import { useEffect } from 'react';
import { ACCENT_THEMES, guestStorage } from '../../lib/guestStorage';

export function ThemeProvider() {
  useEffect(() => {
    const id = guestStorage.getAccentTheme();
    const def = ACCENT_THEMES[id] || ACCENT_THEMES.red;
    const root = document.documentElement.style;
    root.setProperty('--brand-red', def.hex);
    root.setProperty('--brand-accent-to', def.hexTo);
    root.setProperty('--brand-red-rgb', def.rgb);
    root.setProperty('--background', def.bg);
  }, []);

  return null;
}
