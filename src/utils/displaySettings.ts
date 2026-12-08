export type ResolutionMode = 'native-1x' | 'studio-2x' | 'sovereign-4k' | 'eco-termux';

export type SovereignThemeVariant =
  | 'constellation-3x3'
  | 'site-coastal'
  | 'tech-twilight'
  | 'dragon9-amber';

export type HardwareProfile = 'dragon9-quadro-p620' | 'dragon9top-igpu' | 'termux-mobile';

export interface DisplayOutputSettings {
  mode: ResolutionMode;
  theme: SovereignThemeVariant;
  uiScale: number; // 0.9 | 1 | 1.08 | 1.15
  crispTypography: boolean;
  reducedMotion: boolean;
  targetRefreshHz: 60 | 90 | 120;
  hardwareProfile: HardwareProfile;
}

export interface ResolutionProfileMeta {
  id: ResolutionMode;
  label: string;
  shortLabel: string;
  targetPixels: string;
  dprMultiplier: number;
  webglPixelRatioCap: number;
  encoderTarget: string;
  summary: string;
}

export const RESOLUTION_PROFILES: ResolutionProfileMeta[] = [
  {
    id: 'native-1x',
    label: 'Native 1× Display',
    shortLabel: '1× Native',
    targetPixels: '1920 × 1080',
    dprMultiplier: 1,
    webglPixelRatioCap: 1.5,
    encoderTarget: 'h264_nvenc · 1080p60 CBR 12M',
    summary: 'Balanced 1:1 desktop output tuned for antiX Linux displays and multi-window cockpit layouts.',
  },
  {
    id: 'studio-2x',
    label: 'Studio 2× HiDPI',
    shortLabel: '2× HiDPI',
    targetPixels: '2560 × 1440',
    dprMultiplier: 2,
    webglPixelRatioCap: 2,
    encoderTarget: 'h264_nvenc · 1440p60 HQ',
    summary: 'Crisp Retina/HiDPI pixel density with 2× WebGL supersampling and sharp monospace ledger alignment.',
  },
  {
    id: 'sovereign-4k',
    label: 'Sovereign 4K UHD',
    shortLabel: '4K UHD',
    targetPixels: '3840 × 2160',
    dprMultiplier: 2.5,
    webglPixelRatioCap: 3,
    encoderTarget: 'h264_nvenc · 2160p60 P6 Lossless-Near',
    summary: 'Full 4K mastering mode for NVIDIA Quadro P620 dual-output monitors and 3D sanctuary captures.',
  },
  {
    id: 'eco-termux',
    label: 'Low-Thermal Termux',
    shortLabel: 'Eco Termux',
    targetPixels: '1280 × 720',
    dprMultiplier: 1,
    webglPixelRatioCap: 1,
    encoderTarget: 'libx264 ultrafast · 720p30',
    summary: 'Battery & thermal-safe mode reducing canvas draw density and motion for mobile Termux nodes.',
  },
];

export interface SovereignThemeMeta {
  id: SovereignThemeVariant;
  name: string;
  domain: string;
  accentHex: string;
  secondaryHex: string;
  bgHex: string;
  surfaceHex: string;
  accentTextClass: string;
  accentBgClass: string;
  accentBorderClass: string;
  description: string;
}

export const SOVEREIGN_THEME_PRESETS: SovereignThemeMeta[] = [
  {
    id: 'constellation-3x3',
    name: '3×3 Constellation Matrix',
    domain: 'fluidmotiontv-oss',
    accentHex: '#22d3ee',
    secondaryHex: '#10b981',
    bgHex: '#070b12',
    surfaceHex: '#0b111c',
    accentTextClass: 'text-cyan-400',
    accentBgClass: 'bg-cyan-500',
    accentBorderClass: 'border-cyan-500/40',
    description: 'Deep Tasman nocturnal slate paired with bioluminescent cyan and verified emerald telemetry.',
  },
  {
    id: 'site-coastal',
    name: 'Tauranganui Beachfront',
    domain: 'fluidmotiontv.site',
    accentHex: '#38bdf8',
    secondaryHex: '#34d399',
    bgHex: '#061018',
    surfaceHex: '#0a1824',
    accentTextClass: 'text-sky-400',
    accentBgClass: 'bg-sky-500',
    accentBorderClass: 'border-sky-500/40',
    description: 'West Coast Tasman surf horizon palette built for FlowTouch 3D craftsmanship and storefront browsing.',
  },
  {
    id: 'tech-twilight',
    name: 'Twilight Spatial Lab',
    domain: 'fluidmotiontv.tech',
    accentHex: '#2dd4bf',
    secondaryHex: '#818cf8',
    bgHex: '#070b14',
    surfaceHex: '#0c1322',
    accentTextClass: 'text-teal-400',
    accentBgClass: 'bg-teal-500',
    accentBorderClass: 'border-teal-500/40',
    description: 'Precision wireframe studio contrast calibrated for long SysVinit mesh & code-auditing sessions.',
  },
  {
    id: 'dragon9-amber',
    name: 'Dragon 9 Harmonic Gold',
    domain: 'dragon9.online',
    accentHex: '#fbbf24',
    secondaryHex: '#22d3ee',
    bgHex: '#090a10',
    surfaceHex: '#11141f',
    accentTextClass: 'text-amber-400',
    accentBgClass: 'bg-amber-400',
    accentBorderClass: 'border-amber-400/40',
    description: 'Bruce Cathie 3×9 celestial observatory contrast with high-legibility amber clock dial highlights.',
  },
];

const STORAGE_KEY = 'fmtv_viva_resolution_v1';

export const DEFAULT_DISPLAY_SETTINGS: DisplayOutputSettings = {
  mode: 'studio-2x',
  theme: 'constellation-3x3',
  uiScale: 1,
  crispTypography: true,
  reducedMotion: false,
  targetRefreshHz: 60,
  hardwareProfile: 'dragon9-quadro-p620',
};

export function loadDisplaySettings(): DisplayOutputSettings {
  if (typeof window === 'undefined') return DEFAULT_DISPLAY_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DISPLAY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DisplayOutputSettings>;
    return {
      ...DEFAULT_DISPLAY_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_DISPLAY_SETTINGS;
  }
}

export function saveDisplaySettings(settings: DisplayOutputSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues in restricted iframes
  }
}

export function getResolutionMeta(mode: ResolutionMode): ResolutionProfileMeta {
  return RESOLUTION_PROFILES.find((r) => r.id === mode) ?? RESOLUTION_PROFILES[0];
}

export function getThemeMeta(theme: SovereignThemeVariant): SovereignThemeMeta {
  return SOVEREIGN_THEME_PRESETS.find((t) => t.id === theme) ?? SOVEREIGN_THEME_PRESETS[0];
}

export function cycleResolutionMode(current: ResolutionMode): ResolutionMode {
  const order: ResolutionMode[] = ['native-1x', 'studio-2x', 'sovereign-4k', 'eco-termux'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function applyDisplaySettingsToDom(settings: DisplayOutputSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const themeMeta = getThemeMeta(settings.theme);

  root.dataset.resMode = settings.mode;
  root.dataset.sovereignTheme = settings.theme;
  root.dataset.resCrisp = settings.crispTypography ? 'true' : 'false';
  root.dataset.reducedMotion = settings.reducedMotion ? 'true' : 'false';

  root.style.setProperty('--d9-bg', themeMeta.bgHex);
  root.style.setProperty('--d9-surface', themeMeta.surfaceHex);
  root.style.setProperty('--d9-accent', themeMeta.accentHex);
  root.style.setProperty('--d9-secondary', themeMeta.secondaryHex);

  const clampedScale = Math.min(1.15, Math.max(0.88, settings.uiScale));
  root.style.fontSize = `${Math.round(clampedScale * 16)}px`;
}
