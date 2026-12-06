// The letter field: letters drift in from the edges, each with a fuse that burns down.
// A letter whose fuse runs out blows up on its own. Typing arms a letter; a valid word
// detonates every armed letter at once. Particles are the explosion debris.
import { DRIFT, FUSE, PLAY, SPAWN } from './config.js';

/** Spawn letters with English letter frequency, so words are usually formable. */
const FREQUENCY =
  'eeeeeeeeeeeeaaaaaaaaaiiiiiiiiioooooooonnnnnnnrrrrrrttttttlllllssssuuuuddddgggbbccmmppffhhwwyyvkjxqz';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createField(random) {
  const field = {
    letters: [],
    particles: [],
    spawnTimer: 0.8,
    time: 0,
    nextId: 1,
  };

  function pickLetter() {
    return FREQUENCY[Math.floor(random() * FREQUENCY.length)];
  }

  function spawnLetter(progress) {
    const ch = pickLetter();
    const fuse = lerp(FUSE.start, FUSE.end, progress);
    const angle = random() * Math.PI * 2;
    const speed = DRIFT * (0.7 + random() * 0.6);
    field.letters.push({
      id: field.nextId,
      ch,
      x: PLAY.left + random() * (PLAY.right - PLAY.left),
      y: PLAY.top + random() * (PLAY.bottom - PLAY.top),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      fuse,
      maxFuse: fuse,
      armed: false,
    });
    field.nextId += 1;
  }

  /** A burst of debris at (x, y): coloured shards, some of them the letter itself. */
  function burst(x, y, color, ch) {
    for (let i = 0; i < 26; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 60 + random() * 320;
      field.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.45 + random() * 0.35,
        maxLife: 0.8,
        size: 3 + random() * 7,
        color: i % 3 === 0 ? '#ffd166' : color,
        ch: i === 0 ? ch : null,
      });
    }
  }

  function updateParticles(dt) {
    for (const p of field.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.vx *= 0.985;
    }
    field.particles = field.particles.filter((p) => p.life > 0);
  }

  return {
    /** The live letter list (a getter: detonation replaces the array behind it). */
    get letters() { return field.letters; },
    get particles() { return field.particles; },

    reset() {
      field.letters.length = 0;
      field.particles.length = 0;
      field.spawnTimer = 0.8;
      field.time = 0;
    },

    /** Fill the field with opening letters, fuses staggered so they do not all blow at once. */
    seedOpening() {
      for (let i = 0; i < SPAWN.opening; i += 1) {
        spawnLetter(0);
        const letter = field.letters[field.letters.length - 1];
        letter.fuse = 10 + i * 1.1;
        letter.maxFuse = letter.fuse;
      }
    },

    /** Advance the field one step. Returns the letters whose fuse just ran out. */
    update(dt, progress) {
      field.time += dt;
      field.spawnTimer -= dt;
      if (field.spawnTimer <= 0 && field.letters.length < SPAWN.maxOnScreen) {
        spawnLetter(progress);
        field.spawnTimer = lerp(SPAWN.start, SPAWN.end, progress) * (0.7 + random() * 0.6);
      }
      const expired = [];
      for (const letter of field.letters) {
        letter.fuse -= dt;
        letter.x += letter.vx * dt;
        letter.y += letter.vy * dt;
        if (letter.x < PLAY.left + 24 || letter.x > PLAY.right - 24) letter.vx *= -1;
        if (letter.y < PLAY.top + 24 || letter.y > PLAY.bottom - 24) letter.vy *= -1;
        letter.x = Math.max(PLAY.left + 24, Math.min(PLAY.right - 24, letter.x));
        letter.y = Math.max(PLAY.top + 24, Math.min(PLAY.bottom - 24, letter.y));
        if (letter.fuse <= 0) expired.push(letter);
      }
      for (const letter of expired) {
        burst(letter.x, letter.y, '#ff5d5d', letter.ch);
        const index = field.letters.indexOf(letter);
        if (index !== -1) field.letters.splice(index, 1);
      }
      updateParticles(dt);
      return expired;
    },

    /** Arm one unarmed letter showing `ch`, for the word being typed. Null when none. */
    armChar(ch) {
      const letter = field.letters.find((item) => !item.armed && item.ch === ch);
      if (!letter) return null;
      letter.armed = true;
      return letter;
    },

    /** Release the most recently armed letter (Backspace). */
    unarmLast() {
      for (let i = field.letters.length - 1; i >= 0; i -= 1) {
        if (field.letters[i].armed) {
          field.letters[i].armed = false;
          return field.letters[i];
        }
      }
      return null;
    },

    /** Release every armed letter (a word that turned out invalid). */
    unarmAll() {
      for (const letter of field.letters) letter.armed = false;
    },

    /** Detonate every armed letter at once. Returns the letters that blew up. */
    detonateArmed() {
      const armed = field.letters.filter((letter) => letter.armed);
      for (const letter of armed) burst(letter.x, letter.y, '#ffb02e', letter.ch);
      field.letters = field.letters.filter((letter) => !letter.armed);
      return armed;
    },

    /** The letters on screen that are not armed yet, as plain characters. */
    availableChars() {
      return field.letters.filter((letter) => !letter.armed).map((letter) => letter.ch);
    },
  };
}
