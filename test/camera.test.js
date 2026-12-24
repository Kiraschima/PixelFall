import test from 'node:test';
import assert from 'node:assert/strict';
import { bounded, cameraProblem, requestCamera, stopStream } from '../src/camera.js';

const failure = name => new DOMException('test', name);

test('denied permission is not retried', async () => {
  const devices = { getUserMedia: () => { throw failure('NotAllowedError'); } };
  await assert.rejects(requestCamera(devices, new AbortController().signal, assert.fail), { name: 'NotAllowedError' });
});

test('one transient device failure retries with unconstrained video and no audio', async () => {
  const options = [];
  const devices = { getUserMedia: opts => {
    options.push(opts);
    if (options.length === 1) throw failure('NotFoundError');
    return 'stream';
  } };
  let retries = 0;
  const stream = await requestCamera(devices, new AbortController().signal, () => retries++, 0);
  assert.equal(stream, 'stream');
  assert.equal(retries, 1);
  assert.equal(options[0].audio, false);
  assert.deepEqual(options[1], { audio: false, video: true });
});

test('an absent device is reported separately from blocked access', async () => {
  let calls = 0;
  const devices = { getUserMedia: () => { calls++; throw failure('NotFoundError'); } };
  await assert.rejects(requestCamera(devices, new AbortController().signal, () => {}, 0), { name: 'NotFoundError' });
  assert.equal(calls, 2);
  assert.equal(cameraProblem(failure('NotFoundError')), 'camMissing');
  assert.equal(cameraProblem(failure('NotAllowedError')), 'camDenied');
  assert.equal(cameraProblem(failure('Disconnected')), 'camLost');
  assert.equal(cameraProblem(failure('NotReadableError')), 'camBusy');
});

test('switching away during retry cancels the second request', async () => {
  const abort = new AbortController();
  let calls = 0;
  const devices = { getUserMedia: () => { calls++; throw failure('NotReadableError'); } };
  await assert.rejects(requestCamera(devices, abort.signal, () => abort.abort(), 1), { name: 'AbortError' });
  assert.equal(calls, 1);
});

for (const mode of ['timeout', 'abort']) {
  test('release a late stream after ' + mode, async () => {
    const abort = new AbortController();
    let deliver, stopped = false;
    const pending = new Promise(resolve => { deliver = resolve; });
    const result = bounded(() => pending, abort.signal, mode === 'timeout' ? 5 : 5000, stopStream);
    await Promise.resolve();
    if (mode === 'abort') abort.abort();
    await assert.rejects(result, { name: mode === 'abort' ? 'AbortError' : 'TimeoutError' });
    deliver({ getTracks: () => [{ stop() { stopped = true; } }] });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stopped, true);
  });
}
