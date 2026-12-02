export function createVoiceControl(micStream, opts = {}) {
  const {
    noiseFloor = 0.01, 
    loud = 0.08,        
    attack = 0.35,     
    release = 0.12,    
  } = opts;

  if (!micStream) {
    return { level: 0, available: false, update() { return 0; }, resume() {} };
  }

  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const source = ctx.createMediaStreamSource(micStream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser); 
  const buf = new Float32Array(analyser.fftSize);
  let level = 0;

  return {
    available: true,
    get level() { return level; },

    resume() {
      if (ctx.state === 'suspended') ctx.resume();
    },

        update() {
      analyser.getFloatTimeDomainData(buf);

      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);

      const raw = Math.min(1, Math.max(0, (rms - noiseFloor) / (loud - noiseFloor)));

      const k = raw > level ? attack : release;
      level += (raw - level) * k;
      return level;
    },
  };
}