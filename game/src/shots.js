// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world, steered by an autopilot that types real dictionary words,
// so the frame is what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { findWord } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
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
  // Play: the autopilot types the longest word the letters on screen can spell, about
  // once a second, until the score is worth showing — then it detonates one last word
  // and stops a blink later, so the frame catches the explosion mid-burst. The slow
  // pace keeps the field full of letters for the picture.
  let sinceWord = 0;
  let justDetonated = false;
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    sinceWord += STEP;
    if (sinceWord >= 1.0) {
      sinceWord = 0;
      const word = findWord(world.state.field.availableChars());
      if (word) {
        typeWord(world, word);
        justDetonated = true;
      }
    }
    world.step(STEP);
    if (justDetonated) {
      justDetonated = false;
      if (world.state.score >= 100) {
        for (let extra = 0; extra < 0.15 / STEP; extra += 1) world.step(STEP);
        break;
      }
    }
    if (world.state.over) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
