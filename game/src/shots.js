// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by an autopilot that types real dictionary words,
// so the frame is what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { findWord } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 60;

/** Type a whole word into the world, letter by letter, then detonate it. */
function typeWord(world, word) {
  for (const ch of word) world.typeChar(ch);
  return world.submit();
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.ambient(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // Play properly for a while first, so the end screen shows a real game — a score,
    // words spelled, a longest word — then stop typing: fuses burn out one by one
    // until the lives are gone.
    let sinceWord = 0;
    for (let index = 0; index < 20 / STEP; index += 1) {
      sinceWord += STEP;
      if (sinceWord >= 1.0) {
        sinceWord = 0;
        const word = findWord(world.state.field.availableChars());
        if (word) typeWord(world, word);
      }
      if (world.step(STEP) & 4) break;
    }
    if (!world.state.over) {
      for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
        if (world.step(STEP) & 4) break;
      }
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play: the autopilot types the longest word the letters on screen can spell,
  // about once every 1.4 seconds, until the score is worth showing. Then — instead
  // of catching the last explosion on an emptying field — it lets the field refill
  // and types one more word WITHOUT detonating it, so the frame catches the game
  // mid-action: a full field, a word half-typed with its tiles armed and glowing,
  // fuses burning at every stage. A post-blast frame looks quiet; this one is tense.
  //
  // Why fast scoring, no density gate (traced, twice): two detonations eat ~9
  // letters out of a field that only spawns ~0.75 a second, so the field after
  // scoring is ~2 and a refill can only regrow ~6 in 8 s. Gating detonations on
  // density was tried and made it WORSE — the long waits age the field, the
  // opening letters' fuses (10-17.7 s) expire, each expiry eats a letter AND a
  // life, and one traced run ended the game mid-staging. So: score fast while the
  // field is young (no expiry possible before ~10 s), refill briefly, capture
  // mid-typing. The honest envelope at capture is ~8-9 tiles — the density in
  // the picture comes from the armed word + the word bar + the beat rings, not
  // from chasing a tile count the spawn rate cannot sustain.
  let sinceWord = 0;
  let scored = false;
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    sinceWord += STEP;
    if (sinceWord >= 1.4) {
      sinceWord = 0;
      const word = findWord(world.state.field.availableChars());
      if (word) {
        typeWord(world, word);
        if (world.state.score >= 100) { scored = true; break; }
      }
    }
    world.step(STEP);
    if (world.state.over) break;
  }
  // Refill: step WITHOUT typing until the field is dense again, but never gamble
  // the last life — a fuse blowing out mid-refill would end the round and the
  // shot with it. The wait is SHORT on purpose: the whole staging must stay near
  // 10 s total, because the earliest fuse (an opening letter's 10 s) starts
  // expiring after that — every expiry eats a letter, a life, 25 points and the
  // combo. A long refill trades away exactly what it tries to buy.
  // Guard: stop the wait the moment any letter's fuse drops under one beat
  // chunk (0.6 s) — it would blow on the next field update, and the frame is
  // richer with its combo and third life intact than with one more tile.
  if (!world.state.over) {
    for (let index = 0; index < 5 / STEP; index += 1) {
      if (world.state.field.letters.length >= 9 || world.state.lives <= 1) break;
      if (world.state.field.letters.some((letter) => letter.fuse <= 0.7)) break;
      world.step(STEP);
      if (world.state.over) break;
    }
  }
  // Type one more word and hold it — armed tiles glow, the word bar shows the
  // word being typed. No detonation: the frame is mid-action, not post-blast.
  if (!world.state.over) {
    const word = findWord(world.state.field.availableChars());
    if (word) {
      for (const ch of word) world.typeChar(ch);
    }
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
