import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// Versi wasm harus sama dengan package.json (sama seperti tracker.js)
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const MIDDLE_FINGER_BASE = 9; // titik nomor 9 = pangkal jari tengah (tengah telapak)

/**
 * Deteksi satu tangan. Dijalankan tiap `intervalMs` saja supaya FPS game tidak anjlok;
 * di antara itu, hasil terakhir dipakai ulang.
 * @returns {Promise<{detect: function(HTMLVideoElement, number): ({x:number,y:number}|null)}>}
 */
export async function createHandTracker({ intervalMs = 70 } = {}) {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
  const hands = await HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
    runningMode: 'VIDEO',
    numHands: 1,
  });

  let lastRun = -Infinity;
  let lastTs = 0;
  let palm = null;

  return {
    /**
     * @returns posisi telapak {x, y} dalam 0..1 (koordinat MENTAH kamera), atau null kalau tak ada tangan
     */
    detect(video, nowMs) {
      if (nowMs - lastRun >= intervalMs) {
        lastRun = nowMs;
        const ts = Math.max(nowMs, lastTs + 1); // timestamp harus selalu naik
        lastTs = ts;
        const res = hands.detectForVideo(video, ts);
        const lm = res.landmarks?.[0];
        palm = lm ? { x: lm[MIDDLE_FINGER_BASE].x, y: lm[MIDDLE_FINGER_BASE].y } : null;
      }
      return palm;
    },
  };
}