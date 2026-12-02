import * as THREE from 'three';

const ROCKET_HEIGHT = 0.12;
const FLAME_MIN_THRUST = 0.03;

function poly(points, color, z = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
  );
  mesh.position.z = z;
  return mesh;
}

const mirrorX = (points) => points.map(([x, y]) => [-x, y]);

/** Create a low-poly rocket whose origin is at the feet. */
export function createRocketMesh() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(ROCKET_HEIGHT);
  root.add(body);

  const legL = [[-0.12, 0.22], [-0.3, 0], [-0.22, 0], [-0.06, 0.2]];
  const finL = [[-0.16, 0.5], [-0.36, 0.14], [-0.16, 0.2]];

  body.add(poly(legL, 0x8a90a0, -0.02), poly(mirrorX(legL), 0x6b7080, -0.02));
  body.add(poly(finL, 0xe5533d, -0.01), poly(mirrorX(finL), 0xb73a28, -0.01));
  body.add(poly([[-0.09, 0.2], [0.09, 0.2], [0.13, 0.08], [-0.13, 0.08]], 0x555a66, -0.005));

  body.add(poly([[-0.16, 0.2], [0, 0.2], [0, 0.68], [-0.16, 0.68]], 0xeceff4, 0.01));
  body.add(poly([[0, 0.2], [0.16, 0.2], [0.16, 0.68], [0, 0.68]], 0xc4cad6, 0.01));
  body.add(poly([[-0.16, 0.68], [0, 0.68], [0, 1]], 0xe5533d, 0.01));
  body.add(poly([[0, 0.68], [0.16, 0.68], [0, 1]], 0xb73a28, 0.01));

  const window_ = new THREE.Mesh(
    new THREE.CircleGeometry(0.075, 6),
    new THREE.MeshBasicMaterial({ color: 0x4aa3ff }),
  );
  window_.position.set(0, 0.46, 0.02);
  body.add(window_);

  const flame = new THREE.Group();
  flame.position.set(0, 0.08, -0.03);
  flame.add(poly([[-0.09, 0], [0.09, 0], [0, -1]], 0xf2a623));
  flame.add(poly([[-0.045, 0], [0.045, 0], [0, -0.6]], 0xfcde5a, 0.001));
  body.add(flame);

  return {
    object: root,
    height: ROCKET_HEIGHT,
    sync(rocket) {
      const { state, thrust, mode } = rocket;
      root.visible = mode !== 'crashed';
      root.position.set(state.x, state.y, 1);
      root.rotation.z = -THREE.MathUtils.degToRad(state.leanDeg);

      const burning = mode === 'flying' && thrust > FLAME_MIN_THRUST;
      flame.visible = burning;
      if (burning) {
        const flicker = 0.88 + Math.random() * 0.24;
        flame.scale.set(1, (0.12 + 0.5 * thrust) * flicker, 1);
      }
    },
  };
}
