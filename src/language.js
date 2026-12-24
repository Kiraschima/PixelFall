const messages = {
  source: ['Image source', 'Источник изображения'],
  canvas: ['Interactive particle field', 'Интерактивное поле частиц'],
  demo: ['Demo', 'Демо'],
  webcam: ['Webcam', 'Камера'],
  upload: ['Upload', 'Фото'],
  drop: ['Drop a photo here', 'Брось фото сюда'],
  help: ['How to play', 'Управление'],
  burst: ['Burst', 'Взрыв'],
  reset: ['Reform', 'Собрать'],
  pause: ['Pause (P)', 'Пауза (P)'],
  play: ['Resume (P)', 'Продолжить (P)'],
  paused: ['Paused', 'Пауза'],
  settings: ['Particle settings', 'Настройки частиц'],
  quality: ['Particle count', 'Число частиц'],
  size: ['Pixel size', 'Размер пикселя'],
  radius: ['Brush radius', 'Радиус кисти'],
  strength: ['Force', 'Сила'],
  gravity: ['Gravity', 'Гравитация'],
  returnRate: ['Return speed', 'Скорость возврата'],
  defaults: ['Restore defaults', 'Сбросить настройки'],
  close: ['Close', 'Закрыть'],
  particles: ['particles', 'частиц'],
  shot: ['Save PNG (S)', 'Сохранить PNG (S)'],
  record: ['Record a 6-second clip (V)', 'Записать 6 секунд видео (V)'],
  stop: ['Stop and save (V)', 'Остановить и сохранить (V)'],
  videoFail: ['Could not record a clip in this browser.', 'Браузер не смог записать видео.'],
  full: ['Fullscreen (F)', 'На весь экран (F)'],
  exit: ['Exit fullscreen (F)', 'Выйти из полноэкранного режима (F)'],
  tip: ['Move to scatter  ·  Hold to attract  ·  Release to burst', 'Проведи, чтобы рассыпать  ·  Зажми, чтобы притянуть  ·  Отпусти для взрыва'],
  touch: ['Swipe to scatter  ·  Hold and release to burst', 'Смахни пиксели или зажми и отпусти для взрыва'],
  handTip: ['Wave to scatter  ·  Make a fist to attract  ·  Open to burst', 'Взмах рассыпает  ·  Кулак притягивает  ·  Ладонь взрывает'],
  shortTip: ['Move to scatter · Hold & release to burst', 'Проведи по фото или зажми и отпусти'],
  shortHand: ['Wave · Make a fist · Open your hand', 'Взмахни рукой · Сожми кулак · Раскрой ладонь'],
  loading: ['Loading hand tracking…', 'Загружаю распознавание рук…'],
  starting: ['Waiting for camera access…', 'Жду доступа к камере…'],
  camFail: ['Camera unavailable. Check your browser permissions.', 'Камера недоступна. Проверь разрешения браузера.'],
  handFail: ['Hand tracking unavailable. Try the mouse or touch controls.', 'Распознавание рук недоступно. Можно управлять мышью или касанием.'],
  picFail: ['Cannot open this file. Try a JPG, PNG or WebP image.', 'Не получилось открыть файл. Попробуй JPG, PNG или WebP.'],
  saveFail: ['Could not save this frame.', 'Не удалось сохранить кадр.'],
  screenFail: ['Fullscreen unavailable here.', 'Полноэкранный режим недоступен.'],
  mouse: ['Mouse & touch', 'Мышь и касания'],
  pointHelp: ['Brush across the picture to knock pixels loose. Hold to pull them into a cluster, then release to send them flying. Drop a photo anywhere to try your own.', 'Проведи по картинке, чтобы сбить пиксели. Зажми кнопку мыши или задержи палец, чтобы собрать частицы. Отпусти для взрыва. Своё фото можно перетащить в окно.'],
  handHelp: ['Show one hand to the camera. Wave to scatter pixels. Close your fist to pull them in, then open your palm to burst. Select Webcam again to turn it off.', 'Покажи одну руку в кадре. Проведи ладонью, чтобы рассыпать пиксели. Сожми кулак, чтобы притянуть их, и раскрой ладонь для взрыва. Нажми «Камера» ещё раз, чтобы выключить её.'],
  shortcuts: ['Shortcuts', 'Клавиши'],
  keys: ['Space — Burst · R — Reform · P — Pause · S — Save PNG · V — Record six seconds · F — Fullscreen · H — Hide controls', 'Пробел — взрыв · R — собрать · P — пауза · S — сохранить PNG · V — записать 6 секунд · F — полный экран · H — скрыть панель'],
  privacy: ['Photos and video stay in your browser. Camera mode downloads MediaPipe and a hand model. Clips capture only the canvas, without audio, when you press Record.', 'Фото и видео остаются в браузере. В режиме камеры загружаются MediaPipe и модель распознавания рук. Запись сохраняет только изображение с эффектом, без звука и только по твоей команде.'],
  hidden: ['Press H or double-click to show controls', 'Нажми H или дважды кликни, чтобы вернуть панель'],
  failed: ['Could not start PixelFall. Reload the page to try again.', 'Не получилось запустить PixelFall. Обнови страницу.'],
  lost: ['Graphics interrupted. Waiting for recovery…', 'Графика недоступна. Жду восстановления…'],
};

const requested = new URLSearchParams(location.search).get('lang');
let ru = (requested || navigator.language).toLowerCase().startsWith('ru');
export const text = key => messages[key][Number(ru)];
export const label = (element, key) => {
  element.title = text(key);
  element.setAttribute('aria-label', text(key));
};
export function translate(toggle = false) {
  if (toggle) ru = !ru;
  document.documentElement.lang = ru ? 'ru' : 'en';
  document.querySelectorAll('[data-text]').forEach(el => el.textContent = text(el.dataset.text));
  document.querySelectorAll('[data-label]').forEach(el => label(el, el.dataset.label));
  const lang = document.getElementById('lang');
  lang.textContent = ru ? 'EN' : 'RU';
  lang.title = ru ? 'English' : 'Русский';
  lang.setAttribute('aria-label', lang.title);
}
