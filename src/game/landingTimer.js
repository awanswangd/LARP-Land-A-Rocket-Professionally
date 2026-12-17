/**
 * The landing rule from the spec: the rocket must stay in the safe landing zone
 * (see rocketPhysics.inSafeZone) for `holdSeconds` in a row to win.
 * Leaving the zone drains the timer twice as fast as it fills, so a wobble costs time
 * but does not erase all progress at once.
 * @module game/landingTimer
 */

/**
 * @param {number} [holdSeconds] seconds in the zone needed to win (spec: 3)
 */
export function createLandingTimer(holdSeconds = 3) {
  let time = 0;
  let won = false;

  return {
    /** Fill level 0..1 (drives the progress ring). */
    get progress() { return Math.min(1, time / holdSeconds); },
    get won() { return won; },

    /** Back to zero, for a new launch. */
    reset() {
      time = 0;
      won = false;
    },

    /**
     * Call once per frame.
     * @param {number} dt seconds since the last frame
     * @param {boolean} inZone true while all 4 safe-landing conditions hold
     * @returns {'beep'|'won'|null} 'beep' each time a whole second is passed, 'won' once at the end
     */
    update(dt, inZone) {
      if (won) return null;
      const before = Math.floor(time);
      time = inZone ? time + dt : Math.max(0, time - dt * 2);

      if (time >= holdSeconds) {
        won = true;
        return 'won';
      }
      return inZone && Math.floor(time) > before ? 'beep' : null;
    },
  };
}
