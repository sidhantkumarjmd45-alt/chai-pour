export type WorldThemeId =
  | 'sunny_morning'
  | 'rainy_window'
  | 'evening_bistro'
  | 'sunset_beach'
  | 'starry_rooftop';

export interface WorldThemeDef {
  id: WorldThemeId;
  backdropWide: string;
  backdropMobile?: string;
  /** Painted gradient fallback if an image is still loading or offline */
  wallTop: string;
  wallMid: string;
  wallBot: string;
  woodTop: string;
  woodMid: string;
  woodBot: string;
  /** Subtle ambient glow centered behind the cups so drinks stay crisp */
  stageGlowRgba: string;
  /** Overall atmospheric color wash tint (very low alpha) */
  atmosphereWashRgba: string;
  /** Color of drifting dust motes / fireflies */
  moteRgb: string;
  /** Gentle accent color for location transition banner */
  accentHex: string;
  /** Extra steam visibility multiplier on cooler / darker backdrops */
  steamOpacityBoost: number;
}

export const WORLD_THEMES: WorldThemeDef[] = [
  {
    id: 'sunny_morning',
    backdropWide: '/src/assets/images/cafe_backdrop_wide_1797924303427.jpg',
    backdropMobile: '/src/assets/images/cafe_backdrop_mobile_1797924301722.jpg',
    wallTop: '#4A3D2F',
    wallMid: '#6E7F72',
    wallBot: '#435249',
    woodTop: '#A87040',
    woodMid: '#7F4E26',
    woodBot: '#3D2210',
    stageGlowRgba: 'rgba(255, 226, 168, 0.16)',
    atmosphereWashRgba: 'rgba(255, 220, 148, 0.05)',
    moteRgb: '255, 240, 198',
    accentHex: '#FFD670',
    steamOpacityBoost: 1.0,
  },
  {
    id: 'rainy_window',
    backdropWide: '/src/assets/images/cafe_rainy_window_1797928232910.jpg',
    wallTop: '#243547',
    wallMid: '#3C566E',
    wallBot: '#293B4D',
    woodTop: '#7B4F32',
    woodMid: '#593620',
    woodBot: '#2B180D',
    stageGlowRgba: 'rgba(255, 204, 130, 0.18)',
    atmosphereWashRgba: 'rgba(116, 162, 204, 0.08)',
    moteRgb: '214, 232, 250',
    accentHex: '#93C5FD',
    steamOpacityBoost: 1.38,
  },
  {
    id: 'evening_bistro',
    backdropWide: '/src/assets/images/cafe_twilight_bistro_1797928233639.jpg',
    wallTop: '#231D3B',
    wallMid: '#4A375B',
    wallBot: '#2D2132',
    woodTop: '#8C542F',
    woodMid: '#60361B',
    woodBot: '#2B1609',
    stageGlowRgba: 'rgba(255, 196, 108, 0.2)',
    atmosphereWashRgba: 'rgba(128, 86, 168, 0.07)',
    moteRgb: '255, 224, 152',
    accentHex: '#FBBF24',
    steamOpacityBoost: 1.35,
  },
  {
    id: 'sunset_beach',
    backdropWide: '/src/assets/images/cafe_sunset_beach_1797928234391.jpg',
    wallTop: '#8C4D64',
    wallMid: '#E88B6E',
    wallBot: '#B86A5C',
    woodTop: '#B87A45',
    woodMid: '#8C5528',
    woodBot: '#46260E',
    stageGlowRgba: 'rgba(255, 212, 166, 0.18)',
    atmosphereWashRgba: 'rgba(255, 148, 114, 0.06)',
    moteRgb: '255, 228, 196',
    accentHex: '#FDBA74',
    steamOpacityBoost: 1.12,
  },
  {
    id: 'starry_rooftop',
    backdropWide: '/src/assets/images/cafe_starry_rooftop_1797928234320.jpg',
    wallTop: '#0B1633',
    wallMid: '#182C56',
    wallBot: '#1A243C',
    woodTop: '#7D4E2E',
    woodMid: '#54321B',
    woodBot: '#251409',
    stageGlowRgba: 'rgba(255, 214, 138, 0.19)',
    atmosphereWashRgba: 'rgba(30, 58, 138, 0.09)',
    moteRgb: '255, 236, 150',
    accentHex: '#C4B5FD',
    steamOpacityBoost: 1.48,
  },
];

/**
 * Maps any level number (1..∞) to one of the 5 cafe locations,
 * switching every 5 levels and cycling gracefully beyond Level 25.
 */
export function getWorldThemeIndex(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor((safeLevel - 1) / 5) % WORLD_THEMES.length;
}

export function getWorldTheme(level: number): WorldThemeDef {
  return WORLD_THEMES[getWorldThemeIndex(level)];
}
