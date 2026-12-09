const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const DEADZONE = 0.12;  // tangan di 0.5 ± 0.12 (area tengah) = roket diam
const MAX_SPEED = 0.9;  // kecepatan geser maksimal (satuan scene per detik)
const DIRECTION = 1;    // ubah ke -1 kalau arah ternyata terbalik

/**
 * Posisi tangan di kamera jadi gerak kiri-kanan roket.
 * Koordinat scene di game ini pakai koordinat MENTAH kamera, lalu seluruh tampilan
 * di-mirror lewat CSS. Jadi tangan di kiri layar (yang kamu lihat) = roket ke kiri layar,
 * tanpa perlu membalik apa pun di sini.
 */
export function createHandControl(handTracker, rocket, aspect) {
  let offset = 0; // -1..1, sudah dihaluskan
  let seen = false;

  return {
    get offset() { return offset; },
    get seen() { return seen; },

    /** Panggil sekali per frame. */
    update(video, nowMs, dt) {
      const palm = handTracker.detect(video, nowMs);
      seen = palm !== null;

      let target = 0;
      if (palm) {
        const raw = palm.x - 0.5; // -0.5..0.5
        const mag = Math.max(0, Math.abs(raw) - DEADZONE) / (0.5 - DEADZONE);
        target = Math.sign(raw) * Math.min(1, mag);
      }

      // haluskan supaya roket nggak goyang mengikuti getaran tangan
      offset += (target - offset) * (1 - Math.exp(-12 * dt));

      if (Math.abs(offset) > 0.005) {
        const x = rocket.targetX + DIRECTION * offset * MAX_SPEED * dt;
        rocket.setTargetX(clamp(x, 0, aspect));
      }
    },
  };
}