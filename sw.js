const CACHE='daily-news-agent-simple-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/manifest.json','/icon.svg'])))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url); if(u.pathname.startsWith('/api/news')) return; e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))});
