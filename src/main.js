import { createTracker } from './vision/tracker.js';
import { createScene } from './graphics/scene3D.js';
import { createHeadPlanet } from './graphics/headPlanet.js';
import { createRecorder } from './recorder.js';
import { createMetrics } from './metrics.js';
import { createRocketMesh } from './graphics/rocket.js';
import { createExplosion } from './graphics/explosion.js';
import { createRocketPhysics } from './game/rocketPhysics.js';
import { createDebugControls } from './game/debugControls.js';
import { createVoiceControl } from './game/voiceControl.js';
import { createHandTracker } from './vision/handTracker.js';
import { createHandControl } from './game/handControl.js';
import { randomSpawn } from './game/spawn.js';
import { createThrusterSound } from './audio/thrusterSound.js';
import { createOffscreenIndicator } from './graphics/offscreenIndicator.js';
import { createExplosionSound } from './audio/explosionSound.js';
import { createRetryScreen } from './ui/retryScreen.js';
import { createLandingTimer } from './game/landingTimer.js';
import { createLandingRing } from './graphics/landingRing.js';
import { createConfetti } from './graphics/confetti.js';
import { createLandingSounds } from './audio/landingSounds.js';
import { createVictoryScreen } from './ui/victoryScreen.js';

/**
 * Upper limit for how often the 3D scene is redrawn. A 120 Hz screen would otherwise redraw 120 times
 * a second, taking GPU time away from the face/hand models. 0 = no limit.
 */
const MAX_RENDER_FPS = 60;
const MIN_FRAME_MS = MAX_RENDER_FPS > 0 ? 1000 / MAX_RENDER_FPS - 1 : 0;

const $ = (id) => document.getElementById(id);
const video = $('video');
const stage = $('stage');
const mirror = $('mirror');
const overlay = $('overlay');
const statusEl = $('status');
const hud = $('hud');
const recBtn = $('recBtn');

/** mm:ss from seconds. */
const fmtTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Open camera + microphone in one permission prompt.
 * Falls back to camera only if the mic is unavailable.
 * AGC/noise suppression are off so the mic level stays a faithful volume signal.
 * @returns {Promise<MediaStream>}
 */
async function openMedia() {
  const videoConstraints = {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 }, // ask for 30; without it some webcams pick a slow 720p mode
    facingMode: 'user',
  };
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (err) {
    console.warn('Microphone unavailable, continuing with camera only:', err);
    return navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
  }
}

/** Open the camera/mic, load the face model, build the scene and run the main loop. */
async function start() {
  $('startBtn').disabled = true;

  statusEl.textContent = 'Requesting camera and microphone...';
  const stream = await openMedia();
  video.srcObject = stream;
  await video.play();

  const aspect = video.videoWidth / video.videoHeight;
  const audioTracks = stream.getAudioTracks();
  const micStream = audioTracks.length ? new MediaStream(audioTracks) : null;

  statusEl.textContent = 'Loading face model...';
  const tracker = await createTracker();
  statusEl.textContent = 'Loading hand model...';
  const handTracker = await createHandTracker();

  const { renderer, scene, camera, resize } = createScene(mirror, aspect);
  const planet = createHeadPlanet(aspect);
  scene.add(planet.object);
  const recorder = createRecorder({ video, sceneCanvas: renderer.domElement, micStream });
  const metrics = createMetrics();

  const rocketView = createRocketMesh();
  scene.add(rocketView.object);
  const rocket = createRocketPhysics();
  const relaunch = () => {
    const { x, y } = randomSpawn(planet.getPad(), aspect);
    rocket.reset(x, y);
    onRelaunch();
  };
  const debugControls = createDebugControls(rocket, aspect, relaunch);
  const handControl = createHandControl(handTracker, rocket, aspect);
  const voice = createVoiceControl(micStream);
  voice.resume();
  const thruster = createThrusterSound(
    new Audio(new URL('./assets/rocket-booster.mp3', import.meta.url)),
  );
  let faceWasVisible = false;

  // crash explosion, off-screen arrow, retry screen
  const explosion = createExplosion();
  scene.add(explosion.object);
  const offscreen = createOffscreenIndicator(aspect);
  scene.add(offscreen.object);
  const explosionSound = createExplosionSound();
  const retryScreen = createRetryScreen({ onRetry: relaunch });
  let lastMode = 'flying';
  let shaking = false; // only touch the page's style when the shake starts or stops

  // landing timer (3 s in the safe zone), progress ring, confetti, victory screen
  const landingTimer = createLandingTimer(3);
  const landingRing = createLandingRing();
  scene.add(landingRing.object);
  const confetti = createConfetti(aspect);
  scene.add(confetti.object);
  const landingSounds = createLandingSounds();
  const victoryScreen = createVictoryScreen({ onPlayAgain: relaunch });
  let flightSeconds = 0; // time from launch until the win

  /** Reset everything that belongs to one attempt (called by relaunch). */
  function onRelaunch() {
    landingTimer.reset();
    flightSeconds = 0;
    confetti.stop();
    victoryScreen.hide();
  }

  // fit the video+canvas inside the window, keeping the video's aspect ratio
  function fit() {
    const w = Math.min(window.innerWidth, window.innerHeight * aspect);
    stage.style.width = `${w}px`;
    stage.style.height = `${w / aspect}px`;
    resize(w, w / aspect);
  }
  fit();
  window.addEventListener('resize', fit);

  function toggleRecording() {
    if (recorder.isRecording()) recorder.stop();
    else recorder.start();
  }
  recBtn.addEventListener('click', toggleRecording);
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'm') planet.togglePalette();
    if (key === 'q') toggleRecording();
    if (key === 'l') {
      // session averages for the README table
      console.table({
        resolution: `${video.videoWidth}x${video.videoHeight}`,
        'camera setting FPS': stream.getVideoTracks()[0]?.getSettings().frameRate,
        ...metrics.summary(),
        recording: recorder.isRecording(),
      });
    }
  });

  overlay.style.display = 'none';

  // --- new camera frame detection ---
  // requestVideoFrameCallback tells us exactly when the camera delivered a frame and
  // (in Chrome) when it was captured, which is what the latency number is based on.
  const useRVFC = 'requestVideoFrameCallback' in video;
  let pendingFrame = false;
  let captureTime = performance.now();
  let lastVideoTime = -1; // fallback for browsers without requestVideoFrameCallback
  if (useRVFC) {
    const onFrame = (now, meta) => {
      pendingFrame = true;
      metrics.cameraFrame(now);
      captureTime = meta.captureTime ?? meta.receiveTime ?? now;
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  }

  let lastFrame = performance.now();
  let lastHud = 0;

  /** One iteration per screen refresh. */
  function loop() {
    requestAnimationFrame(loop);
    const now = performance.now();
    if (now - lastFrame < MIN_FRAME_MS) return; // too soon: skip this refresh
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;

    let newFrame = pendingFrame;
    pendingFrame = false;
    if (!useRVFC && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      captureTime = now;
      newFrame = true;
    }

    if (newFrame) {
      const t0 = performance.now();
      const res = tracker.detect(video, t0);
      metrics.detected(now, performance.now() - t0);
      if (res.faceLandmarks.length) {
        planet.update(res.faceLandmarks[0], res.facialTransformationMatrixes?.[0]?.data);
      } else {
        planet.hide();
      }
    }

    planet.tick(dt);
    if (planet.state.visible) {
      const pad = planet.getPad();
      if (!faceWasVisible) relaunch();
      debugControls.update(dt);
      const tHand = performance.now();
      handControl.update(video, now, dt);
      metrics.stageTime('hand', performance.now() - tHand);
      // suara menimpa thrust dari keyboard; Space tetap jalan sebagai cadangan
      const voiceThrust = voice.update();
      if (voiceThrust > 0.05) rocket.setThrust(voiceThrust);
      rocket.step(dt, pad);
      rocket.collide(pad, planet.state);
      thruster.update(voice.level, rocket.mode === 'flying', dt);
      rocketView.sync(rocket);
      offscreen.update(rocket, dt);
      if (rocket.mode === 'crashed' && lastMode !== 'crashed') {
        explosion.trigger(rocket.state.x, rocket.state.y + 0.04);
        explosionSound.play();
      }
      lastMode = rocket.mode;
      retryScreen.update(rocket.mode, rocket.crashReason, dt);

      // landing timer -> progress ring -> victory
      const inZone = rocket.mode !== 'crashed' && rocket.inSafeZone(pad);
      if (rocket.mode !== 'crashed' && !landingTimer.won) flightSeconds += dt;
      const timerEvent = landingTimer.update(dt, inZone);
      if (timerEvent === 'beep') landingSounds.beep();
      if (timerEvent === 'won') {
        rocket.forceLand();
        confetti.start();
        landingSounds.fanfare();
      }
      const ringProgress = landingTimer.won ? 0 : landingTimer.progress;
      landingRing.update(ringProgress, rocket.state.x, rocket.state.y + 0.06);
      victoryScreen.update(landingTimer.won, flightSeconds, dt);
    } else {
      thruster.update(0, false, dt);
      rocketView.object.visible = false;
      offscreen.hide();
      retryScreen.hide();
      landingRing.hide();
      victoryScreen.hide();
    }
    faceWasVisible = planet.state.visible;

    // the explosion keeps playing even if the face is briefly lost; shake the whole picture
    explosion.update(dt);
    confetti.update(dt);
    const shake = explosion.shake;
    if (shake > 0.01) {
      const dx = (Math.random() * 2 - 1) * shake * 14;
      const dy = (Math.random() * 2 - 1) * shake * 14;
      stage.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      shaking = true;
    } else if (shaking) {
      stage.style.transform = '';
      shaking = false;
    }

    const tRender = performance.now();
    renderer.render(scene, camera);
    metrics.stageTime('render', performance.now() - tRender);
    metrics.frameRendered(now);
    if (newFrame) metrics.frameLatency(performance.now() - captureTime);
    if (recorder.isRecording()) recorder.drawFrame();

    metrics.stageTime('loop', performance.now() - now); // whole frame of work (includes the face model)

    if (now - lastHud > 100) {
      lastHud = now;
      const [fpsLine, latencyLine, stagesLine] = metrics.hudLines();
      const roll = planet.state.visible ? ` · roll ${planet.state.rollDeg.toFixed(0)}°` : '';
      const r = rocket.state;
      hud.textContent =
        `${fpsLine}\n${latencyLine}${roll}${micStream ? '' : ' · NO MIC'}\n${stagesLine}\n` +
        `rocket y ${r.y.toFixed(2)} · vy ${r.vy.toFixed(2)} · ${rocket.mode} · mic ${voice.level.toFixed(2)} · hand ${handControl.seen ? handControl.offset.toFixed(2) : '--'}`;
      const rec = recorder.isRecording();
      recBtn.classList.toggle('recording', rec);
      recBtn.textContent = rec ? `■ Stop ${fmtTime(recorder.elapsed())}` : '● Record';
    }
  }
  loop();
}

$('startBtn').addEventListener('click', () => {
  start().catch((err) => {
    console.error(err);
    statusEl.textContent = `Error: ${err.message}`;
    $('startBtn').disabled = false;
  });
});
