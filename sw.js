// Wadiestock service worker: يتيح فتح التطبيق وخريطة التتبع بدون إنترنت
const V='ws-v85',T='ws-tiles',OWN=['./','index.html','order.html','config.js','manifest.webmanifest','order.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/logo-mark.png'];
const FBJS=['app','auth','firestore'].map(n=>'https://www.gstatic.com/firebasejs/10.14.1/firebase-'+n+'-compat.js');
const EXT=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all([...OWN,...FBJS].map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==T).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function trim(c,max){const k=await c.keys();if(k.length>max)await Promise.all(k.slice(0,k.length-max).map(x=>c.delete(x)))}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    // ملفات التطبيق: الشبكة أولًا (لتصل التحديثات) ثم النسخة المحفوظة عند انقطاع الاتصال
    e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match(u.pathname.endsWith('order.html')?'order.html':'index.html'):Response.error()))));
  }else if(EXT.includes(u.hostname)){
    // مكتبات Firebase والخطوط: النسخة المحفوظة أولًا لأن روابطها ثابتة الإصدار
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res}).catch(()=>Response.error())));
  }else if(u.hostname==='tile.openstreetmap.org'){
    // بلاط الخريطة: المحفوظ أولًا (تظهر المناطق التي سبق تصفحها بدون إنترنت) مع تحديث خلفي، وحد أقصى 800 بلاطة
    e.respondWith(caches.open(T).then(c=>c.match(r).then(m=>{const n=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){c.put(r,res.clone());trim(c,800)}return res}).catch(()=>m||Response.error());return m||n})));
  }
});
