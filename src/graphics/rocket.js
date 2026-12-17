import * as THREE from 'three';

/** Rocket height in scene units (video height = 1). */
const ROCKET_HEIGHT = 0.12;
const FLAME_MIN_THRUST = 0.03;
/** Slow turn while flying so the 3D shape shows from every side (radians per second). */
const SPIN_SPEED = 0.8;
/** How fast the rocket turns back to face the camera once it has landed. */
const FACE_FRONT_RATE = 6;
const TAU = Math.PI * 2;
/** 8 sides everywhere: round enough to read as a rocket, few enough to stay low-poly. */
const SIDES = 8;

/**
 * Flat-shaded material: each triangle is lit on its own, which gives the faceted low-poly look.
 * @param {number} color hex colour
 * @param {object} [extra] extra MeshStandardMaterial options
 */
const faceted = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.55, metalness: 0.1, ...extra });

/** Mesh helper: geometry + material placed at (x, y, z). */
function part(geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

/**
 * A fin: a thin triangular plate sticking out from the body, turned `angle` around the rocket.
 * @param {THREE.Material} material
 * @param {number} angle rotation around the vertical axis (radians)
 */
function makeFin(material, angle) {
  // outline in (radial distance, height); extruded to give it thickness
  const outline = new THREE.Shape([
    new THREE.Vector2(0.14, 0.5),
    new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.14, 0.2),
  ]);
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelEnabled: false });
  geometry.translate(0, 0, -0.015); // centre the thickness on the fin plane
  const fin = new THREE.Mesh(geometry, material);
  fin.rotation.y = angle;
  return fin;
}

/**
 * A landing leg: a thin strut from the body down and outward to a foot at y = 0.
 * @param {THREE.Material} material
 * @param {number} angle rotation around the vertical axis (radians)
 */
function makeLeg(material, angle) {
  const top = { r: 0.12, y: 0.26 };
  const foot = { r: 0.27, y: 0 };
  const length = Math.hypot(foot.r - top.r, top.y - foot.y);
  const pivot = new THREE.Group();
  const strut = part(
    new THREE.CylinderGeometry(0.014, 0.014, length, 4),
    material,
    (top.r + foot.r) / 2,
    (top.y + foot.y) / 2,
  );
  strut.rotation.z = Math.atan2(foot.r - top.r, top.y - foot.y); // lean outward going down
  pivot.add(strut);
  pivot.rotation.y = angle;
  return pivot;
}

/**
 * Low-poly 3D rocket (about 300 triangles), built only from simple shapes:
 * cylinder body, cone nose, three fins, three legs, a nozzle and a flame.
 * Origin = centre of the feet, so object.position is where the rocket touches down.
 * It uses the scene's lights, so it turns slowly to show its shading.
 *
 * Same interface as the old 2D rocket: { object, height, sync(rocket) }.
 */
export function createRocketMesh() {
  const root = new THREE.Group();   // position + lean (tilt toward the direction of travel)
  const spin = new THREE.Group();   // turns around the rocket's own vertical axis
  const body = new THREE.Group();   // 1 unit tall, scaled to ROCKET_HEIGHT
  body.scale.setScalar(ROCKET_HEIGHT);
  body.add(spin);
  root.add(body);

  const white = faceted(0xe9ecf2);
  const red = faceted(0xe5533d);
  const darkRed = faceted(0xc9432f);
  const grey = faceted(0x8a90a0);
  const darkGrey = faceted(0x555a66);
  const glass = faceted(0x4aa3ff, { emissive: 0x123c6e, roughness: 0.25 });

  // fuselage, red stripe, nose cone, nozzle
  spin.add(part(new THREE.CylinderGeometry(0.15, 0.17, 0.48, SIDES), white, 0, 0.44, 0));
  spin.add(part(new THREE.CylinderGeometry(0.17, 0.172, 0.05, SIDES), red, 0, 0.3, 0));
  spin.add(part(new THREE.ConeGeometry(0.15, 0.32, SIDES), red, 0, 0.84, 0));
  spin.add(part(new THREE.CylinderGeometry(0.09, 0.13, 0.12, SIDES), darkGrey, 0, 0.14, 0));

  // porthole on the front (+z) side, so it faces the camera when the rocket faces front
  const porthole = part(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6), glass, 0, 0.5, 0.15);
  porthole.rotation.x = Math.PI / 2;
  spin.add(porthole);

  // three fins and three legs, spaced 120 degrees apart (legs offset by 60 degrees)
  for (let i = 0; i < 3; i++) {
    spin.add(makeFin(i === 0 ? red : darkRed, (i * TAU) / 3));
    spin.add(makeLeg(grey, (i * TAU) / 3 + Math.PI / 3));
  }

  // flame: two cones pointing down from the nozzle, unlit so they glow; scaled by thrust
  const flame = new THREE.Group();
  flame.position.set(0, 0.08, 0);
  const flameCone = (radius, color, opacity) => {
    const geometry = new THREE.ConeGeometry(radius, 1, SIDES);
    geometry.rotateX(Math.PI);        // tip pointing down
    geometry.translate(0, -0.5, 0);   // base at y = 0, tip at y = -1
    return new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
    );
  };
  flame.add(flameCone(0.09, 0xf2a623, 0.9), flameCone(0.05, 0xfcde5a, 1));
  flame.children[1].scale.y = 0.6;
  spin.add(flame);

  let lastTime = performance.now();

  return {
    object: root,
    height: ROCKET_HEIGHT,

    /**
     * Copy the physics state onto the mesh. Call once per frame.
     * @param {{state: object, thrust: number, mode: string}} rocket the physics object
     */
    sync(rocket) {
      const { state, thrust, mode } = rocket;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      root.visible = mode !== 'crashed';
      root.position.set(state.x, state.y, 1); // z = 1: always in front of the planet
      root.rotation.z = -THREE.MathUtils.degToRad(state.leanDeg);

      if (mode === 'flying') {
        spin.rotation.y += SPIN_SPEED * dt;
      } else {
        // landed: turn to face the camera (nearest whole turn)
        const front = Math.round(spin.rotation.y / TAU) * TAU;
        spin.rotation.y += (front - spin.rotation.y) * (1 - Math.exp(-FACE_FRONT_RATE * dt));
      }

      const burning = mode === 'flying' && thrust > FLAME_MIN_THRUST;
      flame.visible = burning;
      if (burning) {
        const flicker = 0.88 + Math.random() * 0.24;
        flame.scale.set(1, (0.12 + 0.5 * thrust) * flicker, 1);
      }
    },
  };
}
