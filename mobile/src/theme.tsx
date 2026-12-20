import { createContext, useContext } from 'react';
import type { Lap } from '../../src/lib/progress';

/** Race Day (DESIGN.md) and Bumper Plates (FIT-DESIGN.md). Never mix the two on one screen. */
export const race = {
  bg: '#000000',
  /** Cards. Same as the page in X; one tone up in fit. */
  panel: '#000000',
  text: '#ffffff',
  muted: 'rgba(255,255,255,0.7)',
  line: 'rgba(255,255,255,0.18)',
  track: '#2b2b2b',
  accent: '#ffffff',
  accentInk: '#000000',
  soft: 'rgba(255,255,255,0.10)',
  body: 'Saira-Medium',
  bold: 'Saira-Bold',
  display: 'SairaCondensed-ExtraBold',
  num: 'SairaCondensed-ExtraBold',
  radius: 6,
};
export type Theme = typeof race;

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

/** Timing colours, X only and only on daily gains: best day ever, up on the log before, or not. */
export const LAP: Record<Lap, string> = { best: '#bd72ff', faster: '#2fd06b', slower: '#ffd23c' };

/** Irreversible actions only (DESIGN.md exception). */
export const DANGER = '#dc2626';
export const PODIUM = ['#d4af37', '#c0c4cc', '#cd7f32'];

const ThemeContext = createContext<Theme>(race);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
