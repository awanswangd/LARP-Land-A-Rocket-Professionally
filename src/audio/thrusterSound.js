/**
 * Thruster sound that follows how hard the player is making noise:
 * silent until a clear shout/blow, then it fades in and gets louder (and a little higher)
 * with the voice level, and fades out smoothly instead of cutting off.
 * @module audio/thrusterSound
 */

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * @param {HTMLAudioElement} audio the looping booster sound
 * @param {object} [opts]
 * @param {number} [opts.onLevel] level needed to START the sound (0..1)
 * @param {number} [opts.offLevel] level below which the sound STOPS (lower than onLevel = no flicker)
 * @param {number} [opts.minVolume] volume right when it starts
 * @param {number} [opts.maxVolume] volume at full voice level
 * @param {number} [opts.fadeRate] how fast the volume follows its target (per second)
 * @param {number} [opts.minRate] playback speed at low level
 * @param {number} [opts.maxRate] playback speed at full level
 */
export function createThrusterSound(audio, opts = {}) {
  const {
    onLevel = 0.3,
    offLevel = 0.15,
    minVolume = 0.12,
    maxVolume = 0.6,
    fadeRate = 10,
    minRate = 0.92,
    maxRate = 1.12,
  } = opts;

  audio.loop = true;
  audio.volume = 0;
  let on = false;
  let volume = 0;

  return {
    /**
     * Call once per frame.
     * @param {number} level smoothed voice level, 0..1 (after the noise floor)
     * @param {boolean} allowed false when the rocket isn't flying
     * @param {number} dt seconds since the last frame
     */
    update(level, allowed, dt) {
      // hysteresis: a clear shout turns it on, it only turns off when clearly quiet
      if (!allowed) on = false;
      else if (!on && level > onLevel) on = true;
      else if (on && level < offLevel) on = false;

      const target = on ? minVolume + (maxVolume - minVolume) * clamp01(level) : 0;
      volume += (target - volume) * (1 - Math.exp(-fadeRate * dt));

      if (volume > 0.01) {
        audio.volume = clamp01(volume);
        audio.playbackRate = minRate + (maxRate - minRate) * clamp01(level);
        if (audio.paused) {
          audio.play().catch((err) => console.warn('Could not play thruster sound:', err));
        }
      } else if (!audio.paused) {
        audio.pause(); // keep the position so the next burst continues mid-loop
        volume = 0;
      }
    },
  };
}
