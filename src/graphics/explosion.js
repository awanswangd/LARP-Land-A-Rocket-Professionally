import * as THREE from 'three';

const DEBRIS_COUNT = 28;
const SMOKE_COUNT = 10;
const DURATION = 1.7;          // seconds until everything has faded
const GRAVITY = -0.45;         // scene units per second squared (pulls debris down)
const TAU = Math.PI * 2;
const COLORS = [0xe9ecf2, 0xe5533d, 0xc9432f, 0x8a90a0, 0x555a66, 0xf2a623]; // rocket colours

const rand = (lo, hi) => lo + Math.random() * (hi - lo);

/**
 * Low-poly crash explosion: a fireball flash, flying rocket fragments (tetrahedra,
 * octahedra and small plates), and a few drifting smoke puffs. All shapes are made once
 * and re-used on every crash, so a crash costs almost nothing.
 *
 * Usage: scene.add(explosion.object); explosion.trigger(x, y); explosion.update(dt) each frame.
 */
export function createExplosion() {
  const root = new THREE.Group();
  root.visible = false;

  // --- fireball: two flat-shaded blobs that swell and fade ---
  const flashMaterial = (color) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const flashOuter = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flashMaterial(0xf2a623));
  const flashInner = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flashMaterial(0xfff2a8));
  root.add(flashOuter, flashInner);

  // --- fragments ---
  const shapes = [
    new THREE.TetrahedronGeometry(0.014),
    new THREE.OctahedronGeometry(0.012),
    new THREE.BoxGeometry(0.018, 0.008, 0.008),
  ];
  const debris = Array.from({ length: DEBRIS_COUNT }, (_, i) => {
    const material = new THREE.MeshStandardMaterial({
      color: COLORS[i % COLORS.length], flatShading: true, roughness: 0.6,
    });
    const mesh = new THREE.Mesh(shapes[i % shapes.length], material);
    root.add(mesh);
    return { mesh, vx: 0, vy: 0, vz: 0, spinX: 0, spinY: 0, spinZ: 0, life: 1 };
  });

  // --- smoke puffs ---
  const smoke = Array.from({ length: SMOKE_COUNT }, () => {
    const material = new THREE.MeshBasicMaterial({
      color: 0x4a4f5c, transparent: true, opacity: 0, depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), material);
    root.add(mesh);
    return { mesh, vx: 0, vy: 0, delay: 0 };
  });

  let time = 0;
  let active = false;

  return {
    object: root,

    /** True while the explosion is still playing. */
    get active() { return active; },

    /** Screen-shake strength: 1 at the moment of impact, fading to 0. */
    get shake() { return active ? Math.exp(-time * 6) : 0; },

    /**
     * Start an explosion.
     * @param {number} x scene x of the blast centre
     * @param {number} y scene y of the blast centre
     */
    trigger(x, y) {
      root.position.set(x, y, 1.2); // in front of the planet and rocket
      root.visible = true;
      active = true;
      time = 0;

      for (const d of debris) {
        const angle = rand(0, TAU);
        const speed = rand(0.12, 0.4);
        d.vx = Math.cos(angle) * speed;
        d.vy = Math.sin(angle) * speed + 0.15; // slight upward bias
        d.vz = rand(-0.2, 0.2);
        d.spinX = rand(-12, 12);
        d.spinY = rand(-12, 12);
        d.spinZ = rand(-12, 12);
        d.life = rand(0.9, 1.5);
        d.mesh.position.set(0, 0, 0);
        d.mesh.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
        d.mesh.scale.setScalar(1);
        d.mesh.visible = true;
      }
      for (const s of smoke) {
        s.vx = rand(-0.06, 0.06);
        s.vy = rand(0.03, 0.1);
        s.delay = rand(0, 0.2);
        s.mesh.position.set(rand(-0.02, 0.02), rand(-0.02, 0.02), 0);
        s.mesh.scale.setScalar(1);
        s.mesh.material.opacity = 0;
      }
    },

    /** Advance the animation. Call every frame. @param {number} dt seconds */
    update(dt) {
      if (!active) return;
      dt = Math.min(dt, 0.05);
      time += dt;

      // fireball swells fast, then fades
      const swell = 0.02 + 0.14 * (1 - Math.exp(-time * 12));
      flashOuter.scale.setScalar(swell);
      flashInner.scale.setScalar(swell * 0.55);
      flashOuter.material.opacity = Math.max(0, 1 - time / 0.4);
      flashInner.material.opacity = Math.max(0, 1 - time / 0.25);
      flashOuter.visible = time < 0.4;
      flashInner.visible = time < 0.25;

      for (const d of debris) {
        const remaining = d.life - time;
        if (remaining <= 0) { d.mesh.visible = false; continue; }
        d.vy += GRAVITY * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.spinX * dt;
        d.mesh.rotation.y += d.spinY * dt;
        d.mesh.rotation.z += d.spinZ * dt;
        d.mesh.scale.setScalar(Math.min(1, remaining / 0.3)); // shrink away at the end
      }

      for (const s of smoke) {
        const local = time - s.delay;
        if (local < 0) continue;
        const p = Math.min(1, local / 1.2);
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.scale.setScalar(1 + 2.5 * p);
        s.mesh.material.opacity = 0.55 * (1 - p);
      }

      if (time >= DURATION) {
        active = false;
        root.visible = false;
      }
    },
  };
}
