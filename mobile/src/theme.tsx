import { createContext, useContext } from 'react';

/** Midnight Lime (DESIGN.md) and Bumper Plates (FIT-DESIGN.md). Never mix the two on one screen. */
export const lime = {
  bg: '#0b0b0c',
  /** Cards. Same as the page in X; one tone up in fit. */
  panel: '#0b0b0c',
  text: '#ffffff',
  muted: 'rgba(255,255,255,0.7)',
  line: 'rgba(255,255,255,0.16)',
  track: '#2a2a2e',
  accent: '#C8F432',
  accentInk: '#0b0b0c',
  soft: 'rgba(200,244,50,0.12)',
  body: 'Jakarta-Medium',
  bold: 'Jakarta-Bold',
  display: 'Jakarta-Bold',
  num: 'Mono-SemiBold',
  radius: 12,
};
export type Theme = typeof lime;

export const plates: Theme = {
  bg: '#141414',
  panel: '#1c1c1c',
  text: '#f4f4f2',
  muted: 'rgba(244,244,242,0.72)',
  line: 'rgba(244,244,242,0.16)',
  track: '#2e2e2e',
  accent: '#f4f4f2',
  accentInk: '#141414',
  soft: 'rgba(244,244,242,0.10)',
  body: 'Archivo-Medium',
  bold: 'Archivo-Bold',
  display: 'Barlow-Bold',
  num: 'Barlow-Bold',
  radius: 8,
};

/** Irreversible actions only (DESIGN.md exception). */
export const DANGER = '#dc2626';
export const PODIUM = ['#d4af37', '#c0c4cc', '#cd7f32'];

const ThemeContext = createContext<Theme>(lime);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
