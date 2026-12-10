// Service worker minimo: rende il pannello installabile ("Aggiungi a schermata Home").
// Non salva niente in cache: i dati del pannello arrivano sempre freschi dal server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
