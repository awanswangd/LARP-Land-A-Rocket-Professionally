/**
 * Rocket physics in scene units: x to the right, y UP, video height = 1.
 * Inputs: thrust in 0..1 and a horizontal target in scene units.
 */
export const PHYSICS = {
  gravity: 0.15,
  thrustAccel: 0.4,
  maxSpeed: 1.0,
  ceiling: 1.3,
  followRate: 6,
  vMaxSafe: 0.15,
  heightTolerance: 0.04,
  maxHeadTiltDeg: 20,
  leanDegPerSpeed: 15,
  maxLeanDeg: 10,
};

const MAX_DT = 0.05;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createRocketPhysics(cfg = PHYSICS) {
  const state = { x: 0.5, y: 1.15, vx: 0, vy: 0, leanDeg: 0 };
  let thrust = 0;
  let targetX = state.x;
  let mode = 'flying';
  /** Why the rocket crashed: 'hard' | 'planet' | 'lost' ('' while not crashed). */
  let reason = '';

  function reset(x = 0.5, y = 1.15) {
    Object.assign(state, { x, y, vx: 0, vy: 0, leanDeg: 0 });
    thrust = 0;
    targetX = x;
    mode = 'flying';
    reason = '';
  }

  function setThrust(t) {
    thrust = clamp(t, 0, 1);
  }

  function setTargetX(x) {
    targetX = x;
  }

  function step(dt, pad) {
    dt = Math.min(dt, MAX_DT);
    if (dt <= 0) return;

    if (mode === 'landed' && pad) {
      Object.assign(state, { x: pad.x, y: pad.topY, vx: 0, vy: 0, leanDeg: pad.tiltDeg });
      return;
    }
    if (mode !== 'flying') return;

    const ay = -cfg.gravity + thrust * cfg.thrustAccel;
    state.vy = clamp(state.vy + ay * dt, -cfg.maxSpeed, cfg.maxSpeed);
    state.y += state.vy * dt;
    if (state.y > cfg.ceiling) {
      state.y = cfg.ceiling;
      state.vy = Math.min(state.vy, 0);
    }

    const nx = state.x + (targetX - state.x) * (1 - Math.exp(-cfg.followRate * dt));
    state.vx = (nx - state.x) / dt;
    state.x = nx;
    state.leanDeg = clamp(state.vx * cfg.leanDegPerSpeed, -cfg.maxLeanDeg, cfg.maxLeanDeg);
  }

  function collide(pad, planet) {
    if (mode !== 'flying') return mode;
    const overPad = Math.abs(state.x - pad.x) < pad.width / 2;

    if (overPad && state.y <= pad.topY && state.vy <= 0) {
      if (Math.abs(state.vy) >= cfg.vMaxSafe) {
        mode = 'crashed';
        reason = 'hard';
      } else {
        mode = 'landed';
        Object.assign(state, { y: pad.topY, vx: 0, vy: 0 });
      }
    } else if (planet && Math.hypot(state.x - planet.x, state.y - planet.y) < planet.radius) {
      mode = 'crashed';
      reason = 'planet';
    } else if (state.y < -0.1) {
      mode = 'crashed';
      reason = 'lost';
    }
    return mode;
  }

  /** Put the rocket down on the pad (used when the landing timer is won while hovering). */
  function forceLand() {
    if (mode !== 'flying') return;
    mode = 'landed';
    state.vx = 0;
    state.vy = 0;
  }

  function inSafeZone(pad) {
    return (
      Math.abs(state.x - pad.x) < pad.width * 0.6 &&
      state.y - pad.topY >= 0 &&
      state.y - pad.topY <= cfg.heightTolerance &&
      Math.abs(state.vy) < cfg.vMaxSafe &&
      Math.abs(pad.tiltDeg) < cfg.maxHeadTiltDeg
    );
  }

  return {
    state,
    reset,
    setThrust,
    setTargetX,
    step,
    collide,
    inSafeZone,
    forceLand,
    get mode() { return mode; },
    get crashReason() { return reason; },
    get thrust() { return thrust; },
    get targetX() { return targetX; },
  };
}
