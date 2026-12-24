// A failed device is different from denied permission. Never repeat a denial.
const transient = new Set([
  'NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError', 'ConstraintNotSatisfiedError',
  'NotReadableError', 'TrackStartError', 'AbortError',
]);

export function cameraProblem(error) {
  switch (error?.name) {
    case 'InsecureContext': return 'camInsecure';
    case 'Unsupported': return 'camUnsupported';
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError': return 'camDenied';
    case 'NotFoundError':
    case 'DevicesNotFoundError': return 'camMissing';
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError': return 'camFormat';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError': return 'camBusy';
    case 'TimeoutError': return 'camTimeout';
    case 'Disconnected': return 'camLost';
    default: return 'camFail';
  }
}

export function stopStream(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

// getUserMedia can stay pending indefinitely. A permission response may arrive
// after cancellation, in which case we must immediately release the new stream.
export function bounded(operation, signal, ms, discard) {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback, result) => {
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      callback(result);
    };
    const cancel = () => finish(reject, signal.reason);
    const timer = setTimeout(() => finish(reject, new DOMException('Camera timeout', 'TimeoutError')), ms);
    signal.addEventListener('abort', cancel, { once: true });
    Promise.resolve().then(() => {
      signal.throwIfAborted();
      return operation();
    }).then(value => {
      if (settled) discard?.(value);
      else finish(resolve, value);
    }, error => { if (!settled) finish(reject, error); });
  });
}

export async function requestCamera(devices, signal, onRetry, delay = 1100) {
  if (!devices?.getUserMedia) throw new DOMException('No capture API', 'Unsupported');
  const get = video => bounded(() => devices.getUserMedia({ audio: false, video }), signal, 18000, stopStream);
  try {
    return await get({ facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } });
  } catch (error) {
    if (signal.aborted || !transient.has(error.name)) throw error;
    onRetry();
    // Some cameras briefly vanish during initialization or reject HD settings.
    await new Promise(resolve => setTimeout(resolve, delay));
    signal.throwIfAborted();
    return get(true);
  }
}
