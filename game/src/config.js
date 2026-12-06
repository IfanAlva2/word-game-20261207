// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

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
  backdrop: '#14101d',
  panel: '#221a33',
  panelEdge: '#3d2f5e',
  text: '#f4efff',
  muted: '#a89ec4',
  accent: '#ffb02e',
  good: '#4ade80',
  bad: '#ff5d5d',
  fuseOk: '#4ade80',
  fuseWarn: '#ffb02e',
  fuseHot: '#ff5d5d',
  tile: '#2c2350',
  tileEdge: '#5b4a8a',
  armed: '#ffd166',
  bar: '#1d1530',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-bomb.best';
