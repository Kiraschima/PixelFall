import { createParticles } from './particles.js';
import { createCanvasParticles } from './fallback.js';
import { Gesture, loadTracker } from './hands.js';
import { saveFrame, setupRecording } from './capture.js?v=2';
import { $, bindPointer, updateBar, setupUI, params, notice, quality, reduced } from './ui.js?v=2';
import { bounded, cameraProblem, requestCamera, stopStream } from './camera.js';
import { text } from './language.js?v=2';

const canvas = $('field');
const video = $('video');
const sample = new Image();
sample.src = new URL('../assets/betta.png', import.meta.url).href;
const state = {
  mode: 'demo', pending: false, tracker: null, paused: false, loading: false, count: 0,
};
const view = {};
const refresh = () => updateBar(state);
let source = sample, renderer, fallback, gesture, cameraRequest, imageRequest = 0;
let dirty = true, saveNext = false, reset = false, input, hand, lastInput = -Infinity;
let stopRecording;
let lastFrame, lastDetection, lastVideoTime, lastFPS = 0, frames = 0;
let time = 0, ambient = reduced.matches ? 0 : 1, wind = ambient;

function layout() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const dpr = fallback ? 1 : Math.min(devicePixelRatio, 2, 3000 / Math.max(width, height));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const mobile = width <= 760;
  const short = height <= 550;
  const top = short ? 48 : mobile ? 127 : 84;
  const bottom = short ? 56 : mobile ? 160 : 135;
  const fit = Math.max(height * .5, height - top - bottom);
  const h = Math.min(fit, width * (state.mode === 'demo' ? .98 : .96) / view.aspect);
  Object.assign(view, { width, height, h, x: width / 2, y: (height + top - bottom) / 2 });
  dirty = true;
}

function rebuild() {
  if (!renderer) return;
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  view.aspect = w / h;
  view.rows = Math.max(1, Math.round(Math.sqrt(quality() / view.aspect)));
  view.cols = Math.max(1, Math.round(quality() / view.rows));
  state.count = view.rows * view.cols;
  renderer.setGrid(view.cols, view.rows);
  renderer.upload(source);
  layout();
  refresh();
}

function clearHand() {
  hand = null;
  $('target').hidden = true;
}
function showCameraError(error) {
  const reason = cameraProblem(error);
  $('cam-reason').dataset.text = reason;
  $('cam-reason').textContent = text(reason);
  $('cam-code').textContent = error.name || '';
  $('cam-link').textContent = text('copy');
  $('cam-url').hidden = true;
  $('camera-error').hidden = false;
}
function stopCamera() {
  cameraRequest?.abort();
  stopStream(video.srcObject);
  video.srcObject = null;
  state.loading = state.pending = state.retrying = false;
  state.tracker?.close();
  state.tracker = null;
  clearHand();
}
function use(next, mode) {
  $('camera-error').hidden = true;
  stopRecording();
  imageRequest++;
  if (mode !== 'webcam') stopCamera();
  if (source !== next) source.close?.();
  source = next;
  state.mode = mode;
  state.paused = false;
  input = null;
  reset = true;
  ambient = wind = mode === 'demo' && !reduced.matches ? 1 : 0;
  notice(null);
  rebuild();
}
function demo() { use(sample, 'demo'); }

async function photo(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type)) return notice('picFail');
  const id = ++imageRequest;
  try {
    let bitmap = await createImageBitmap(file);
    if (Math.max(bitmap.width, bitmap.height) > 3072) {
      const resize = bitmap.width >= bitmap.height ? { resizeWidth: 3072 } : { resizeHeight: 3072 };
      const smaller = await createImageBitmap(bitmap, resize);
      bitmap.close();
      bitmap = smaller;
    }
    if (id !== imageRequest) { bitmap.close(); return; }
    use(bitmap, 'upload');
  } catch { if (id === imageRequest) notice('picFail'); }
}

async function camera() {
  $('camera-error').hidden = true;
  if (state.mode === 'webcam') return demo();
  if (state.pending) { stopCamera(); refresh(); return; }
  imageRequest++;
  cameraRequest = new AbortController();
  const { signal } = cameraRequest;
  state.pending = true;
  state.retrying = false;
  notice(null);
  refresh();
  let stream;
  try {
    if (!window.isSecureContext) throw new DOMException('HTTPS required', 'InsecureContext');
    stream = await requestCamera(navigator.mediaDevices, signal, () => {
      state.retrying = true;
      refresh();
    });
    if (signal.aborted) return stopStream(stream);
    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') throw new DOMException('Stream ended', 'Disconnected');
    track.addEventListener('ended', () => {
      if (state.mode === 'webcam') demo();
      else { stopCamera(); refresh(); }
      showCameraError({ name: 'Disconnected' });
    }, { once: true, signal });
    video.srcObject = stream;
    video.muted = true;
    await bounded(() => video.play(), signal, 8000);
    if (signal.aborted) return stopStream(stream);
    if (!video.videoWidth || !video.videoHeight) throw new DOMException('No frame', 'NotReadableError');
    state.pending = false;
    state.loading = true;
    lastVideoTime = -1;
    lastDetection = -Infinity;
    gesture = new Gesture();
    use(video, 'webcam');
  } catch (error) {
    stopStream(stream);
    if (signal.aborted) return;
    if (state.mode === 'webcam') demo();
    else { stopCamera(); refresh(); }
    showCameraError(error);
    return;
  }
  try {
    const tracker = await loadTracker();
    if (signal.aborted) { tracker.close(); return; }
    state.tracker = tracker;
  } catch (error) {
    if (signal.aborted) return;
    console.warn('Hand tracking unavailable', error);
    notice('handFail', 6000);
  }
  state.loading = false;
  refresh();
}

function track(now) {
  if (!state.tracker || now - lastDetection < 50) return;
  lastDetection = now;
  try {
    const result = state.tracker.detectForVideo(video, now);
    hand = gesture.update(result.landmarks[0], view.aspect, now);
    if (!hand) return clearHand();
    const marker = $('target');
    marker.hidden = false;
    marker.classList.toggle('closed', hand.action === 2);
    marker.style.left = view.x + hand.x * view.h + 'px';
    marker.style.top = view.y + hand.y * view.h + 'px';
  } catch (error) {
    console.warn('Hand tracking stopped', error);
    state.tracker.close();
    state.tracker = null;
    clearHand();
    notice('handFail');
    refresh();
  }
}

function pause() {
  stopRecording();
  state.paused = !state.paused;
  input = null;
  clearHand();
  refresh();
}

function burst() {
  input = { x: 0, y: 0, action: 4 };
  state.paused = false;
  lastInput = performance.now();
  wind = 0;
  refresh();
}
function reform() {
  input = null;
  clearHand();
  reset = dirty = true;
  ambient = wind = 0;
}
function render(now) {
  requestAnimationFrame(render);
  const dt = state.paused ? 0 : Math.min((now - (lastFrame ?? now)) * .001, .04);
  lastFrame = now;
  if (document.hidden || (state.paused && !dirty && !saveNext)) return;
  dirty = false;
  time += dt;
  if (!state.paused && state.mode === 'webcam' && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    if (video.videoWidth / video.videoHeight !== view.aspect) rebuild();
    else renderer.upload(video);
    track(now);
  }
  const pointerBusy = input || now - lastInput < 200;
  const current = !state.paused && (input || (!pointerBusy && hand && now - hand.time < 180 && hand));
  if (current?.action && Math.abs(current.y) < .57 && Math.abs(current.x) < view.aspect * .55) wind = 0;
  ambient = reduced.matches ? 0 : Math.max(wind, ambient - dt * 2);
  renderer.draw(view, params, {
    dt, time, ambient, reset, demo: state.mode === 'demo', mirrored: state.mode === 'webcam',
    action: current?.action || 0, x: current?.x || 0, y: current?.y || 0,
    dx: current?.dx || 0, dy: current?.dy || 0,
  });
  reset = false;
  if (input?.action !== 2) input = null;
  if (hand && hand.action !== 2) hand.action = 0;
  if (saveNext) { saveFrame(canvas); saveNext = false; }
  frames++;
  if (!state.paused && now - lastFPS > 600) {
    $('fps').textContent = Math.round(frames * 1000 / (now - lastFPS)) + ' FPS';
    frames = 0;
    lastFPS = now;
  }
}

async function start() {
  await sample.decode();
  renderer = createParticles(canvas);
  fallback = !renderer;
  if (fallback) renderer = createCanvasParticles(canvas);
  stopRecording = setupRecording(canvas, () => { if (state.paused) pause(); });
  setupUI({
    demo, camera, photo, burst, reform, pause, rebuild, refresh,
    redraw: () => { dirty = true; }, save: () => { saveNext = true; },
  }, fallback);
  rebuild();
  bindPointer(view, event => {
    if (state.paused) return;
    if (event?.action === 1 && input?.action === 1) {
      event.dx = (event.dx || 0) + (input.dx || 0);
      event.dy = (event.dy || 0) + (input.dy || 0);
    }
    if (input?.action === 4 || (input?.action === 3 && event?.action === 1)) return;
    input = event;
    lastInput = performance.now();
  });
  window.addEventListener('resize', () => { layout(); refresh(); });
  window.addEventListener('pagehide', () => {
    if (state.mode === 'webcam' || state.pending) demo();
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); notice('lost', 0); });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = createParticles(canvas);
    rebuild();
    notice(null);
  });
  lastFPS = performance.now();
  requestAnimationFrame(render);
}

start().catch(error => { console.error(error); notice('failed', 0); });
