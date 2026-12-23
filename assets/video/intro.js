(() => {
  const key = 'djalka.intro.v1';
  try {
    if (sessionStorage.getItem(key)) return;
  } catch { /* Storage can be disabled in private browsing. */ }

  const dialog = document.createElement('dialog');
  dialog.id = 'openingFilm';
  dialog.setAttribute('aria-label', 'Вступительный ролик');
  dialog.innerHTML = `
    <video playsinline preload="auto"></video>
    <div>
      <button type="button" hidden>Смотреть</button>
      <button type="button">Выключить звук</button>
      <button type="button">Пропустить</button>
    </div>`;
  const video = dialog.querySelector('video');
  const [start, sound, skip] = dialog.querySelectorAll('button');
  let timeout;
  function remember() {
    try { sessionStorage.setItem(key, '1'); } catch {}
  }
  function finish() {
    if (!dialog.isConnected) return;
    clearTimeout(timeout);
    video.pause();
    video.removeAttribute('src');
    video.load();
    dialog.remove();
  }
  function watchBuffer() {
    clearTimeout(timeout);
    timeout = setTimeout(finish, 12000);
  }
  async function play(allowMutedRetry = false) {
    watchBuffer();
    try {
      await video.play();
    } catch (error) {
      if (!dialog.isConnected) return;
      if (error.name !== 'NotAllowedError') return finish();
      if (allowMutedRetry) {
        video.muted = true;
        sound.textContent = 'Включить звук';
        return play();
      }
      clearTimeout(timeout);
      start.hidden = false;
    }
  }
  video.onplaying = () => {
    clearTimeout(timeout);
    start.hidden = true;
    remember();
  };
  video.onwaiting = watchBuffer;
  video.onpause = () => {
    if (!video.ended) start.hidden = false;
  };
  video.onended = video.onerror = finish;
  start.onclick = () => play();
  sound.onclick = () => {
    video.muted = !video.muted;
    sound.textContent = video.muted ? 'Включить звук' : 'Выключить звук';
    if (video.paused) play();
  };
  dialog.oncancel = skip.onclick = () => {
    remember();
    finish();
  };
  for (const event of ['keydown', 'keyup']) {
    dialog.addEventListener(event, e => e.stopPropagation());
  }
  document.body.append(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute('open', '');
  video.src = 'assets/video/Djalka_Racing_60s.mp4';
  play(true);
})();
