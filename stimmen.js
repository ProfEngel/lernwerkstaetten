'use strict';

(() => {
  const toolbar = document.querySelector('.workshop-voices');
  if (!toolbar) return;
  const audio = toolbar.querySelector('audio');
  const status = toolbar.querySelector('[role="status"]');
  let activeButton = null;

  function stop(message = '') {
    activeButton?.setAttribute('aria-pressed', 'false');
    activeButton = null;
    audio.pause();
    audio.removeAttribute('src');
    status.textContent = message;
  }

  toolbar.querySelectorAll('button[data-src]').forEach(button => {
    button.addEventListener('click', async () => {
      const wasPlaying = activeButton === button;
      stop();
      if (wasPlaying) return;
      document.dispatchEvent(new Event('kids-narration-play'));
      activeButton = button;
      button.setAttribute('aria-pressed', 'true');
      audio.src = button.dataset.src;
      status.textContent = 'Ansage wird geladen …';
      try {
        await audio.play();
        if (activeButton === button) status.textContent = button.dataset.speaker + ' spricht.';
      } catch {
        if (activeButton === button) stop('Ton gerade nicht verfügbar. Du kannst die Ansage nachlesen.');
      }
    });
  });

  audio.addEventListener('ended', () => stop());
  audio.addEventListener('error', () => {
    if (activeButton) stop('Ton gerade nicht verfügbar. Du kannst die Ansage nachlesen.');
  });
  document.addEventListener('click', event => {
    const control = event.target.closest('.workshop-exercises .nav-tab, .grade-pill, .topic-pill, #soundToggleBtn');
    const musicControl = toolbar.dataset.workshop === 'musik' && event.target.closest('main.card button, main.card [onclick], .workshop-audio button, .workshop-audio select');
    if (activeButton && (control || musicControl)) stop();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeButton) stop();
  });
  window.addEventListener('pagehide', () => {
    if (activeButton) stop();
  });
})();
