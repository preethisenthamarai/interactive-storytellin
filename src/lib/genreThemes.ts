export type Genre = 'fantasy' | 'sci-fi' | 'horror' | 'romance' | 'mystery';

export interface GenreTheme {
  name: string;
  description: string;
  icon: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    foreground: string;
    muted: string;
    card: string;
  };
  fontFamily: string;
}

export const genreThemes: Record<Genre, GenreTheme> = {
  fantasy: {
    name: 'Fantasy',
    description: 'Epic kingdoms, ancient magic, and legendary quests',
    icon: '⚔️',
    colors: {
      primary: '45 80% 45%',      // Golden amber
      secondary: '30 60% 25%',     // Dark bronze
      accent: '280 60% 50%',       // Mystic purple
      background: '30 20% 8%',     // Dark parchment
      foreground: '40 30% 90%',    // Warm white
      muted: '30 15% 25%',         // Muted brown
      card: '30 20% 12%',          // Card brown
    },
    fontFamily: 'Cinzel, serif',
  },
  'sci-fi': {
    name: 'Sci-Fi',
    description: 'Starships, alien worlds, and future technology',
    icon: '🚀',
    colors: {
      primary: '200 90% 50%',      // Cyan
      secondary: '220 70% 20%',    // Deep space blue
      accent: '170 100% 40%',      // Neon teal
      background: '220 30% 6%',    // Deep space
      foreground: '200 50% 95%',   // Ice blue
      muted: '220 30% 20%',        // Muted navy
      card: '220 30% 10%',         // Card dark blue
    },
    fontFamily: 'Orbitron, sans-serif',
  },
  horror: {
    name: 'Horror',
    description: 'Creeping dread, unspeakable terrors, and survival',
    icon: '🌑',
    colors: {
      primary: '0 70% 45%',        // Blood red
      secondary: '0 30% 15%',      // Dark crimson
      accent: '280 50% 40%',       // Eerie purple
      background: '0 5% 4%',       // Almost black
      foreground: '0 5% 85%',      // Pale gray
      muted: '0 10% 18%',          // Muted dark
      card: '0 10% 8%',            // Card near-black
    },
    fontFamily: 'Creepster, cursive',
  },
  romance: {
    name: 'Romance',
    description: 'Hearts intertwined, passion, and emotional depth',
    icon: '💝',
    colors: {
      primary: '340 70% 55%',      // Rose pink
      secondary: '350 60% 25%',    // Deep rose
      accent: '30 80% 60%',        // Warm gold
      background: '340 20% 8%',    // Dark mauve
      foreground: '340 30% 95%',   // Soft pink white
      muted: '340 20% 22%',        // Muted mauve
      card: '340 20% 12%',         // Card mauve
    },
    fontFamily: 'Playfair Display, serif',
  },
  mystery: {
    name: 'Mystery',
    description: 'Secrets, clues, and dangerous revelations',
    icon: '🔍',
    colors: {
      primary: '45 60% 50%',       // Amber/gold
      secondary: '200 20% 15%',    // Dark slate
      accent: '30 70% 45%',        // Copper
      background: '200 15% 6%',    // Noir dark
      foreground: '45 20% 90%',    // Warm ivory
      muted: '200 15% 20%',        // Muted slate
      card: '200 15% 10%',         // Card slate
    },
    fontFamily: 'Special Elite, cursive',
  },
};

export function applyGenreTheme(genre: Genre) {
  const theme = genreThemes[genre];
  const root = document.documentElement;
  
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });
  
  root.style.setProperty('--font-story', theme.fontFamily);
}

export function resetToDefaultTheme() {
  const root = document.documentElement;
  const defaultColors = {
    primary: '222.2 47.4% 11.2%',
    secondary: '210 40% 96.1%',
    accent: '210 40% 96.1%',
    background: '0 0% 100%',
    foreground: '222.2 84% 4.9%',
    muted: '210 40% 96.1%',
    card: '0 0% 100%',
  };
  
  Object.entries(defaultColors).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });
  
  root.style.removeProperty('--font-story');
}
