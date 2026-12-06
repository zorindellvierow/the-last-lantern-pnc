// The game state and the puzzle rules for The Last Lantern.
// Everything the renderer and the pointer handler need lives here, and
// nothing here touches the canvas.

import { mulberry32, pick } from './rand.js';
import {
  INTRO_LINES,
  LINES,
  PIP_LINES,
  WIN_LINE,
  HINT_AFTER_OIL,
  HINT_AFTER_MATCHES,
} from './words.js';
import { sfx } from './sound.js';

export const HOTSPOTS = [
  { id: 'lantern', label: 'The Great Lantern', rect: [556, 118, 168, 430] },
  { id: 'bench', label: 'The Bench', rect: [64, 424, 288, 152] },
  { id: 'window', label: 'The Window', rect: [64, 104, 248, 224] },
  { id: 'door', label: 'The Door', rect: [1004, 132, 196, 444] },
];

export const INVENTORY_SLOTS = [
  { id: 'oil', label: 'Oil can', rect: [1064, 14, 92, 52] },
  { id: 'matches', label: 'Matches', rect: [1164, 14, 92, 52] },
];

export function freshWorld(seed) {
  const rng = mulberry32(seed);
  const drops = [];
  for (let i = 0; i < 90; i++) {
    drops.push({
      x: 64 + rng() * 248,
      y: 104 + rng() * 224,
      len: 10 + rng() * 18,
      speed: 260 + rng() * 220,
    });
  }
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    clouds.push({ x: rng() * 248, y: 8 + rng() * 70, w: 70 + rng() * 90, v: 4 + rng() * 9 });
  }
  return {
    seed,
    rng,
    phase: 'title', // title -> intro -> play -> won
    hasOil: false,
    hasMatches: false,
    oiled: false,
    lit: false,
    usedOil: false,
    usedMatches: false,
    selected: null,
    line: '',
    lineShown: 0,
    lineDone: true,
    lineQueue: [],
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    elapsed: 0,
    muted: false,
    hover: null,
    focus: 0,
    pipLine: 0,
    rain: drops,
    clouds,
    flash: 0,
    shake: 0,
  };
}

// ---- dialogue (typewriter) ----

export function say(world, text) {
  world.line = text;
  world.lineShown = 0;
  world.lineDone = false;
}

export function sayQueued(world, lines) {
  world.lineQueue = lines.slice();
  const first = world.lineQueue.shift();
  if (first !== undefined) say(world, first);
}

export function advanceLine(world) {
  if (!world.lineDone) {
    world.lineShown = world.line.length;
    world.lineDone = true;
    return true;
  }
  if (world.lineQueue.length > 0) {
    say(world, world.lineQueue.shift());
    return true;
  }
  return false;
}

export function tickLine(world, dt) {
  if (world.lineDone) return;
  // About 38 characters a second — readable without dragging.
  world.lineShown = Math.min(world.line.length, world.lineShown + dt * 38);
  if (world.lineShown >= world.line.length) world.lineDone = true;
}

export function lineText(world) {
  return world.line.slice(0, Math.floor(world.lineShown));
}

// ---- the puzzle ----

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function beginGame(world, bus) {
  world.phase = 'intro';
  world.startedAt = performance.now();
  sayQueued(world, INTRO_LINES);
  sfx.click(bus);
}

export function finishIntro(world) {
  world.phase = 'play';
  say(world, LINES.benchHint);
}

export function actOn(world, id, bus) {
  if (world.phase === 'title') {
    beginGame(world, bus);
    return;
  }
  if (world.phase === 'intro') {
    if (!advanceLine(world)) finishIntro(world);
    sfx.click(bus);
    return;
  }
  if (world.phase === 'won') return;

  world.clicks++;
  if (id === 'bench') return actBench(world, bus);
  if (id === 'lantern') return actLantern(world, bus);
  if (id === 'window') return actWindow(world, bus);
  if (id === 'door') {
    world.shake = 0.35;
    say(world, LINES.doorRattle);
    sfx.denied(bus);
  }
}

function actBench(world, bus) {
  if (!world.hasOil) {
    world.hasOil = true;
    world.selected = 'oil';
    say(world, LINES.takeOil);
    sfx.take(bus);
    return;
  }
  if (!world.hasMatches) {
    world.hasMatches = true;
    world.selected = 'matches';
    say(world, LINES.takeMatches);
    sfx.take(bus);
    return;
  }
  say(world, LINES.benchEmpty);
  sfx.click(bus);
}

function actLantern(world, bus) {
  if (!world.hasOil && !world.hasMatches) {
    say(world, LINES.lanternDarkNoOil);
    sfx.denied(bus);
    return;
  }
  if (!world.oiled) {
    if (world.selected === 'oil') {
      world.oiled = true;
      world.usedOil = true;
      world.selected = 'matches';
      say(world, LINES.pourOil);
      sfx.pour(bus);
      return;
    }
    if (world.hasOil) {
      say(world, LINES.needOilSelected);
      sfx.denied(bus);
      return;
    }
    say(world, LINES.lanternNeedsOilFirst);
    sfx.denied(bus);
    return;
  }
  // The wick is soaked: only a struck match will do.
  if (world.selected === 'matches') {
    world.lit = true;
    world.usedMatches = true;
    world.phase = 'won';
    world.wonAt = performance.now();
    say(world, WIN_LINE);
    sfx.strike(bus);
    sfx.win(bus);
    return;
  }
  if (world.hasMatches) {
    say(world, LINES.needMatchSelected);
    sfx.denied(bus);
    return;
  }
  say(world, LINES.alreadyOiled);
  sfx.click(bus);
}

function actWindow(world, bus) {
  world.pipLine = (world.pipLine + 1) % PIP_LINES.length;
  say(world, PIP_LINES[world.pipLine]);
  sfx.click(bus);
}

export function winSummary(world) {
  const ms = Math.max(0, world.wonAt - world.startedAt);
  return `Lit in ${fmtTime(ms)} · ${world.clicks} clicks · Pip told every gull`;
}

export function hintFor(world) {
  if (world.hasOil && !world.hasMatches) return HINT_AFTER_OIL;
  if (world.hasOil && world.hasMatches && !world.oiled) return HINT_AFTER_MATCHES;
  return null;
}
