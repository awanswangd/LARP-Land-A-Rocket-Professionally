const MOVE_SPEED = 0.5;

export function createDebugControls(rocket, aspect, onRelaunch) {
  const held = new Set();

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    held.add(e.code);
    if (e.code === 'KeyN') onRelaunch();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));

  return {
    update(dt) {
      rocket.setThrust(held.has('Space') ? 1 : 0);
      const dir = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
      const x = rocket.targetX + dir * MOVE_SPEED * dt;
      rocket.setTargetX(Math.min(aspect, Math.max(0, x)));
    },
  };
}
