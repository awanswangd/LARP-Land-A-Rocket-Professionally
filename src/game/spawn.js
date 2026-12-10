/**
 * Random launch position for the rocket.
 * It always starts above the screen's upper area but at a random spot to the left or
 * right of the landing pad, so the player has to steer instead of just dropping straight down.
 * @module game/spawn
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const EDGE_MARGIN = 0.12;   // keep the rocket this far from the left/right screen edges
const MIN_OFFSET = 0.25;    // at least this far sideways from the pad
const MAX_OFFSET = 0.65;    // at most this far sideways from the pad
const TOP_Y = 1.25;         // highest spawn height (below the physics ceiling of 1.3)
const LOWEST_Y = 1.05;      // lowest spawn height, unless the head is very high on screen

/**
 * @param {{x:number, topY:number}} pad current landing pad (scene units)
 * @param {number} aspect scene width (video width / height)
 * @param {function(): number} [rand] random source in 0..1 (replaceable for tests)
 * @returns {{x:number, y:number}} where to place the rocket's base
 */
export function randomSpawn(pad, aspect, rand = Math.random) {
  const offset = () => MIN_OFFSET + rand() * (MAX_OFFSET - MIN_OFFSET);
  const place = (side) => clamp(pad.x + side * offset(), EDGE_MARGIN, aspect - EDGE_MARGIN);

  // pick a random side; if the screen edge squeezes it too close to the pad, use the other side
  let side = rand() < 0.5 ? -1 : 1;
  let x = place(side);
  if (Math.abs(x - pad.x) < MIN_OFFSET * 0.8) {
    side = -side;
    x = place(side);
  }

  const lowest = Math.min(Math.max(LOWEST_Y, pad.topY + 0.35), TOP_Y - 0.02);
  const y = lowest + rand() * (TOP_Y - lowest);
  return { x, y };
}
