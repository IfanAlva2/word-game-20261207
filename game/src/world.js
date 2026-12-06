// The round itself: score, lives, combo, the 90-second clock, the word being typed and
// what happens when a word detonates or a fuse runs out. The field (letters.js) owns the
// letters; this module owns the rules that judge them.
import { BEAT_MS, FX, LIVES, MAX_WORD, MIN_WORD, ROUND_SECONDS, SCORE, SPAWN } from './config.js';
import { createField } from './letters.js';
import { isWord } from './words.js';

export const EVENT_EXPIRED = 1;
export const EVENT_WORD = 2;
export const EVENT_OVER = 4;
export const EVENT_INVALID = 8;

export function createWorld(random) {
  const field = createField(random);
  /** One beat at 100 BPM, in seconds. */
  const BEAT_S = BEAT_MS / 1000;
  /** Seconds into the current beat; the field is stepped in whole beats, so
   * letters arrive, fuses burn and explosions land on the beat grid. */
  let beatAcc = 0;
  /** Wall-clock phase of the beat grid at the last reset, so the game's beats
   * line up with the renderer's pulsing rings (both tick every 600 ms). */
  let beatOffset = 0;
  const state = {
    score: 0,
    lives: LIVES,
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    typed: '',
    wordsSpelled: 0,
    longestWord: '',
    lastWord: '',
    lastPoints: 0,
    message: '',
    messageT: 0,
    onBeatT: 0,
    shake: 0,
    over: false,
    overReason: '',
    field,
  };

  function flash(message, seconds) {
    state.message = message;
    state.messageT = seconds;
  }

  /**
   * Advance the letter field, but only on beat boundaries: real time is
   * accumulated and the field is stepped in whole 600 ms chunks, so a letter
   * can only arrive, a fuse can only run out, and an explosion can only
   * happen on a beat. The drift then steps on the beat too — like a
   * metronome — which is the point: the whole field moves to the rhythm.
   */
  function advanceField(dt, progress) {
    beatAcc += dt;
    const expired = [];
    while (beatAcc >= BEAT_S) {
      expired.push(...field.update(BEAT_S, progress));
      beatAcc -= BEAT_S;
    }
    return expired;
  }

  const world = {
    state,

    reset() {
      field.reset();
      field.seedOpening();
      state.score = 0;
      state.lives = LIVES;
      state.combo = 0;
      state.bestCombo = 0;
      state.timeLeft = ROUND_SECONDS;
      state.elapsed = 0;
      state.typed = '';
      state.wordsSpelled = 0;
      state.longestWord = '';
      state.lastWord = '';
      state.lastPoints = 0;
      state.message = '';
      state.messageT = 0;
      state.onBeatT = 0;
      state.shake = 0;
      state.over = false;
      state.overReason = '';
      // Align the beat grid to the wall clock: the first chunk boundary lands
      // exactly when the renderer's beat rings pulse.
      beatOffset = (Date.now() % BEAT_MS) / 1000;
      beatAcc = beatOffset;
    },

    /** Letters drift and fuses burn while the title screen is up; no timer, no lives lost. */
    ambient(dt) {
      advanceField(dt, 0);
    },

    /** Type one letter: arms a matching letter on screen. False when none is showing. */
    typeChar(ch) {
      if (state.typed.length >= MAX_WORD) return false;
      const letter = field.armChar(ch);
      if (!letter) return false;
      state.typed += ch;
      return true;
    },

    backspace() {
      if (state.typed.length === 0) return;
      state.typed = state.typed.slice(0, -1);
      field.unarmLast();
    },

    /**
     * Detonate the typed word. A real word blows its letters up for points and grows the
     * combo; anything else falls back to the field untouched.
     */
    submit() {
      if (state.typed.length === 0) return 'empty';
      if (state.typed.length < MIN_WORD) {
        flash('Too short — 3 letters or more', 1.2);
        return 'short';
      }
      if (!isWord(state.typed)) {
        field.unarmAll();
        state.typed = '';
        state.shake = FX.shakeWord;
        flash('Not a word', 1.2);
        return 'invalid';
      }
      const word = state.typed;
      const letters = field.detonateArmed();
      const points = word.length * SCORE.perLetter * (state.combo + 1);
      state.score += points;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.wordsSpelled += 1;
      if (word.length > state.longestWord.length) state.longestWord = word;
      state.lastWord = word;
      state.lastPoints = points;
      state.typed = '';
      // ON BEAT! flair (visual only — the score above never changes for it):
      // a detonation that lands within 120 ms of a beat boundary gets the
      // flair. The beat grid is (elapsed + beatOffset) mod one beat.
      const phase = (state.elapsed + beatOffset) % BEAT_S;
      if (Math.min(phase, BEAT_S - phase) <= 0.12) state.onBeatT = 0.9;
      flash(`+${points} ${word.toUpperCase()}!`, 1.4);
      return 'word';
    },

    /** Advance one fixed step. Returns an event bitmask for the frame. */
    step(dt) {
      if (state.over) return 0;
      state.elapsed += dt;
      state.timeLeft -= dt;
      if (state.messageT > 0) state.messageT -= dt;
      if (state.onBeatT > 0) state.onBeatT -= dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
      const progress = Math.min(1, state.elapsed / ROUND_SECONDS);
      const expired = advanceField(dt, progress);
      let events = 0;
      for (const letter of expired) {
        state.lives -= 1;
        state.score = Math.max(0, state.score - SCORE.fusePenalty);
        state.combo = 0;
        state.shake = FX.shakeFuse;
        flash(`BOOM! -1 life  (-${SCORE.fusePenalty})`, 1.4);
        events |= EVENT_EXPIRED;
      }
      if (state.lives <= 0) {
        state.lives = 0;
        state.over = true;
        state.overReason = 'lives';
        events |= EVENT_OVER;
      } else if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        state.overReason = 'time';
        events |= EVENT_OVER;
      }
      return events;
    },
  };

  // A fresh world starts with its opening letters already on screen.
  world.reset();
  return world;
}
