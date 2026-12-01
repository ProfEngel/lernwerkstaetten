'use strict';

(() => {
  const installButton = document.getElementById('pwa-install');
  const offlineStatus = document.getElementById('pwa-status');
  const alreadyInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let installPrompt;

  function showInstalled() {
    installButton.hidden = true;
    document.getElementById('pwa-installed').hidden = false;
    document.getElementById('pwa-help').hidden = true;
  }

  if (installButton) {
    if (alreadyInstalled) showInstalled();

    window.addEventListener('beforeinstallprompt', event => {
      if (alreadyInstalled) return;
      event.preventDefault();
      installPrompt = event;
      installButton.hidden = false;
    });

    installButton.addEventListener('click', async () => {
      if (!installPrompt) return;
      const prompt = installPrompt;
      installPrompt = null;
      installButton.hidden = true;
      try {
        await prompt.prompt();
      } catch {
        document.getElementById('pwa-help').open = true;
      }
    });

    window.addEventListener('appinstalled', showInstalled);
  }

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(registration => {
      if (!offlineStatus) return;
      function updateStatus() {
        if (registration.active?.state === 'activated' && navigator.serviceWorker.controller?.scriptURL === registration.active.scriptURL) {
          offlineStatus.textContent = 'Offline bereit. Mathe, Lesen, Musik und Sachunterricht sind auf diesem Gerät gespeichert.';
        }
      }
      function watchInstall() {
        const worker = registration.installing || registration.waiting || registration.active;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'redundant' && !registration.active) {
            offlineStatus.textContent = 'Offline-Speichern war gerade nicht möglich. Lade die Seite mit Internetverbindung erneut.';
          }
          updateStatus();
        });
        updateStatus();
      }
      registration.addEventListener('updatefound', watchInstall);
      navigator.serviceWorker.addEventListener('controllerchange', updateStatus);
      watchInstall();
    }).catch(() => {
      if (offlineStatus) offlineStatus.textContent = 'Offline-Speichern war gerade nicht möglich. Lade die Seite mit Internetverbindung erneut.';
    });
  } else if (offlineStatus) {
    offlineStatus.textContent = 'Offline-Speichern ist hier nicht verfügbar. Öffne die Lernwerkstätten in einem aktuellen Browser über HTTPS.';
  }
})();
