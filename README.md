# Word Bomb

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/IfanAlva2/word-game-20261207/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/IfanAlva2/word-game-20261207/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Bomb** — a real-time typing arcade word game. Letters drift in, each with a
burning fuse. Type a real word with the letters on screen, press Enter, and the word
detonates for points — before the letters blow up on their own.

## How to play

1. Letters drift in, each with a burning fuse (the ring around it).
2. Type a real English word (3–8 letters) using the letters on screen — each letter
   on screen can be used once per word.
3. Press **Enter** — a real word detonates its letters for points, and your combo
   grows. A word that is not in the dictionary falls back harmlessly.
4. A fuse that burns out costs 1 life and 25 points. You have 3 lives and 90 seconds.

## Controls

- **Keyboard** to type · **Backspace** to undo a letter · **Enter** to detonate /
  start / play again · **P** or **Esc** to pause · Click to start.

## The twist

The word is the bomb: typing arms the letters, and a valid word is the explosion.
The longer the word and the hotter the combo, the bigger the blast — but every
letter you leave alone is a fuse burning toward your lives.

## Run it

Static files, no build step, no network: serve `game/` with any static server
(`node serve.ts`, then open http://localhost:8080) and play in desktop Chrome.
