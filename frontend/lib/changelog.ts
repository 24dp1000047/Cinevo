export interface ChangelogEntry {
  id: string;
  version: string;
  date: string;
  title: string;
  badge: 'New' | 'Fix' | 'App';
  highlights: string[];
  actionLabel?: string;
  actionHref?: string;
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: '2026-12-21-seamless-updates',
    version: 'v1.5.0',
    date: 'Dec 21, 2026',
    title: 'Floating Pill Navbar, Better Search & Seamless Updates',
    badge: 'New',
    highlights: [
      'New floating frosted-glass pill top navbar and refreshed hero banner across Web, Mobile, and TV.',
      'Built-in TMDB proxy for Airtel/Jio networks plus typo-tolerant search (e.g. "panchat" → Panchayat).',
      'More Like This & Similar Series suggestions directly below the video player.',
      'Fullscreen TV player cursor lock, smoother Android TV performance, and stronger Ad Shield.',
      'Seamless in-place APK updates with pre-install signature & integrity verification.',
    ],
    actionLabel: 'Explore Home',
    actionHref: '/',
  },
  {
    id: '2026-12-20-auto-update',
    version: 'v1.4.0',
    date: 'Dec 20, 2026',
    title: 'Android App, Mi TV App & Auto-Updater',
    badge: 'App',
    highlights: [
      'Official Cinevo Android Phone/Tablet APK (cinevo-mobile.apk) and Mi 43" Android TV APK (cinevo-tv.apk) now available on /download.',
      'Built-in automatic update notifications and one-tap in-app updater powered by GitHub Releases.',
      'Android 12 black-screen fixes: loading spinner, HTTP 404/SSL/renderer-crash recovery, and Change URL option.',
      'TV remote D-pad spatial navigation with glowing amber focus rings and Leanback banner.',
    ],
    actionLabel: 'Download App',
    actionHref: '/download',
  },
  {
    id: '2026-12-03-tv-embeds',
    version: 'v1.3.0',
    date: 'Dec 3, 2026',
    title: 'Player & Embed Reliability Fixes',
    badge: 'Fix',
    highlights: [
      'Fixed 404 errors on TV episode embeds for Cinezo and CineSrc.',
      'Set CineSrc (No Ads) as the default clean player for faster startup.',
    ],
  },
  {
    id: '2026-11-26-search',
    version: 'v1.2.0',
    date: 'Nov 26, 2026',
    title: 'Refined Search & Franchise Ordering',
    badge: 'New',
    highlights: [
      'Minimal amber-ring search box with detached live poster suggestions dropdown.',
      'Smart chronological expansion for movie franchises while preserving relevance for TV shows.',
    ],
  },
  {
    id: '2026-11-25-channels-ui',
    version: 'v1.1.0',
    date: 'Nov 25, 2026',
    title: 'Channels & Apps, Moods, Collections & 30 Servers',
    badge: 'New',
    highlights: [
      'Added 10 dedicated streaming provider pages (Netflix, Prime Video, Disney+, Apple TV+, Hulu, HBO Max, Paramount+, Peacock, Crunchyroll, STARZ).',
      'Added Explore by Mood & Genre, Curated Thematic Collections, and In Theatres Spotlight on Home.',
      'Upgraded video player with 30 source servers, Auto-Failover, Theater Mode (T), and left vertical sidebar rail with hover tooltips.',
    ],
  },
];

export const LATEST_UPDATE_ID = CHANGELOG_ENTRIES[0].id;
