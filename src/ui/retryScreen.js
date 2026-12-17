/**
 * "Mission failed" screen with a retry button.
 * It appears a moment after a crash (so the explosion can be seen) and goes away
 * as soon as the rocket is launched again (button, N key, or face re-detected).
 * @module ui/retryScreen
 */

const REASONS = {
  hard: 'Mendarat terlalu keras. Kurangi kecepatan sebelum menyentuh pad.',
  planet: 'Roket menabrak planet. Arahkan ke landing pad oranye di puncak kepala.',
  lost: 'Roket jatuh keluar layar. Beri dorongan dengan suara agar tetap di atas.',
};

/**
 * @param {object} opts
 * @param {function(): void} opts.onRetry called when the player presses Retry
 * @param {number} [opts.delay] seconds to wait after the crash before showing the screen
 * @param {{getElementById: function(string): HTMLElement}} [opts.root] DOM root (replaceable for tests)
 */
export function createRetryScreen({ onRetry, delay = 1.1, root = document }) {
  const panel = root.getElementById('retry');
  const reasonEl = root.getElementById('retryReason');
  const button = root.getElementById('retryBtn');
  let crashedFor = 0;

  function hide() {
    crashedFor = 0;
    panel.hidden = true;
  }

  button.addEventListener('click', () => {
    hide();
    onRetry();
  });

  return {
    hide,

    /**
     * Call once per frame.
     * @param {string} mode rocket mode: 'flying' | 'landed' | 'crashed'
     * @param {string} reason why it crashed: 'hard' | 'planet' | 'lost'
     * @param {number} dt seconds since the last frame
     */
    update(mode, reason, dt) {
      if (mode !== 'crashed') {
        if (!panel.hidden || crashedFor > 0) hide();
        return;
      }
      crashedFor += dt;
      if (crashedFor >= delay && panel.hidden) {
        reasonEl.textContent = REASONS[reason] ?? 'Roket hancur.';
        panel.hidden = false;
      }
    },
  };
}
