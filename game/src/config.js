// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The beat everything runs on: 100 BPM, one hit every 600 ms. Letters arrive,
 * fuses burn and explosions land on this grid — the game is a rhythm word game,
 * not a drifting-letters game with a beat skin. */
export const BEAT_MS = 600;

/** Seconds in one round, and the lives a player starts with. */
export const ROUND_SECONDS = 90;
export const LIVES = 3;

/** The word bar: a word needs at least this many letters to detonate. */
export const MIN_WORD = 3;
export const MAX_WORD = 8;

/** Letters drift inside this box, clear of the HUD above and the word bar below. */
export const PLAY = { left: 48, right: 1232, top: 118, bottom: 592 };

/** A letter's fuse: seconds from spawn to blowing up on its own. It shrinks as the round goes on. */
export const FUSE = { start: 14, end: 9 };

/** Seconds between spawns: letters arrive faster as the round goes on. */
export const SPAWN = { start: 1.2, end: 0.7, maxOnScreen: 16, opening: 8 };

/** Drift speed of a floating letter, pixels per second. */
export const DRIFT = 26;

/** Scoring: each letter of a valid word is worth this, times the combo multiplier. */
export const SCORE = { perLetter: 10, fusePenalty: 25 };

/** How long an explosion's particles live, and how hard the screen shakes on a fuse blow-up. */
export const FX = { burstLife: 0.7, shakeFuse: 10, shakeWord: 4 };

export const PALETTE = {
  backdrop: '#0c0918',
  backdropTop: '#17122b',
  backdropBottom: '#0c0918',
  glow: '#ffb02e',
  panel: '#241b3d',
  panelEdge: '#4a3a75',
  text: '#f6f1ff',
  muted: '#b3a8d6',
  accent: '#ffb02e',
  gold: '#ffd166',
  good: '#3ddc84',
  bad: '#ff5d5d',
  fuseOk: '#3ddc84',
  fuseWarn: '#ffb02e',
  fuseHot: '#ff5d5d',
  tile: '#2e2454',
  tileTop: '#453a7d',
  tileEdge: '#6b5aa8',
  armed: '#ffd166',
  bar: '#1b1430',
  // Beat-game neon: saturated glows so the letters read as light, not paint.
  neonOk: '#2bff88',
  neonWarn: '#ffb02e',
  neonHot: '#ff2e88',
  cyan: '#2ee6ff',
  magenta: '#ff2e88',
  violet: '#b26bff',
  // Aurora washes for the backdrop (alpha is baked in: keep the field dark).
  auroraMagenta: 'rgba(255,46,136,0.09)',
  auroraOrange: 'rgba(255,140,40,0.06)',
  auroraCyan: 'rgba(46,230,255,0.05)',
  auroraViolet: 'rgba(178,107,255,0.07)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-bomb.best';
