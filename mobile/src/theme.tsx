import { createContext, useContext } from 'react';
import type { Lap } from '../../src/lib/progress';

/** Race Day (DESIGN.md) and Bumper Plates (FIT-DESIGN.md). Never mix the two on one screen. */
export const race = {
  bg: '#000000',
  /** Cards sit on the page: same black, told apart by their border. */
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
  /** Buttons: squared in X, round in Fit. */
  pill: 6,
};
export type Theme = typeof race;

export const plates: Theme = {
  bg: '#000000',
  panel: '#000000',
  text: '#f4f4f2',
  muted: 'rgba(244,244,242,0.72)',
  line: 'rgba(244,244,242,0.16)',
  track: '#2e2e2e',
  accent: '#f4f4f2',
  accentInk: '#000000',
  soft: 'rgba(244,244,242,0.10)',
  body: 'Archivo-Medium',
  bold: 'Archivo-Bold',
  display: 'Barlow-Bold',
  num: 'Barlow-Bold',
  radius: 12,
  pill: 28,
};

/** Timing colours, X only and only on daily gains: best day ever, up on the log before, or not. */
export const LAP: Record<Lap, string> = { best: '#bd72ff', faster: '#2fd06b', slower: '#ffd23c' };

/** What a visual is about, X only and marks only (DESIGN.md): the road to 500K, days logged, the picked day, your place. */
export const SUBJECT = { distance: '#4aa3ff', distanceDim: '#377abf', days: '#ff9f1c', deadline: '#ff6f61', rank: '#2ed3c6' };

/** Fit data colours (FIT-DESIGN.md). Plate colours for muscles live in fit-kit.tsx. */
export const STEEL = '#9aa3ad';
export const MACRO = { kcal: '#f4f4f2', protein: '#b3a6ff', carbs: '#ffcf6e', fiber: '#7fe0a8' };
export const VIZ = { good: '#4ade80', bad: '#ff7a6b', down: '#5ad1ff', up: '#a78bfa' };
/** Drawn objects only: the fuel plate and the lifter plate. */
export const PLATE_BODY = '#1c1c1c';

/** Irreversible actions only (DESIGN.md exception). */
export const DANGER = '#dc2626';
export const PODIUM = ['#d4af37', '#c0c4cc', '#cd7f32'];

const ThemeContext = createContext<Theme>(race);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
