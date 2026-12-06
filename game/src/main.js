// Boot for The Last Lantern: creates the world, stages screenshots,
// runs the frame loop, and wires restart (R) to a fresh world.

import { freshWorld, tickLine } from './world.js';
import { drawFrame } from './paint.js';
import { attachInput } from './pointer.js';
import { makeSoundBus } from './sound.js';
import { stageFromQuery } from './stage.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const status = document.getElementById('sr');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;

let world = freshWorld(seed);
const bus = makeSoundBus();
let staged = stageFromQuery(world, params);

function restart() {
  world = freshWorld(seed);
  staged = stageFromQuery(world, params);
  readyFlagged = false;
}

// Input is attached once and always reads the current world.
attachInput(canvas, () => world, bus, restart);

let last = performance.now();
let readyFlagged = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.elapsed += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  tickLine(world, dt);
  drawFrame(ctx, world, world.elapsed);
  if (world.line) status.textContent = world.line;
  if (staged && !readyFlagged) {
    readyFlagged = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
