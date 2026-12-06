// Mouse, touch and keyboard input for The Last Lantern.
// Converts screen pixels into game pixels, finds what is under the
// cursor, and hands the action to the world. Attached exactly once;
// the current world is read through getWorld() so R-restart works.

import { HOTSPOTS, INVENTORY_SLOTS, actOn } from './world.js';
import { sfx } from './sound.js';

function hitTest(rect, x, y) {
  const [rx, ry, rw, rh] = rect;
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

export function hotspotAt(x, y) {
  for (const spot of HOTSPOTS) {
    if (hitTest(spot.rect, x, y)) return spot.id;
  }
  return null;
}

export function slotAt(x, y) {
  for (const slot of INVENTORY_SLOTS) {
    if (hitTest(slot.rect, x, y)) return slot.id;
  }
  return null;
}

export function attachInput(canvas, getWorld, bus, onRestart) {
  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * 1280,
      y: ((ev.clientY - r.top) / r.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (ev) => {
    const world = getWorld();
    const p = toGame(ev);
    world.hover = hotspotAt(p.x, p.y);
    canvas.style.cursor = world.hover ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (ev) => {
    const world = getWorld();
    bus.ensure();
    const p = toGame(ev);
    // Inventory slots select items before anything else.
    const slot = slotAt(p.x, p.y);
    if (slot && world.phase === 'play') {
      const owned = slot === 'oil' ? world.hasOil : world.hasMatches;
      if (owned) {
        world.selected = slot;
        sfx.click(bus);
      }
      return;
    }
    const spot = hotspotAt(p.x, p.y);
    if (spot) {
      actOn(world, spot, bus);
      return;
    }
    // A click anywhere else just hurries the dialogue along.
    if (world.phase === 'intro' || world.phase === 'play') {
      world.lineShown = world.line.length;
      world.lineDone = true;
    }
  });

  window.addEventListener('keydown', (ev) => {
    const world = getWorld();
    if (ev.key === 'm' || ev.key === 'M') {
      world.muted = bus.toggleMute();
      return;
    }
    if (ev.key === 'r' || ev.key === 'R') {
      onRestart();
      return;
    }
    if (ev.key === 'Tab') {
      ev.preventDefault();
      if (world.phase === 'play' || world.phase === 'intro') {
        world.focus = (world.focus + 1) % HOTSPOTS.length;
        world.hover = HOTSPOTS[world.focus].id;
      }
      return;
    }
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      bus.ensure();
      if (world.phase === 'title') {
        actOn(world, 'lantern', bus);
        return;
      }
      if (world.phase === 'play' || world.phase === 'intro') {
        if (world.hover) actOn(world, world.hover, bus);
        else actOn(world, HOTSPOTS[world.focus].id, bus);
      }
    }
  });
}
