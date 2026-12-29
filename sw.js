// V4 deliberadamente não armazena páginas autenticadas em cache.
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
