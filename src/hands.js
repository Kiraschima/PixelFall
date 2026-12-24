// The tracker is loaded only after getUserMedia succeeds. No frames leave the browser.
const runtime = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export async function loadTracker() {
  const { FilesetResolver, HandLandmarker } = await import(runtime + '/vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks(runtime + '/wasm');
  return HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: model, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: .55,
    minTrackingConfidence: .5,
  });
}

function distance(a, b, aspect) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

export function extendedFingers(points, aspect) {
  const wrist = points[0];
  return [8, 12, 16, 20].filter(tip => {
    const base = distance(points[tip - 2], wrist, aspect);
    return distance(points[tip], wrist, aspect) > 1.15 * base;
  }).length;
}

export class Gesture {
  closed = false;
  votes = 0;
  last = null;

  // Require two consistent detections for a transition. A partial pose is neutral.
  update(points, aspect, now) {
    if (!points || (this.last && now - this.last.time > 280)) {
      this.closed = false;
      this.votes = 0;
      this.last = null;
      if (!points) return null;
    }
    const count = extendedFingers(points, aspect);
    const changed = this.closed ? count >= 3 : count <= 1;
    this.votes = changed ? this.votes + 1 : 0;
    const burst = this.closed && this.votes === 2;
    if (this.votes === 2) {
      this.closed = !this.closed;
      this.votes = 0;
    }
    const palm = [0, 5, 9, 13, 17];
    const mean = axis => palm.reduce((sum, i) => sum + points[i][axis], 0) / palm.length;
    const x = (.5 - mean('x')) * aspect; // camera is mirrored
    const y = mean('y') - .5;
    const prev = this.last;
    const dx = prev ? (x - prev.x) * .68 : 0;
    const dy = prev ? (y - prev.y) * .68 : 0;
    const action = burst ? 3 : this.closed ? 2 : Math.hypot(dx, dy) > .009 ? 1 : 0;
    this.last = { x: prev ? prev.x + dx : x, y: prev ? prev.y + dy : y, time: now };
    return { ...this.last, dx, dy, action };
  }
}
