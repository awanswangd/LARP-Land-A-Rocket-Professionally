import * as THREE from 'three';

/** How far from the screen edge the arrow sits (scene units, video height = 1). */
const MARGIN = 0.05;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Flat triangle pointing up (+y), centred on the origin. */
function triangle(width, height, color, z) {
  const shape = new THREE.Shape([
    new THREE.Vector2(0, height / 2),
    new THREE.Vector2(-width / 2, -height / 2),
    new THREE.Vector2(width / 2, -height / 2),
  ]);
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
  );
  mesh.position.z = z;
  return mesh;
}

/**
 * Arrow at the screen edge that points toward the rocket while it is off screen
 * (above the top edge at launch). It pulses, and it grows as the rocket gets closer.
 * It is drawn in the 3D scene, so it also shows up in recordings.
 *
 * @param {number} aspect scene width (video width / height)
 */
export function createOffscreenIndicator(aspect) {
  const root = new THREE.Group();
  root.visible = false;
  root.add(triangle(0.075, 0.085, 0x1a1d2b, 0), triangle(0.055, 0.065, 0xf2a623, 0.01));
  let time = 0;

  return {
    object: root,

    /**
     * Call once per frame.
     * @param {{state: {x:number, y:number}, mode: string}} rocket the physics object
     * @param {number} dt seconds
     */
    update(rocket, dt) {
      const { x, y } = rocket.state;
      const offScreen = rocket.mode === 'flying' && (y > 1 || x < 0 || x > aspect);
      root.visible = offScreen;
      if (!offScreen) return;

      time += dt;
      const px = clamp(x, MARGIN, aspect - MARGIN);
      const py = clamp(y, MARGIN, 1 - MARGIN);
      const dx = x - px;
      const dy = y - py;
      const distance = Math.hypot(dx, dy);

      root.position.set(px, py, 2);
      root.rotation.z = Math.atan2(-dx, dy); // 0 = up, +90 degrees = left
      const closeness = 1 - clamp(distance / 0.4, 0, 1); // 0 = far, 1 = about to appear
      root.scale.setScalar((0.65 + 0.35 * closeness) * (1 + 0.12 * Math.sin(time * 8)));
    },

    /** Hide the arrow (e.g. when the face is lost). */
    hide() { root.visible = false; },
  };
}
