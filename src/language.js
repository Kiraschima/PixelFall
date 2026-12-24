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
  retry: ['Try again', 'Повторить'],
  copy: ['Copy link', 'Скопировать ссылку'],
  copied: ['Link copied', 'Ссылка скопирована'],
  retrying: ['Trying the default camera settings…', 'Пробую стандартные настройки камеры…'],
  camTitle: ['Camera unavailable', 'Камера недоступна'],
  camInsecure: ['Open PixelFall over HTTPS or on localhost to use your camera.', 'Открой PixelFall по HTTPS или на localhost для доступа к камере.'],
  camUnsupported: ['This browser does not provide camera access. Copy the link and open it in Chrome, Edge or Safari.', 'Этот браузер не предоставляет доступ к камере. Скопируй ссылку и открой её в Chrome, Edge или Safari.'],
  camDenied: ['Camera access was denied. Allow the camera in your site and system settings. In an in-app browser, copy the link and open it in Chrome, Edge or Safari.', 'Нет разрешения на камеру. Проверь доступ в настройках сайта и системы. Если ты во встроенном браузере, скопируй ссылку и открой её в Chrome, Edge или Safari.'],
  camMissing: ['The browser could not find a camera. Check the connection and the camera switch, then test the camera in another app.', 'Браузер не видит камеру. Проверь подключение и клавишу камеры на ноутбуке. Убедись, что устройство работает в приложении «Камера».'],
  camBusy: ['The camera could not start. Close other apps that use it, check the camera switch and try again.', 'Камера не запустилась. Закрой другие приложения с видеосвязью, проверь переключатель камеры и повтори попытку.'],
  camFormat: ['The camera could not provide a compatible video format. Try a different camera in your browser settings.', 'Камера не поддерживает запрошенный формат. Выбери другую камеру в настройках браузера.'],
  camLost: ['The video stream stopped. Check the camera connection and restart it here.', 'Видеопоток прервался. Проверь подключение камеры и нажми «Повторить».'],
  camTimeout: ['The browser did not start video in time. Check the permission prompt and test the camera in another app.', 'Браузер не запустил видео вовремя. Проверь запрос разрешения и попробуй открыть камеру в другом приложении.'],
  camFail: ['Could not start video. Check your camera in another app and retry.', 'Не удалось запустить видео. Проверь камеру в другом приложении и попробуй ещё раз.'],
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
