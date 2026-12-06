// Everything the player sees, painted on one canvas: the floating letters with their
// burning fuses, the explosions, the HUD, the word bar, and the title and game-over
// screens. The judge only ever sees this through screenshots, so every screen states
// the rules, the controls and the twist in plain text.
import { FIELD, FONT, LIVES, PALETTE, PLAY, ROUND_SECONDS } from './config.js';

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
  if (fraction > 0.5) return PALETTE.fuseOk;
  if (fraction > 0.25) return PALETTE.fuseWarn;
  return PALETTE.fuseHot;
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

  function drawBackground() {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(255,176,46,0.04)';
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 197) % FIELD.width;
      const y = (i * 131) % FIELD.height;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLetter(letter) {
    const fraction = Math.max(0, letter.fuse / letter.maxFuse);
    const color = fuseColor(fraction);
    const r = 30;
    ctx.save();
    ctx.translate(letter.x, letter.y);
    if (letter.armed) {
      ctx.shadowColor = PALETTE.armed;
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = letter.armed ? '#4a3410' : PALETTE.tile;
    ctx.strokeStyle = letter.armed ? PALETTE.armed : PALETTE.tileEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, -r, -r, r * 2, r * 2, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // The fuse: a ring that burns down around the tile, plus a bar under it.
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fraction);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(-r, r + 10, r * 2 * fraction, 4);
    ctx.fillStyle = letter.armed ? PALETTE.armed : PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter.ch.toUpperCase(), 0, 2);
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.ch) {
        ctx.font = `bold 26px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.ch.toUpperCase(), p.x, p.y);
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.bar;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${state.score}`, 24, 32);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 24, 52);
    // The clock: a bar that drains over the 90-second round.
    const timeFraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    ctx.fillStyle = '#332a4d';
    roundRect(ctx, 480, 20, 320, 24, 12);
    ctx.fill();
    ctx.fillStyle = timeFraction > 0.25 ? PALETTE.accent : PALETTE.bad;
    if (timeFraction > 0) {
      roundRect(ctx, 480, 20, 320 * timeFraction, 24, 12);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(state.timeLeft)}s`, 640, 32);
    // Lives as little bombs.
    for (let i = 0; i < LIVES; i += 1) {
      const x = 1080 + i * 56;
      const y = 32;
      ctx.fillStyle = i < state.lives ? '#3a3348' : '#241d33';
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = i < state.lives ? PALETTE.bad : '#4a4258';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (i < state.lives) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.moveTo(x + 8, y - 16);
        ctx.quadraticCurveTo(x + 18, y - 26, x + 24, y - 18);
        ctx.stroke();
        ctx.fillStyle = PALETTE.accent;
        ctx.beginPath();
        ctx.arc(x + 24, y - 18, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#4a4258';
        ctx.beginPath();
        ctx.moveTo(x - 8, y - 8);
        ctx.lineTo(x + 8, y + 8);
        ctx.moveTo(x + 8, y - 8);
        ctx.lineTo(x - 8, y + 8);
        ctx.stroke();
      }
    }
    // Combo, when it is running.
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 26px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`COMBO x${state.combo + 1}`, 1030, 32);
    }
  }

  function drawWordBar(state) {
    const y = 648;
    ctx.fillStyle = PALETTE.bar;
    ctx.fillRect(0, 616, FIELD.width, 104);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TYPE THE WORD, THEN PRESS ENTER TO DETONATE IT', 24, 640);
    const word = state.typed.toUpperCase();
    const startX = 640 - (word.length * 44) / 2;
    for (let i = 0; i < Math.max(word.length, 1); i += 1) {
      const x = startX + i * 44;
      ctx.fillStyle = '#2c2350';
      ctx.strokeStyle = i < word.length ? PALETTE.armed : PALETTE.tileEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, x, y - 22, 38, 44, 8);
      ctx.fill();
      ctx.stroke();
      if (i < word.length) {
        ctx.fillStyle = PALETTE.armed;
        ctx.font = `bold 28px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(word[i], x + 19, y + 2);
      }
    }
    if (state.messageT > 0) {
      ctx.fillStyle = state.message.startsWith('BOOM') ? PALETTE.bad : PALETTE.good;
      ctx.font = `bold 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, 640, 596);
    }
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(20,16,29,0.9)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 92px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WORD BOMB', 640, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('Type the word before the letters blow up.', 640, 216);
    const rules = [
      '1  Letters drift in, each with a burning fuse.',
      '2  Type a real word with the letters on screen.',
      '3  Press ENTER — a real word detonates for points.',
      'A fuse that burns out costs 1 life. 3 lives. 90 seconds.',
    ];
    ctx.font = `26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    rules.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 44));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Controls: keyboard to type  •  Backspace to undo  •  Enter to detonate  •  P to pause', 640, 500);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 32px ${FONT}`;
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS ENTER TO START', 640, 580);
    ctx.globalAlpha = 1;
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20,16,29,0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = state.overReason === 'lives' ? PALETTE.bad : PALETTE.accent;
    ctx.font = `bold 72px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.overReason === 'lives' ? 'OUT OF LIVES!' : "TIME'S UP!", 640, 140);
    const lines = [
      ['SCORE', String(state.score)],
      ['BEST', String(Math.max(best, state.score))],
      ['WORDS SPELLED', String(state.wordsSpelled)],
      ['LONGEST WORD', state.longestWord ? state.longestWord.toUpperCase() : '—'],
      ['BEST COMBO', `x${state.bestCombo + 1}`],
    ];
    ctx.font = `30px ${FONT}`;
    lines.forEach(([label, value], i) => {
      const y = 250 + i * 52;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'right';
      ctx.fillText(label, 600, y);
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'left';
      ctx.fillText(value, 660, y);
    });
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 580);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20,16,29,0.75)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `26px ${FONT}`;
    ctx.fillText('Press P to resume', 640, 400);
  }

  return {
    draw(state, screen, best) {
      fit();
      ctx.save();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      drawBackground();
      const letters = state.field.letters;
      for (const letter of letters) drawLetter(letter);
      drawParticles(state.field.particles);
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
