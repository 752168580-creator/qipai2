// 改了任何文件后,把版本号加 1,手机上才会更新
const V='qipai-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(["./", "index.html", "style.css", "core.js", "xiangqi.js", "gomoku.js", "ddz.js", "mahjong.js", "shengji.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('qipai-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
