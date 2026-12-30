// sw.js  only for the pop-ups ("... is online"). It keeps no pages, so nobody ever gets an old version from it
const LABEL = { buo: 'Buo!', tahanan: 'Tahanan', akin: 'Akin!', tamis: 'Tamis!', biyahe: 'Biyahe!', cards: 'Isa!', karera: 'Karera!' };
const mine = async () => { try { const r = await (await caches.open('bell')).match('me'); return r ? await r.json() : {}; } catch (e) { return {}; } };   // the names and the link never leave this phone
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch (x) {} const m = await mine(), g = LABEL[d.g], h = new Date().getHours();
  if (d.g === 'chat') return registration.showNotification('New message', { body: 'Tap to read it.', icon: 'logo192.png?2', badge: 'badge.png?1', tag: 'chat', data: 'chat', renotify: h >= 7 && h < 23, silent: h < 7 || h >= 23 });   // never who wrote or what: others may see this screen
  await registration.showNotification((m.you || 'Your other player') + ' is online', { body: g ? `Playing ${g} Tap to join.` : 'Tap to play together.', icon: 'logo192.png?2', badge: 'badge.png?1', tag: 'online', renotify: h >= 7 && h < 23, silent: h < 7 || h >= 23 });   // at night it comes without a sound
})()));
addEventListener('notificationclick', e => { e.notification.close(); if (e.notification.data === 'chat') return e.waitUntil((async () => { const m = await mine(), L = await clients.matchAll({ type: 'window', includeUncontrolled: true }), c = L.find(c => c.url.includes('chat.html')); if (c && c.focus) return c.focus(); return clients.openWindow('./chat.html' + (m.link ? '#' + m.link : '')); })()); e.waitUntil((async () => { for (const c of await clients.matchAll({ type: 'window', includeUncontrolled: true })) if (c.focus) return c.focus(); const m = await mine(); return clients.openWindow('./' + (m.link ? '#' + m.link : '')); })()); });
