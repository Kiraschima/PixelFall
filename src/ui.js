import { label, text, translate } from './language.js?v=2';

export const $ = id => document.getElementById(id);
export const coarse = matchMedia('(pointer: coarse)');
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const quality = () => Number($('quality').value);

const controls = {
  size:       [1, .5, 2.5, .1],
  radius:     [.15, .05, .4, .01],
  strength:   [1, .25, 2.5, .05],
  gravity:    [1.35, 0, 3, .05],
  returnRate: [1, .5, 2, .05],
};
export const params = {};

let timer;
export function notice(key, ms = 3400) {
  clearTimeout(timer);
  $('message').hidden = !key;
  if (!key) return;
  $('message').textContent = text(key);
  if (ms) timer = setTimeout(() => notice(null), ms);
}

function icon(id, name) {
  $(id).querySelector('use').setAttribute('href', '#i-' + name);
}

export function updateBar({ mode, pending, retrying, tracker, paused, loading, count }) {
  for (const id of ['demo', 'webcam', 'upload']) {
    $(id).setAttribute('aria-pressed', mode === id);
  }
  $('webcam').classList.toggle('pending', pending || loading);
  document.body.classList.toggle('paused', paused);
  const hands = mode === 'webcam' && tracker;
  icon('hint', hands || coarse.matches ? 'hand' : 'mouse');
  const narrow = innerWidth <= 760;
  const tip = pending ? (retrying ? 'retrying' : 'starting') : paused ? 'paused' : loading ? 'loading'
    : hands ? (narrow ? 'shortHand' : 'handTip') : narrow ? 'shortTip' : coarse.matches ? 'touch' : 'tip';
  $('tip').textContent = text(tip);
  $('count').textContent = count.toLocaleString(document.documentElement.lang);
  const play = paused ? 'play' : 'pause';
  if (paused) $('fps').textContent = text('paused');
  icon('pause', play);
  label($('pause'), play);
  const full = document.fullscreenElement ? 'exit' : 'full';
  icon('full', full);
  label($('full'), full);
  label($('record'), $('record').classList.contains('live') ? 'stop' : 'record');
}

export function setupUI(app, fallback) {
  const panel = $('panel');
  const guide = $('guide');
  const setPanel = show => {
    panel.hidden = !show;
    $('settings').setAttribute('aria-expanded', show);
  };
  const qualityDefault = fallback || coarse.matches ? '60000' : '240000';
  if (fallback) $('quality').closest('label').hidden = true;
  $('quality').value = qualityDefault;
  $('quality').onchange = app.rebuild;
  for (const [name, [value, min, max, step]] of Object.entries(controls)) {
    const row = document.createElement('div');
    row.innerHTML = `<label for="${name}"><span data-text="${name}"></span><output for="${name}"></output></label>
      <input id="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
    $('sliders').append(row);
    const input = $(name);
    input.oninput = () => {
      const current = params[name] = input.valueAsNumber;
      row.querySelector('output').value = name === 'radius' ? Math.round(current * 100) + '%' : current.toFixed(2);
      app.redraw();
    };
    input.oninput();
  }
  $('defaults').onclick = () => {
    for (const name in controls) {
      $(name).value = controls[name][0];
      $(name).oninput();
    }
    $('quality').value = qualityDefault;
    app.rebuild();
  };
  $('settings').onclick = () => setPanel(panel.hidden);
  $('dismiss').onclick = () => setPanel(false);
  $('help').onclick = () => guide.showModal();
  $('close').onclick = () => guide.close();
  guide.onclick = e => {
    const r = guide.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) guide.close();
  };
  document.addEventListener('pointerdown', e => {
    if (!panel.contains(e.target) && !$('settings').contains(e.target)) setPanel(false);
  });
  translate();
  $('lang').onclick = () => { translate(true); app.refresh(); };
  $('demo').onclick = app.demo;
  $('webcam').onclick = app.camera;
  $('cam-retry').onclick = app.camera;
  $('cam-dismiss').onclick = () => { $('camera-error').hidden = true; };
  $('cam-link').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $('cam-link').textContent = text('copied');
    } catch {
      const link = $('cam-url');
      link.value = location.href;
      link.hidden = false;
      link.select();
    }
  };
  $('upload').onclick = () => $('file').click();
  $('file').onchange = e => {
    app.photo(e.target.files[0]);
    e.target.value = '';
  };
  document.addEventListener('dragover', e => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) $('drop').hidden = false;
  });
  window.addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').hidden = true; });
  window.addEventListener('drop', e => {
    e.preventDefault();
    $('drop').hidden = true;
    app.photo(e.dataTransfer.files[0]);
  });
  $('burst').onclick = app.burst;
  $('reset').onclick = app.reform;
  $('pause').onclick = app.pause;
  $('shot').onclick = app.save;
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notice('screenFail'); }
  };
  document.addEventListener('fullscreenchange', app.refresh);
  const header = document.querySelector('header'), footer = document.querySelector('footer');
  function toggleUI() {
    setPanel(false);
    header.hidden = footer.hidden = !header.hidden;
    notice(header.hidden ? 'hidden' : null, 1800);
  }
  $('field').ondblclick = () => { if (header.hidden) toggleUI(); };
  document.addEventListener('keydown', e => {
    if (guide.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.code === 'Escape') {
      $('camera-error').hidden = true;
      setPanel(false);
      if (header.hidden) toggleUI();
      return;
    }
    if (e.target.matches('input, select, a') || (e.target.matches('button:focus-visible') && e.code === 'Space')) return;
    const run = { Space: app.burst, KeyR: app.reform, KeyP: app.pause,
      KeyS: app.save, KeyV: () => $('record').click(), KeyH: toggleUI, KeyF: $('full').onclick, Slash: $('help').onclick }[e.code];
    if (run) { e.preventDefault(); run(); }
  });
}

export function bindPointer(view, onInput) {
  const field = $('field');
  let previous, active = null, hold, start;
  const point = e => ({ x: (e.clientX - view.x) / view.h, y: (e.clientY - view.y) / view.h });
  field.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    field.setPointerCapture(e.pointerId);
    previous = point(e);
    start = { ...previous, time: performance.now() };
    active = e.pointerId;
    if (e.pointerType === 'touch') {
      onInput({ ...previous, action: 1 });
      hold = setTimeout(() => onInput({ ...previous, action: 2 }), 220);
    } else onInput({ ...previous, action: 2 });
  };
  field.onpointermove = e => {
    if (!e.isPrimary) return;
    const current = point(e);
    const dx = previous ? current.x - previous.x : 0;
    const dy = previous ? current.y - previous.y : 0;
    previous = current;
    if (active !== null) {
      const touch = e.pointerType === 'touch';
      if (touch && Math.hypot(current.x - start.x, current.y - start.y) > .035 && performance.now() - start.time < 220) {
        clearTimeout(hold);
        start.swipe = true;
      }
      const sweep = touch && (start.swipe || performance.now() - start.time < 220);
      onInput({ ...current, dx, dy, action: sweep ? 1 : 2 });
    } else if (e.pointerType !== 'touch' && (dx || dy)) onInput({ ...current, dx, dy, action: 1 });
  };
  field.onpointerup = e => {
    if (active !== e.pointerId) return;
    clearTimeout(hold);
    onInput({ ...point(e), action: start.swipe ? 0 : 3 });
    active = null;
  };
  field.onpointerleave = () => { if (active === null) previous = null; };
  field.onpointercancel = window.onblur = () => {
    clearTimeout(hold);
    active = previous = null;
    onInput(null);
  };
}
