/**
 * Short synthesized sounds for the landing countdown and the win (Web Audio, no files):
 *  - beep():    a short blip each second while the landing timer runs
 *  - fanfare(): a rising arpeggio ending in a chord
 * @module audio/landingSounds
 */

/** @param {AudioContext} [sharedContext] reuse an existing context if there is one */
export function createLandingSounds(sharedContext) {
  let ctx = sharedContext ?? null;

  /** One note with a quick attack and an exponential fade-out. */
  function tone(frequency, startAfter, duration, volume, type = 'sine') {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + startAfter;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  return {
    beep() {
      tone(880, 0, 0.12, 0.2);
    },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.12, 0.35, 0.25, 'triangle'));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, 0.5, 0.9, 0.15, 'triangle'));
    },
  };
}
