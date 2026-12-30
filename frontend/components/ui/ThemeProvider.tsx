'use client';

import { useEffect } from 'react';
import { ACCENT_THEMES, guestStorage } from '../../lib/guestStorage';

export function ThemeProvider() {
  useEffect(() => {
    const id = guestStorage.getAccentTheme();
    const def = ACCENT_THEMES[id] || ACCENT_THEMES.red;
    document.documentElement.style.setProperty('--brand-red', def.hex);
    document.documentElement.style.setProperty('--brand-red-rgb', def.rgb);
  }, []);

  return null;
}
