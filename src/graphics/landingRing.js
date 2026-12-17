import * as THREE from 'three';

const SEGMENTS = 48;
const INNER = 0.097;
const OUTER = 0.11;
const TAU = Math.PI * 2;

/**
 * Circular progress ring around the rocket that fills while the landing timer runs
 * (like a countdown clock, starting at the top). Drawn in the 3D scene, so recordings show it.
 *
 * It is built from 48 small arc pieces made once; progress just shows more or fewer of them.
 */
export function createLandingRing() {
  const root = new THREE.Group();
  root.visible = false;

  const track = new THREE.Mesh(
    new THREE.RingGeometry(0.095, 0.112, SEGMENTS),
    new THREE.MeshBasicMaterial({ color: 0x1a1d2b, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  );
  root.add(track);

  const fillMaterial = new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide });
  const step = TAU / SEGMENTS;
  const pieces = Array.from({ length: SEGMENTS }, (_, i) => {
    // clockwise from the top: piece 0 sits just right of 12 o'clock
    const piece = new THREE.Mesh(
      new THREE.RingGeometry(INNER, OUTER, 2, 1, Math.PI / 2 - (i + 1) * step, step * 0.92),
      fillMaterial,
    );
    piece.position.z = 0.01;
    root.add(piece);
    return piece;
  });

  return {
    object: root,

    /**
     * @param {number} progress 0..1 (0 hides the ring)
     * @param {number} x scene x of the ring centre
     * @param {number} y scene y of the ring centre
     */
    update(progress, x, y) {
      root.visible = progress > 0;
      if (!root.visible) return;
      root.position.set(x, y, 1.6);
      const shown = Math.floor(progress * SEGMENTS + 1e-6);
      pieces.forEach((piece, i) => { piece.visible = i < shown; });
    },

    hide() { root.visible = false; },
  };
}
