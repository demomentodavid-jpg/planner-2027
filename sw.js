// Generado por tools/build-sw.mjs. No editar a mano.
const C='planner-2027-474f1a2b7187',F=["./","css/app.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","index.html","js/app.js","js/logic.js","js/main.js","js/select.js","js/state.js","js/store.js","js/util.js","js/views/calendar.js","js/views/events.js","js/views/gym.js","js/views/money.js","js/views/settings.js","js/views/study.js","js/views/today.js","manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('planner-2027-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
