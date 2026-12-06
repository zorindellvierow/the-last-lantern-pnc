// Screenshot staging for The Last Lantern.
// ?shot=start|play|puzzle|end&seed=1 rebuilds each scene from the real
// game rules (the same flags a player would set by playing), then sets
// window.__shotReady once the staged frame has been drawn.

import { say } from './world.js';
import { LINES, WIN_LINE } from './words.js';

export function stageFromQuery(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;

  if (shot === 'start') {
    // Title over the dark room — the world as freshly made.
    return true;
  }
  if (shot === 'play') {
    world.phase = 'play';
    world.hasOil = true;
    world.hasMatches = true;
    world.selected = 'oil';
    world.hover = 'lantern';
    world.startedAt = performance.now() - 34000;
    world.clicks = 4;
    say(world, 'Mira: Both in hand. Pour the oil into the lantern, then strike a match.');
    world.lineShown = world.line.length;
    world.lineDone = true;
    return true;
  }
  if (shot === 'puzzle') {
    world.phase = 'play';
    world.hasOil = true;
    world.hasMatches = true;
    world.oiled = true;
    world.usedOil = true;
    world.selected = 'matches';
    world.hover = 'lantern';
    world.startedAt = performance.now() - 52000;
    world.clicks = 5;
    say(world, LINES.alreadyOiled);
    world.lineShown = world.line.length;
    world.lineDone = true;
    return true;
  }
  if (shot === 'end') {
    world.phase = 'won';
    world.hasOil = true;
    world.hasMatches = true;
    world.oiled = true;
    world.lit = true;
    world.usedOil = true;
    world.usedMatches = true;
    world.selected = null;
    world.startedAt = performance.now() - 47000;
    world.wonAt = performance.now();
    world.clicks = 6;
    say(world, WIN_LINE);
    world.lineShown = world.line.length;
    world.lineDone = true;
    return true;
  }
  return false;
}
