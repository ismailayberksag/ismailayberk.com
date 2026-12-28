const preferenceKey = 'game-music:enabled';
const volumeKey = 'game-music:volume';
const positionKey = 'game-music:position';

function read(key: string, session = false) {
  try { return (session ? sessionStorage : localStorage).getItem(key); }
  catch { return null; }
}
function write(key: string, value: string, session = false) {
  try { (session ? sessionStorage : localStorage).setItem(key, value); }
  catch { /* The controls still work for the current page. */ }
}

const controls = document.querySelector<HTMLDetailsElement>('[data-game-music]');
if (controls) {
  const menu = controls.querySelector<HTMLElement>('summary')!;
  const audio = controls.querySelector<HTMLAudioElement>('audio')!;
  const toggle = controls.querySelector<HTMLButtonElement>('[data-game-music-toggle]')!;
  const slider = controls.querySelector<HTMLInputElement>('[data-game-music-volume]')!;
  const level = controls.querySelector<HTMLOutputElement>('[data-game-music-level]')!;
  const status = controls.querySelector<HTMLElement>('[data-game-music-status]')!;

  function setVolume(value: number) {
    const volume = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 25;
    slider.value = String(volume);
    audio.volume = volume / 100;
    level.value = slider.value + '%';
    slider.setAttribute('aria-valuetext', level.value);
  }
  function updateToggle() {
    toggle.setAttribute('aria-pressed', String(!audio.paused));
    toggle.textContent = audio.paused ? 'Müziği aç' : 'Müziği kapat';
    controls.toggleAttribute('data-playing', !audio.paused);
  }
  function savePosition() {
    if (audio.readyState > 0) write(positionKey, String(audio.currentTime), true);
  }
  async function play(userRequested: boolean) {
    if (!audio.hasAttribute('src')) {
      const position = Number(read(positionKey, true));
      if (position > 0) {
        audio.addEventListener('loadedmetadata', () => {
          if (position < audio.duration) audio.currentTime = position;
        }, { once: true });
      }
      audio.src = audio.dataset.gameMusicSource!;
    }
    try {
      await audio.play();
    } catch (error) {
      if (userRequested && !(error instanceof DOMException && error.name === 'AbortError')) {
        write(preferenceKey, 'false');
        status.textContent = 'Müzik şu anda oynatılamıyor.';
        status.hidden = false;
      }
    }
  }

  document.addEventListener('click', event => {
    if (controls.open && event.target instanceof Node && !controls.contains(event.target)) controls.open = false;
  });
  controls.addEventListener('keydown', event => {
    if (controls.open && event.key === 'Escape') {
      controls.open = false;
      menu.focus();
    }
  });
  audio.addEventListener('play', updateToggle);
  audio.addEventListener('pause', updateToggle);
  slider.addEventListener('input', () => {
    setVolume(slider.valueAsNumber);
    write(volumeKey, slider.value);
  });
  toggle.addEventListener('click', () => {
    status.hidden = true;
    if (audio.paused) {
      write(preferenceKey, 'true');
      void play(true);
    } else {
      write(preferenceKey, 'false');
      savePosition();
      audio.pause();
    }
  });
  function restoreSettings() {
    setVolume(Number(read(volumeKey) ?? 25));
    if (read(preferenceKey) === 'true' && document.visibilityState === 'visible') void play(false);
  }
  restoreSettings();
  if (document.visibilityState === 'hidden') {
    const restoreWhenVisible = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', restoreWhenVisible);
      restoreSettings();
    };
    document.addEventListener('visibilitychange', restoreWhenVisible);
  }
  window.addEventListener('pagehide', () => {
    savePosition();
    audio.pause();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const position = Number(read(positionKey, true));
    if (audio.readyState > 0 && position >= 0 && position < audio.duration) audio.currentTime = position;
    restoreSettings();
  });
}
