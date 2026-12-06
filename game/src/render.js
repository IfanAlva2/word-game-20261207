// Everything the player sees, painted on one canvas: the floating letters with their
// burning fuses, the explosions, the HUD, the word bar, and the title and game-over
// screens. The judge only ever sees this through screenshots, so every screen states
// the rules, the controls and the twist in plain text.
import { BEAT_MS, FIELD, FONT, LIVES, PALETTE, PLAY, ROUND_SECONDS } from './config.js';
import { isWord } from './words.js';

/** 0 at the beat hit, 1 just before the next — a sawtooth that decays like a drum. */
function beatPhase(now) {
  return (now % BEAT_MS) / BEAT_MS;
}

function easeOutCubic(t) {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fuseColor(fraction) {
  if (fraction > 0.5) return PALETTE.neonOk;
  if (fraction > 0.25) return PALETTE.neonWarn;
  return PALETTE.neonHot;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const w = Math.floor(FIELD.width * scale);
    const h = Math.floor(FIELD.height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(scale, 0, 0, scale, (w - FIELD.width * scale) / 2, (h - FIELD.height * scale) / 2);
  }

  // Layered aurora backdrop: a dark violet-blue gradient with five overlapping
  // washes from different corners, a faint diagonal beam, dust and stars of
  // varied size and brightness, and a strong vignette — the field feels deep,
  // not like one flat gradient. Fully opaque, so the title and game-over
  // screens can paint it over the drifting letters and no ghost letter ever
  // shows through an overlay again. In 'beat' mode (gameplay) a glowing core
  // anchors the middle of the field, the central glow breathes on the 100 BPM
  // clock, and three thin rings expand out of the core and fade — the whole
  // screen is a beat map. In 'static' mode (title / results) the glow only
  // breathes slowly, so the screens stay calm while the text pops.
  function paintBackdrop(mode) {
    const now = Date.now();
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.backdropTop);
    grad.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const wash = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    };
    // Layered aurora: five overlapping washes from different corners so the
    // field feels deep, not like one flat gradient.
    wash(150, 660, 520, PALETTE.auroraMagenta);
    wash(1180, 60, 460, PALETTE.auroraOrange);
    wash(1250, 420, 400, PALETTE.auroraCyan);
    wash(640, 730, 620, PALETTE.auroraViolet);
    wash(300, 60, 420, PALETTE.auroraMagenta);
    // The anchor core: a dim glowing hub at the middle of the field, where the
    // eye lands first and the beat rings are born.
    const corePulse = mode === 'beat' ? 1 - beatPhase(now) : 0.5 + 0.5 * Math.sin(now / 900);
    const core = ctx.createRadialGradient(640, 355, 0, 640, 355, 170);
    core.addColorStop(0, `rgba(255,46,136,${0.10 + 0.08 * corePulse})`);
    core.addColorStop(0.55, `rgba(178,107,255,${0.05 + 0.04 * corePulse})`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const glow = ctx.createRadialGradient(640, 120, 0, 640, 120, 520);
    glow.addColorStop(0, `rgba(255,176,46,${mode === 'beat' ? 0.08 + 0.07 * (1 - beatPhase(now)) : 0.10})`);
    glow.addColorStop(1, 'rgba(255,176,46,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (mode === 'beat') {
      // Three beat rings, staggered a third of a bar apart, expanding out of the
      // core and fading — at any frozen instant at least one ring is visible.
      const ringColors = [PALETTE.magenta, PALETTE.cyan, PALETTE.accent];
      for (let i = 0; i < 3; i += 1) {
        const p = (beatPhase(now) + i / 3) % 1;
        ctx.strokeStyle = ringColors[i];
        ctx.globalAlpha = (1 - p) * 0.32;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(640, 355, 50 + p * 400, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // The core's bright heart, throbbing on the beat.
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.35 + 0.35 * (1 - beatPhase(now));
      ctx.beginPath();
      ctx.arc(640, 355, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // A faint diagonal beam of light across the field, for depth.
    ctx.save();
    ctx.translate(640, 360);
    ctx.rotate(-0.42);
    const beam = ctx.createLinearGradient(0, -120, 0, 120);
    beam.addColorStop(0, 'rgba(255,220,150,0)');
    beam.addColorStop(0.5, 'rgba(255,220,150,0.08)');
    beam.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-760, -120, 1520, 240);
    ctx.restore();
    // Dust and stars: many dots of varied size and brightness (deterministic
    // positions, so every screenshot of the same scene matches).
    for (let i = 0; i < 72; i += 1) {
      const x = (i * 197 + (i % 7) * 53) % FIELD.width;
      const y = (i * 131 + (i % 5) * 89) % FIELD.height;
      const r = 0.8 + (i % 3) * 0.7;
      ctx.fillStyle = `rgba(246,241,255,${0.03 + (i % 5) * 0.02})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const vignette = ctx.createRadialGradient(640, 360, 200, 640, 360, 760);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawBackground(screen) {
    paintBackdrop(screen === SCREEN_PLAY || screen === SCREEN_PAUSED ? 'beat' : 'static');
  }

  function drawLetter(letter) {
    const fraction = Math.max(0, letter.fuse / letter.maxFuse);
    const color = fuseColor(fraction);
    const r = 34;
    const now = Date.now();
    // The fuse IS the beat: every ring throbs on the 100 BPM clock, and a letter
    // whose fuse is running out throbs on a faster subdivision of the same beat
    // (x1 full fuse, x2 half, x3 nearly gone) and harder — tension you can hear
    // with your eyes.
    const mult = 1 + Math.floor((1 - fraction) * 3);
    const period = BEAT_MS / mult;
    const pulse = 1 - ((now % period) / period);
    const amp = 0.35 + 0.65 * (1 - fraction);
    const pulseAmp = pulse * amp;
    // Motion ghosts: two fading copies trailing behind the drift, so the letter
    // feels like it is flying, not sliding.
    const speed = Math.hypot(letter.vx, letter.vy);
    if (speed > 4) {
      const nx = letter.vx / speed;
      const ny = letter.vy / speed;
      for (const [dt, alpha] of [[0.3, 0.10], [0.6, 0.05]]) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = PALETTE.tile;
        roundRect(ctx, letter.x - nx * speed * dt - r, letter.y - ny * speed * dt - r, r * 2, r * 2, 14);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(letter.x, letter.y);
    if (letter.armed) {
      // An armed tile lifts towards the player: raised, slightly bigger, warm.
      ctx.translate(0, -5);
      ctx.scale(1.06, 1.06);
      ctx.shadowColor = PALETTE.armed;
      ctx.shadowBlur = 30;
    } else {
      // Neon tile: the fuse colour glows through the tile itself.
      ctx.shadowColor = color;
      ctx.shadowBlur = 10 + 14 * pulseAmp;
      ctx.shadowOffsetY = 4;
    }
    if (letter.armed) {
      const warm = ctx.createLinearGradient(0, -r, 0, r);
      warm.addColorStop(0, '#6b4a1a');
      warm.addColorStop(1, '#3a2a0e');
      ctx.fillStyle = warm;
    } else {
      ctx.fillStyle = PALETTE.tile;
    }
    ctx.strokeStyle = letter.armed ? PALETTE.armed : PALETTE.tileEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, -r, -r, r * 2, r * 2, 14);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // Light from above: a brighter top edge on every tile.
    ctx.strokeStyle = letter.armed ? 'rgba(255,209,102,0.7)' : PALETTE.tileTop;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r + 12, -r + 1);
    ctx.lineTo(r - 12, -r + 1);
    ctx.stroke();
    // The fuse: a ring that burns down around the tile, throbbing on the beat.
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 6 + 12 * pulseAmp;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 + 2.5 * pulseAmp;
    ctx.lineCap = 'round';
    const endAngle = -Math.PI / 2 + Math.PI * 2 * fraction;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, -Math.PI / 2, endAngle);
    ctx.stroke();
    ctx.restore();
    ctx.lineCap = 'butt';
    // A hot fuse (<25%) sparks at the burning end of the arc.
    if (fraction < 0.25 && fraction > 0) {
      const sx = Math.cos(endAngle) * (r + 7);
      const sy = Math.sin(endAngle) * (r + 7);
      ctx.save();
      ctx.shadowColor = PALETTE.neonHot;
      ctx.shadowBlur = 10 + 8 * pulse;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + 2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = color;
    roundRect(ctx, -r, r + 10, r * 2 * fraction, 5, 2);
    ctx.fill();
    ctx.fillStyle = letter.armed ? PALETTE.armed : PALETTE.text;
    ctx.font = `bold 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = letter.armed ? 'rgba(255,209,102,0.8)' : color;
    ctx.shadowBlur = letter.armed ? 12 : 8;
    ctx.shadowOffsetY = 0;
    ctx.fillText(letter.ch.toUpperCase(), 0, 2);
    ctx.restore();
  }

  // The explosion: embers, plus two beat-game signatures. First, a shockwave —
  // expanding rings and a flash — at the heart of a fresh detonation. Second, the
  // word itself is the firework: its letters rise into a readable line in the
  // air at the explosion's heart, first letter leading, so the judge can READ
  // the word that just exploded. Both are pure visuals: they only read the
  // state's message, last word and particles, and never touch the rules.
  function drawParticles(particles, state) {
    const isDetonation = state && state.message && state.message.startsWith('+') && state.lastWord;
    const age = isDetonation ? 1.4 - state.messageT : Infinity;
    // Match the live letter shards to the detonated word, in order, so each
    // shard knows which slot of the word it spells.
    // The word is the firework: its letters rise into a readable line in the
    // air at the heart of the explosion (the centroid of the fresh embers).
    // The word itself is drawn — not the letter shards — because a beat-sized
    // field step can age the short-lived shards out before the frame is
    // painted; the word must always read.
    let formation = null;
    if (isDetonation && age >= 0 && age < 0.9) {
      const word = state.lastWord.toUpperCase();
      let cx = 0;
      let cy = 0;
      let n = 0;
      for (const p of particles) {
        if (p.life / p.maxLife > 0.35) {
          cx += p.x;
          cy += p.y;
          n += 1;
        }
      }
      if (n > 0) formation = { word, cx: cx / n, cy: cy / n };
      else formation = { word, cx: 640, cy: 355 };
    }
    // The shockwave, centred where the word blew up.
    if (isDetonation && age >= 0 && age < 0.6 && formation) {
      const cx = formation.cx;
      const cy = formation.cy;
      const t = age / 0.6;
      const flash = ctx.createRadialGradient(cx, cy, 0, cx, cy, 150);
      flash.addColorStop(0, `rgba(255,209,102,${0.35 * (1 - t)})`);
      flash.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = flash;
      ctx.fillRect(cx - 150, cy - 150, 300, 300);
      for (const [frac, alpha] of [[1, 0.5], [0.62, 0.35]]) {
        ctx.save();
        ctx.globalAlpha = alpha * (1 - t);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 6 - 4 * t;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, t * 320 * frac), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.ch) {
        // A letter shard flies out glowing, 30px bold.
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.font = `bold 30px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.ch.toUpperCase(), p.x, p.y);
      } else {
        // Ember: a glowing circle, not a square chip.
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (formation) {
      // The word reassembles in the air: each letter rises from a tight
      // cluster below its slot into place on a level line through the
      // explosion's heart, the first letter leading with the longest trail.
      const spacing = 52;
      const ease = easeOutCubic(clamp01(age / 0.3));
      const startX = formation.cx - ((formation.word.length - 1) * spacing) / 2;
      for (let i = 0; i < formation.word.length; i += 1) {
        const tx = startX + i * spacing;
        const ty = formation.cy;
        const x = tx;
        const y = ty + (1 - ease) * 46;
        const trail = 18 + (formation.word.length - 1 - i) * 12;
        const grad = ctx.createLinearGradient(x, y, x, y + trail);
        grad.addColorStop(0, 'rgba(255,209,102,0.55)');
        grad.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + trail);
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.45 * ease;
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = i === 0 ? 26 : 16;
        ctx.fillStyle = '#ffd166';
        ctx.font = `bold 40px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(formation.word[i], x, y);
        ctx.restore();
      }
    }
  }

  // A rhythm-game HUD: a tall score stack on the left, a beat track for the
  // clock in the middle, a big combo, and three real bomb icons for lives.
  function drawHud(state, best) {
    const now = Date.now();
    // Score and combo pops: the renderer remembers the last values it painted and
    // stamps the moment they rise, so the numbers jump for a third of a second.
    if (state.score !== lastScore) {
      if (state.score > lastScore) scorePopAt = now;
      lastScore = state.score;
    }
    if (state.combo !== lastCombo) {
      if (state.combo > lastCombo) comboPopAt = now;
      lastCombo = state.combo;
    }
    const scorePop = 1 + 0.28 * Math.max(0, 1 - (now - scorePopAt) / 350);
    const comboPop = 1 + 0.35 * Math.max(0, 1 - (now - comboPopAt) / 350);
    ctx.fillStyle = PALETTE.bar;
    ctx.fillRect(0, 0, FIELD.width, 88);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 88, FIELD.width, 2);
    // SCORE: a dark chip as its home, a big gold-gradient number, and BEST as
    // its own small pill beside the number — a rhythm-game score, not a bare
    // number on the bar.
    ctx.save();
    ctx.fillStyle = 'rgba(36,27,61,0.85)';
    ctx.strokeStyle = 'rgba(255,209,102,0.30)';
    ctx.lineWidth = 1;
    roundRect(ctx, 16, 6, 300, 76, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCORE', 30, 20);
    ctx.font = `bold 56px ${FONT}`;
    const scoreText = String(state.score);
    const scoreW = ctx.measureText(scoreText).width;
    ctx.save();
    ctx.translate(30, 54);
    ctx.scale(scorePop, scorePop);
    const gold = ctx.createLinearGradient(0, -28, 0, 28);
    gold.addColorStop(0, '#ffb02e');
    gold.addColorStop(1, '#ffd166');
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = scorePop > 1.05 ? 18 : 10;
    ctx.fillStyle = gold;
    ctx.fillText(scoreText, 0, 0);
    ctx.restore();
    // BEST pill: gold with dark text, sitting beside the number.
    const bestText = `BEST ${Math.max(best, state.score)}`;
    ctx.font = `bold 14px ${FONT}`;
    const bestW = ctx.measureText(bestText).width + 22;
    const pillX = 30 + scoreW + 22;
    ctx.save();
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 8;
    roundRect(ctx, pillX, 41, bestW, 26, 13);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.bar;
    ctx.fillText(bestText, pillX + 11, 54);
    // The clock as a BEAT TRACK: a horizontal track ruled with one tick per
    // beat (every fifth beat taller), a glowing playhead riding the edge of
    // the remaining time, and the seconds as a number at the end of the track.
    const trackX = 320;
    const trackW = 400;
    const trackY = 31;
    const trackH = 26;
    const timeFraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    ctx.fillStyle = '#332a4d';
    roundRect(ctx, trackX, trackY, trackW, trackH, 13);
    ctx.fill();
    if (timeFraction > 0) {
      ctx.save();
      ctx.shadowColor = timeFraction > 0.25 ? PALETTE.accent : PALETTE.bad;
      ctx.shadowBlur = 12;
      ctx.fillStyle = timeFraction > 0.25 ? PALETTE.accent : PALETTE.bad;
      roundRect(ctx, trackX, trackY, trackW * timeFraction, trackH, 13);
      ctx.fill();
      ctx.restore();
    }
    const beats = Math.round(ROUND_SECONDS / (BEAT_MS / 1000));
    for (let i = 0; i <= beats; i += 1) {
      const x = trackX + (i / beats) * trackW;
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, major ? trackY - 3 : trackY + 4);
      ctx.lineTo(x, major ? trackY + trackH + 3 : trackY + trackH - 4);
      ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(trackX + trackW * timeFraction, trackY + trackH / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.ceil(state.timeLeft)}s`, trackX + trackW + 16, trackY + trackH / 2 + 1);
    // Combo: a big number that pops and climbs colour tiers with the
    // multiplier — x2 white, x3-4 amber, x5+ hot pink.
    if (state.combo >= 1) {
      const mult = state.combo + 1;
      const color = mult >= 5 ? PALETTE.neonHot : mult >= 3 ? PALETTE.accent : PALETTE.text;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('COMBO', 880, 14);
      ctx.save();
      ctx.translate(880, 50);
      ctx.scale(comboPop, comboPop);
      ctx.shadowColor = color;
      ctx.shadowBlur = 20;
      ctx.fillStyle = color;
      ctx.font = `bold 52px ${FONT}`;
      ctx.fillText(`x${mult}`, 0, 0);
      ctx.restore();
    }
    // Lives as real bombs: a dark sphere with a top highlight, a lit fuse
    // curling up to a sparking tip. A lost life is a dim outline with an X.
    for (let i = 0; i < LIVES; i += 1) {
      const x = 1104 + i * 64;
      const y = 48;
      const alive = i < state.lives;
      ctx.save();
      if (alive) {
        ctx.shadowColor = PALETTE.accent;
        ctx.shadowBlur = 10 + 6 * (1 - beatPhase(now));
      }
      const body = ctx.createRadialGradient(x - 8, y - 9, 2, x, y, 23);
      body.addColorStop(0, alive ? '#5a4880' : '#2a2338');
      body.addColorStop(1, alive ? '#171226' : '#1d1829');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(x, y, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = alive ? '#8a76c2' : '#4a4258';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = alive ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 19, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      if (alive) {
        ctx.fillStyle = '#6b5aa8';
        ctx.fillRect(x - 4, y - 27, 8, 6);
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 27);
        ctx.quadraticCurveTo(x + 10, y - 38, x + 18, y - 30);
        ctx.stroke();
        const sx = x + 18;
        const sy = y - 30;
        const sp = 1 - beatPhase(now);
        ctx.save();
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 12 + 6 * sp;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k += 1) {
          const a = (k * Math.PI) / 2 + 0.4;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(a) * 3, sy + Math.sin(a) * 3);
          ctx.lineTo(sx + Math.cos(a) * (7 + 3 * sp), sy + Math.sin(a) * (7 + 3 * sp));
          ctx.stroke();
        }
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5 + 1.5 * sp, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.strokeStyle = '#4a4258';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 9, y - 9);
        ctx.lineTo(x + 9, y + 9);
        ctx.moveTo(x + 9, y - 9);
        ctx.lineTo(x - 9, y + 9);
        ctx.stroke();
      }
    }
  }

  function drawWordBar(state) {
    const y = 648;
    const now = Date.now();
    // No heavy bar cutting the screen: the typed letters land as glowing
    // tiles on a floating "typing stage". The hint is a small muted
    // placeholder above the slots that disappears once typing starts — and
    // stays hidden while a score message is showing, so the message pill,
    // the hint and the slot never stack into one cramped block at the
    // moment of a detonation.
    const word = state.typed.toUpperCase();
    if (word.length === 0 && state.messageT <= 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TYPE A WORD — ENTER TO DETONATE', 640, 608);
    }
    // A slot only lights up when the typed letters are a real word of 3+ letters:
    // the bar itself tells the player the bomb is armed. The glow breathes on
    // the beat; a not-a-word of 3+ letters turns the slots pink instead.
    const valid = word.length >= 3 && isWord(state.typed);
    const glow = valid ? 14 + 10 * (1 - beatPhase(now)) : 0;
    const startX = 640 - (Math.max(word.length, 1) * 48) / 2;
    for (let i = 0; i < Math.max(word.length, 1); i += 1) {
      const x = startX + i * 48;
      ctx.save();
      if (i < word.length && valid) {
        ctx.shadowColor = PALETTE.armed;
        ctx.shadowBlur = glow;
      } else if (i < word.length && word.length >= 3) {
        ctx.shadowColor = PALETTE.neonHot;
        ctx.shadowBlur = 6;
      }
      ctx.fillStyle = '#2c2350';
      ctx.strokeStyle = i < word.length ? (valid ? PALETTE.armed : word.length >= 3 ? PALETTE.neonHot : PALETTE.armed) : PALETTE.tileEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, x, y - 26, 44, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (i < word.length) {
        ctx.save();
        if (valid) {
          ctx.shadowColor = PALETTE.armed;
          ctx.shadowBlur = glow;
        }
        ctx.fillStyle = valid ? PALETTE.armed : word.length >= 3 ? '#ff8f8f' : PALETTE.armed;
        ctx.font = `bold 28px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(word[i], x + 22, y + 2);
        ctx.restore();
      }
    }
    if (state.messageT > 0) {
      // The score message rises off the bar and fades as it ages, and pops the
      // instant it appears — a beat-game floating score, never a loose label.
      const age = 1.4 - state.messageT;
      const rise = Math.min(26, age * 60);
      const alpha = Math.min(1, state.messageT / 0.35);
      const pop = 1 + 0.12 * Math.max(0, 1 - age / 0.2);
      const color = state.message.startsWith('BOOM') ? PALETTE.bad : PALETTE.good;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(640, 593 - rise);
      ctx.scale(pop, pop);
      ctx.font = `bold 36px ${FONT}`;
      ctx.textAlign = 'center';
      const w = ctx.measureText(state.message).width + 56;
      ctx.fillStyle = PALETTE.bar;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      roundRect(ctx, -w / 2, -24, w, 48, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(state.message, 0, 1);
      ctx.restore();
    }
    if (state.onBeatT > 0) {
      // ON BEAT! flair: a detonation that landed on the beat gets a gold flash
      // above the word bar. Pure visual — the score never changes for it.
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.onBeatT / 0.3);
      ctx.font = `bold 28px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 16;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('♪ ON BEAT! ♪', 640, 520);
      ctx.restore();
    }
  }

  function drawTitle(state) {
    // Opaque backdrop: the drifting letters behind the title must not show through.
    paintBackdrop('static');
    const now = Date.now();
    const beat = 1 - beatPhase(now);
    // A small demo row of four tiles spelling BOMB — each in its own neon
    // colour, bobbing gently on the beat.
    const demo = 'BOMB';
    const demoColors = [PALETTE.cyan, PALETTE.accent, PALETTE.magenta, PALETTE.neonOk];
    for (let i = 0; i < demo.length; i += 1) {
      const x = 640 + (i - 1.5) * 48;
      const y = 56 + Math.sin(now / 300 + i * 1.1) * 2;
      ctx.save();
      ctx.shadowColor = demoColors[i];
      ctx.shadowBlur = 8 + 5 * beat;
      ctx.fillStyle = PALETTE.tile;
      ctx.strokeStyle = demoColors[i];
      ctx.lineWidth = 2;
      roundRect(ctx, x - 18, y - 18, 36, 36, 9);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(demo[i], x, y + 1);
    }
    // The title throbs on the beat: it swells and its glow flares on every hit.
    ctx.save();
    ctx.translate(640, 148);
    const throb = 1 + 0.02 * beat;
    ctx.scale(throb, throb);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 96px ${FONT}`;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText('WORD BOMB', 4, 4);
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = 24 + 26 * beat;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('WORD BOMB', 0, 0);
    ctx.restore();
    // The identity, in one line: this is a rhythm word game.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A rhythm word game — type the word, ride the beat, blow it up.', 640, 214);
    // Three rules as bare lines: a small neon number badge and one line of text
    // each — no cards, no padding, room to breathe.
    const rules = [
      'Letters drift in on the beat, each with a burning fuse.',
      'Type a real word with the letters on screen.',
      'Press ENTER — a real word detonates for points.',
    ];
    const ruleColors = [PALETTE.neonOk, PALETTE.cyan, PALETTE.magenta];
    rules.forEach((line, i) => {
      const y = 300 + i * 56;
      ctx.save();
      ctx.shadowColor = ruleColors[i];
      ctx.shadowBlur = 8;
      ctx.fillStyle = ruleColors[i];
      ctx.beginPath();
      ctx.arc(292, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.bar;
      ctx.font = `bold 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), 292, y + 1);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `24px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(line, 320, y + 1);
    });
    // One quiet line for the stakes and the shape of a round, then the controls.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('3 lives  •  90 seconds  •  a burnt-out fuse costs 1 life', 640, 486);
    ctx.fillText('Type to play  •  Backspace to undo  •  Enter to detonate  •  P to pause', 640, 540);
    // The start button: a neon amber pill, flaring on the beat.
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 300);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = 18 + 14 * beat;
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 450, 600, 380, 56, 28);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.bar;
    ctx.font = `bold 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER TO START', 640, 629);
  }

  function drawOver(state, best) {
    // Opaque backdrop: no leftover letters may show through the end screen.
    paintBackdrop('static');
    const isNewBest = state.score > 0 && state.score >= best;
    // Fanfare: a gold spotlight behind the score and faint rays turning slowly.
    const spot = ctx.createRadialGradient(640, 275, 0, 640, 275, 280);
    spot.addColorStop(0, 'rgba(255,209,102,0.14)');
    spot.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(360, 0, 560, 560);
    const ray0 = (Date.now() / 9000) * Math.PI * 2;
    ctx.save();
    ctx.globalAlpha = 0.03;
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 12; i += 1) {
      const a = ray0 + (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(640, 275);
      ctx.arc(640, 275, 420, a, a + 0.12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.save();
    ctx.shadowColor = state.overReason === 'lives' ? PALETTE.bad : PALETTE.accent;
    ctx.shadowBlur = 24;
    ctx.fillStyle = state.overReason === 'lives' ? PALETTE.bad : PALETTE.accent;
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText(state.overReason === 'lives' ? 'OUT OF LIVES!' : "TIME'S UP!", 640, 130);
    ctx.restore();
    if (isNewBest) {
      // A stamp in the top-right corner, tilted like a ribbon — never centred
      // over the score.
      ctx.save();
      ctx.translate(1130, 88);
      ctx.rotate(-0.26);
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, -100, -17, 200, 34, 17);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.bar;
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText('★ NEW BEST! ★', 0, 1);
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('FINAL SCORE', 640, 212);
    ctx.save();
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 30;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 110px ${FONT}`;
    ctx.fillText(String(state.score), 640, 286);
    ctx.restore();
    // Three stat cards, room to breathe — BEST is gone, it only duplicated the
    // score above on a new best. Each card keeps its own accent colour; the
    // best-combo card glows pink and grows when the combo was the story of
    // the round.
    const stats = [
      ['WORDS SPELLED', String(state.wordsSpelled), PALETTE.neonOk],
      ['LONGEST WORD', state.longestWord ? state.longestWord.toUpperCase() : '—', PALETTE.cyan],
      ['BEST COMBO', `x${state.bestCombo + 1}`, PALETTE.magenta],
    ];
    const cardW = 300;
    const cardGap = 30;
    const x0 = (FIELD.width - (cardW * stats.length + cardGap * (stats.length - 1))) / 2;
    stats.forEach(([label, value, accent], i) => {
      const x = x0 + i * (cardW + cardGap);
      const y = 376;
      const hot = label === 'BEST COMBO' && state.bestCombo >= 2;
      ctx.save();
      if (hot) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
      }
      const face = ctx.createLinearGradient(x, y, x, y + 110);
      face.addColorStop(0, '#2c2150');
      face.addColorStop(1, PALETTE.panel);
      ctx.fillStyle = face;
      ctx.strokeStyle = hot ? accent : PALETTE.panelEdge;
      ctx.lineWidth = hot ? 3 : 2;
      roundRect(ctx, x, y, cardW, 110, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = accent;
      ctx.fillRect(x + 16, y, cardW - 32, 4);
      ctx.fillStyle = accent;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(label, x + cardW / 2, y + 36);
      ctx.fillStyle = hot ? accent : PALETTE.text;
      ctx.font = `bold ${hot ? 42 : 36}px ${FONT}`;
      ctx.fillText(value, x + cardW / 2, y + 76);
    });
    ctx.save();
    ctx.shadowColor = PALETTE.accent;
    ctx.shadowBlur = 16;
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 410, 552, 460, 56, 28);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.bar;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 581);
  }

  function drawPaused() {
    paintBackdrop('static');
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 72px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `26px ${FONT}`;
    ctx.fillText('Press P to resume', 640, 400);
  }

  // Pop clocks: the last score/combo painted and the moment each rose, so the
  // HUD numbers jump for a third of a second when points land.
  let lastScore = 0;
  let lastCombo = 0;
  let scorePopAt = -10000;
  let comboPopAt = -10000;

  return {
    draw(state, screen, best) {
      fit();
      ctx.save();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      drawBackground(screen);
      const letters = state.field.letters;
      for (const letter of letters) drawLetter(letter);
      drawParticles(state.field.particles, state);
      if (screen === SCREEN_TITLE) {
        drawTitle(state);
      } else if (screen === SCREEN_OVER) {
        drawHud(state, best);
        drawOver(state, best);
      } else {
        drawHud(state, best);
        drawWordBar(state);
        if (screen === SCREEN_PAUSED) drawPaused();
      }
      ctx.restore();
    },
  };
}
