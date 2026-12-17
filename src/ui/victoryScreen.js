/**
 * "Successful landing" screen with a play-again button.
 * It appears a moment after the win (so the confetti and the landed rocket can be seen)
 * and goes away when the rocket is launched again.
 * @module ui/victoryScreen
 */

/**
 * @param {object} opts
 * @param {function(): void} opts.onPlayAgain called when the player presses the button
 * @param {number} [opts.delay] seconds to wait after the win before showing the screen
 * @param {{getElementById: function(string): HTMLElement}} [opts.root] DOM root (replaceable for tests)
 */
export function createVictoryScreen({ onPlayAgain, delay = 0.9, root = document }) {
  const panel = root.getElementById('victory');
  const timeEl = root.getElementById('victoryTime');
  const button = root.getElementById('victoryBtn');
  let wonFor = 0;

  function hide() {
    wonFor = 0;
    panel.hidden = true;
  }

  button.addEventListener('click', () => {
    hide();
    onPlayAgain();
  });

  return {
    hide,

    /**
     * Call once per frame.
     * @param {boolean} won true once the landing timer has finished
     * @param {number} flightSeconds seconds from launch to the win (shown on the card)
     * @param {number} dt seconds since the last frame
     */
    update(won, flightSeconds, dt) {
      if (!won) {
        if (!panel.hidden || wonFor > 0) hide();
        return;
      }
      wonFor += dt;
      if (wonFor >= delay && panel.hidden) {
        timeEl.textContent = `Waktu dari peluncuran: ${flightSeconds.toFixed(1).replace('.', ',')} detik`;
        panel.hidden = false;
      }
    },
  };
}
