import * as THREE from 'three';

const COUNT = 90;
const TAU = Math.PI * 2;
const COLORS = [0xf2a623, 0xe5533d, 0x4ade80, 0x4aa3ff, 0xfcde5a, 0xe9ecf2];

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

/**
 * Confetti rain for the victory moment: flat coloured pieces that fall from above the
 * top edge, sway side to side and tumble. Pieces are made once and re-used.
 *
 * @param {number} aspect scene width (video width / height)
 */
export function createConfetti(aspect) {
  const root = new THREE.Group();
  root.visible = false;

  const geometry = new THREE.PlaneGeometry(0.015, 0.025);
  const materials = COLORS.map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  const pieces = Array.from({ length: COUNT }, (_, i) => {
    const mesh = new THREE.Mesh(geometry, materials[i % materials.length]);
    root.add(mesh);
    return { mesh, baseX: 0, vy: 0, delay: 0, swayAmp: 0, swayFreq: 0, phase: 0, spinX: 0, spinZ: 0 };
  });

  let time = 0;
  let active = false;

  function stop() {
    active = false;
    root.visible = false;
  }

  return {
    object: root,
    stop,

    /** Start the rain; pieces enter over the first ~1.4 seconds. */
    start() {
      time = 0;
      active = true;
      root.visible = true;
      for (const p of pieces) {
        p.baseX = rand(0.05, aspect - 0.05);
        p.vy = -rand(0.3, 0.55);
        p.delay = rand(0, 1.4);
        p.swayAmp = rand(0.01, 0.04);
        p.swayFreq = rand(2, 5);
        p.phase = rand(0, TAU);
        p.spinX = rand(-8, 8);
        p.spinZ = rand(-6, 6);
        p.mesh.position.set(p.baseX, 1.05 + rand(0, 0.15), 1.4);
        p.mesh.rotation.set(rand(0, TAU), 0, rand(0, TAU));
        p.mesh.visible = false;
      }
    },

    /** Call every frame. @param {number} dt seconds */
    update(dt) {
      if (!active) return;
      dt = Math.min(dt, 0.05);
      time += dt;
      let stillFalling = false;

      for (const p of pieces) {
        if (time < p.delay) { stillFalling = true; continue; }
        const m = p.mesh;
        if (m.position.y < -0.05) { m.visible = false; continue; }
        m.visible = true;
        m.position.y += p.vy * dt;
        m.position.x = p.baseX + Math.sin(time * p.swayFreq + p.phase) * p.swayAmp;
        m.rotation.x += p.spinX * dt;
        m.rotation.z += p.spinZ * dt;
        stillFalling = true;
      }
      if (!stillFalling) stop();
    },
  };
}
