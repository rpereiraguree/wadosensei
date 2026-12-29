// Funciona sem rede, na versão nova e na anterior (atual.html).
const CACHE='wadonova-v12';
const SHELL=['./','index.html','nova.css','nova.js','logic.js','store.js','xlsx.js','atual.html','pele.css','app.js','seed.js','foto.jpg','foto-flex.jpg','archivo.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&/^wado(nova|sensei)-/.test(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const guarda=(req,res)=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c))}return res};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>guarda(e.request,res))));return}
  if(u.origin===location.origin&&u.href.startsWith(self.registration.scope))e.respondWith(fetch(new Request(e.request.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>guarda(e.request,res)).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
