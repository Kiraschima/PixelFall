import { $, notice } from './ui.js?v=2';
import { label } from './language.js?v=2';

function download(blob, extension) {
  const link = document.createElement('a');
  link.download = 'PixelFall-' + Date.now() + '.' + extension;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

// Called in the same frame as the GL draw, before the back buffer is discarded.
export function saveFrame(canvas) {
  canvas.toBlob(blob => blob ? download(blob, 'png') : notice('saveFail'));
}

export function setupRecording(canvas, resume) {
  const button = $('record');
  const timer = $('timer');
  const formats = ['video/webm;codecs=vp8', 'video/mp4', 'video/webm'];
  const mimeType = window.MediaRecorder && canvas.captureStream &&
    formats.find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) {
    button.hidden = true;
    return () => {};
  }

  let recorder, stream, deadline, counter;
  function show(live) {
    button.classList.toggle('live', live);
    button.querySelector('use').setAttribute('href', live ? '#i-stop' : '#i-record');
    label(button, live ? 'stop' : 'record');
    timer.hidden = !live;
  }
  function finish() {
    clearInterval(counter);
    clearTimeout(deadline);
    stream?.getTracks().forEach(t => t.stop());
    stream = recorder = null;
    show(false);
    button.disabled = false;
  }
  function stop() {
    if (recorder?.state === 'recording') {
      button.disabled = true;
      recorder.stop();
    }
  }
  button.onclick = () => {
    if (recorder) return stop();
    try {
      resume();
      const chunks = [];
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8000000 });
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onstop = () => {
        finish();
        if (!chunks.length) return notice('videoFail');
        download(new Blob(chunks, { type: mimeType }), mimeType.includes('mp4') ? 'mp4' : 'webm');
      };
      recorder.onerror = () => { notice('videoFail'); stop(); };
      recorder.start();
      show(true);
      const end = performance.now() + 6000;
      const tick = () => timer.textContent = 'REC  0:0' + Math.max(0, Math.ceil((end - performance.now()) / 1000));
      tick();
      counter = setInterval(tick, 200);
      deadline = setTimeout(stop, 6000);
    } catch {
      finish();
      notice('videoFail');
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return stop;
}
