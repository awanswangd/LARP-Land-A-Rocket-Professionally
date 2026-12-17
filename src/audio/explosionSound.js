/**
 * Explosion sound made with the Web Audio API (no audio file needed):
 * a burst of low-passed noise whose brightness falls away, plus a short low "thump".
 * @module audio/explosionSound
 */

/** One second and a bit of white noise. */
function makeNoise(ctx) {
  const length = Math.floor(ctx.sampleRate * 1.4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** @param {AudioContext} [sharedContext] reuse an existing context if there is one */
export function createExplosionSound(sharedContext) {
  const ctx = sharedContext ?? new AudioContext();
  // made once now, so the first crash doesn't stall a frame while generating the noise
  const noiseBuffer = makeNoise(ctx);

  return {
    /** Play one explosion. @param {number} [volume] 0..1 */
    play(volume = 0.5) {
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;

      // noise burst: bright at first, then muffled
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(2400, now);
      lowpass.frequency.exponentialRampToValueAtTime(120, now + 1.2);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(volume, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      noise.connect(lowpass).connect(noiseGain).connect(ctx.destination);

      // thump: a sine that drops in pitch
      const thump = ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(110, now);
      thump.frequency.exponentialRampToValueAtTime(32, now + 0.5);
      const thumpGain = ctx.createGain();
      thumpGain.gain.setValueAtTime(volume * 1.2, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      thump.connect(thumpGain).connect(ctx.destination);

      noise.start(now);
      noise.stop(now + 1.4);
      thump.start(now);
      thump.stop(now + 0.7);
    },
  };
}
