import type { FontPairing, ThemeConfig } from '../types';

export const DEFAULT_THEME: ThemeConfig = {
  primary: '#1F2421',
  primaryHover: '#323A35',
  secondary: '#C4A484',
  accent: '#B4533C',
  bg: '#FAF9F6',
  surface: '#FFFFFF',
  surfaceAlt: '#F4F2ED',
  text: '#1C1917',
  textMuted: '#5F5A54',
  border: '#E5E0D8',
  headerBg: '#FAF9F6',
  headerText: '#1C1917',
  announcementBg: '#1F2421',
  announcementText: '#FAF9F6',
  footerBg: '#1B1917',
  footerText: '#E8E4DC',
  buttonText: '#FFFFFF',
  whatsappColor: '#1F8A55',
  fontPairing: 'editorial',
  darkModeDefault: false,
};

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  theme: ThemeConfig;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'lino-carbon',
    name: 'Lino & Carbón',
    subtitle: 'Editorial cálido (predeterminado)',
    theme: { ...DEFAULT_THEME },
  },
  {
    id: 'azul-nordico',
    name: 'Azul Nórdico',
    subtitle: 'Fresco, sereno y confiable',
    theme: {
      primary: '#1B365D',
      primaryHover: '#26497B',
      secondary: '#94A9C4',
      accent: '#C96A3B',
      bg: '#F7F9FC',
      surface: '#FFFFFF',
      surfaceAlt: '#EDF2F7',
      text: '#142133',
      textMuted: '#526277',
      border: '#D7E0EC',
      headerBg: '#F7F9FC',
      headerText: '#142133',
      announcementBg: '#1B365D',
      announcementText: '#F7F9FC',
      footerBg: '#10213A',
      footerText: '#E4ECF5',
      buttonText: '#FFFFFF',
      whatsappColor: '#1F8A55',
      fontPairing: 'modern',
      darkModeDefault: false,
    },
  },
  {
    id: 'verde-salvia',
    name: 'Verde Salvia',
    subtitle: 'Orgánico, natural y bienestar',
    theme: {
      primary: '#2F4F42',
      primaryHover: '#3E6555',
      secondary: '#B8C4B4',
      accent: '#B56B45',
      bg: '#F6F7F4',
      surface: '#FFFFFF',
      surfaceAlt: '#EBEEE8',
      text: '#1C2621',
      textMuted: '#56645C',
      border: '#D9DFD6',
      headerBg: '#F6F7F4',
      headerText: '#1C2621',
      announcementBg: '#2F4F42',
      announcementText: '#F6F7F4',
      footerBg: '#1A2D25',
      footerText: '#E3EAE5',
      buttonText: '#FFFFFF',
      whatsappColor: '#1F8A55',
      fontPairing: 'editorial',
      darkModeDefault: false,
    },
  },
  {
    id: 'terracota',
    name: 'Terracota Arena',
    subtitle: 'Cálido, artesanal y acogedor',
    theme: {
      primary: '#7D3C27',
      primaryHover: '#964A31',
      secondary: '#D6B69C',
      accent: '#2B5B4E',
      bg: '#FCF8F4',
      surface: '#FFFFFF',
      surfaceAlt: '#F4EBE3',
      text: '#2B1F1A',
      textMuted: '#6D584E',
      border: '#E8DACF',
      headerBg: '#FCF8F4',
      headerText: '#2B1F1A',
      announcementBg: '#7D3C27',
      announcementText: '#FCF8F4',
      footerBg: '#2A1D18',
      footerText: '#F0E5DC',
      buttonText: '#FFFFFF',
      whatsappColor: '#1F8A55',
      fontPairing: 'classic',
      darkModeDefault: false,
    },
  },
  {
    id: 'obsidiana',
    name: 'Obsidiana Nocturna',
    subtitle: 'Modo oscuro elegante',
    theme: {
      primary: '#D4B08C',
      primaryHover: '#E2C3A3',
      secondary: '#7C6C5A',
      accent: '#E07A5F',
      bg: '#111110',
      surface: '#1A1A18',
      surfaceAlt: '#242320',
      text: '#F5F2EC',
      textMuted: '#ABA59B',
      border: '#2E2D29',
      headerBg: '#111110',
      headerText: '#F5F2EC',
      announcementBg: '#D4B08C',
      announcementText: '#141311',
      footerBg: '#0B0B0A',
      footerText: '#D6D1C7',
      buttonText: '#141311',
      whatsappColor: '#25A366',
      fontPairing: 'editorial',
      darkModeDefault: true,
    },
  },
  {
    id: 'grafito-minimal',
    name: 'Grafito Minimal',
    subtitle: 'Limpio, adaptable a cualquier rubro',
    theme: {
      primary: '#111827',
      primaryHover: '#1F2937',
      secondary: '#9CA3AF',
      accent: '#DC2626',
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceAlt: '#F3F4F6',
      text: '#111827',
      textMuted: '#6B7280',
      border: '#E5E7EB',
      headerBg: '#FFFFFF',
      headerText: '#111827',
      announcementBg: '#111827',
      announcementText: '#FFFFFF',
      footerBg: '#111827',
      footerText: '#E5E7EB',
      buttonText: '#FFFFFF',
      whatsappColor: '#1F8A55',
      fontPairing: 'modern',
      darkModeDefault: false,
    },
  },
];

export const FONT_PAIRINGS: Record<
  FontPairing,
  { label: string; display: string; body: string; description: string }
> = {
  editorial: {
    label: 'Editorial Serif',
    display: "'Fraunces', Georgia, serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
    description: 'Cálida, elegante y moderna',
  },
  modern: {
    label: 'Geométrica Moderna',
    display: "'DM Sans', system-ui, sans-serif",
    body: "'Inter', system-ui, sans-serif",
    description: 'Minimalista, nítida y versátil',
  },
  classic: {
    label: 'Clásica Boutique',
    display: "'Playfair Display', Georgia, serif",
    body: "'Plus Jakarta Sans', system-ui, sans-serif",
    description: 'Sofisticada y atemporal',
  },
};

export function mergeTheme(partial?: Partial<ThemeConfig> | null): ThemeConfig {
  return {
    ...DEFAULT_THEME,
    ...(partial ?? {}),
  };
}

export function getEffectiveTheme(theme: ThemeConfig, darkOverride: boolean | null): ThemeConfig {
  const isDark = darkOverride ?? theme.darkModeDefault;
  if (!isDark) return theme;
  // If user already chose a dark preset, keep their colors.
  if (isColorDark(theme.bg)) return theme;
  return {
    ...theme,
    bg: '#121211',
    surface: '#1C1B19',
    surfaceAlt: '#262522',
    text: '#F5F2EC',
    textMuted: '#ADA79C',
    border: '#33312C',
    headerBg: '#121211',
    headerText: '#F5F2EC',
    primary: isColorDark(theme.primary) ? '#D8B894' : theme.primary,
    primaryHover: isColorDark(theme.primary) ? '#E6CBA9' : theme.primaryHover,
    buttonText: isColorDark(theme.primary) ? '#151412' : theme.buttonText,
    announcementBg: isColorDark(theme.announcementBg) ? '#262522' : theme.announcementBg,
    announcementText: '#F5F2EC',
    footerBg: '#0B0B0A',
    footerText: '#DDD7CC',
  };
}

export function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function applyThemeToDocument(theme: ThemeConfig): void {
  const root = document.documentElement;
  const fonts = FONT_PAIRINGS[theme.fontPairing] ?? FONT_PAIRINGS.editorial;
  root.style.setProperty('--color-primary', theme.primary);
  root.style.setProperty('--color-primary-hover', theme.primaryHover);
  root.style.setProperty('--color-secondary', theme.secondary);
  root.style.setProperty('--color-accent', theme.accent);
  root.style.setProperty('--color-bg', theme.bg);
  root.style.setProperty('--color-surface', theme.surface);
  root.style.setProperty('--color-surface-alt', theme.surfaceAlt);
  root.style.setProperty('--color-text', theme.text);
  root.style.setProperty('--color-text-muted', theme.textMuted);
  root.style.setProperty('--color-border', theme.border);
  root.style.setProperty('--color-header-bg', theme.headerBg);
  root.style.setProperty('--color-header-text', theme.headerText);
  root.style.setProperty('--color-announcement-bg', theme.announcementBg);
  root.style.setProperty('--color-announcement-text', theme.announcementText);
  root.style.setProperty('--color-footer-bg', theme.footerBg);
  root.style.setProperty('--color-footer-text', theme.footerText);
  root.style.setProperty('--color-button-text', theme.buttonText);
  root.style.setProperty('--color-whatsapp', theme.whatsappColor);
  root.style.setProperty('--font-display', fonts.display);
  root.style.setProperty('--font-body', fonts.body);
  root.dataset.themeMode = isColorDark(theme.bg) ? 'dark' : 'light';
}
