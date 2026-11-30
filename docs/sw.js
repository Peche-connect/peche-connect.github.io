// Service worker de Pêche Connect (site et appli d'écran d'accueil).
// Rôle unique : afficher les notifications envoyées par le serveur (Firebase Cloud Messaging)
// et ouvrir le bon écran quand on touche la notification. Aucun cache : le site reste toujours à jour.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { notification: { body: e.data ? e.data.text() : '' } }; }
  const n = m.notification || {};
  const d = m.data || {};
  // Sur iPhone, chaque message reçu DOIT afficher une notification (sinon Apple coupe l'abonnement)
  e.waitUntil(self.registration.showNotification(n.title || 'Pêche Connect', {
    body: n.body || '',
    icon: '/icones/icon-192.png',
    badge: '/icones/icon-192.png',
    tag: d.tag || undefined,
    data: { lien: d.lien || '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const lien = new URL((e.notification.data && e.notification.data.lien) || '/', self.location.origin);
  if (lien.origin !== self.location.origin) return; // jamais d'autre site
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const f of fenetres) { if ('focus' in f) { await f.focus(); if ('navigate' in f) await f.navigate(lien.href); return; } }
    await self.clients.openWindow(lien.href);
  })());
});
