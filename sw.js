const NAME='mucky-teeth-main-v2',VOICE='voice-uk-1.bin';
addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(async c=>{await c.addAll(['./','icon.png'].map(path=>new Request(path,{cache:'reload'})));if(!await c.match(VOICE))await c.add(VOICE).catch(()=>{})}).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(Promise.all([clients.claim(),caches.delete('mucky-teeth-comparison-v1'),caches.delete('mucky-teeth-1')])));
addEventListener('fetch',e=>{
 const u=new URL(e.request.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname),
  voice=/voice-\w+-\d+\.bin$/.test(u.pathname);
 if(e.request.method!=='GET'||(!font&&u.origin!==location.origin))return;
 // A requested refresh goes straight to the internet.
 if(u.searchParams.has('fresh'))return;
 // The narrator file never changes under the same name, so the saved copy is always right.
 e.respondWith(font||voice?savedFirst(e.request):newestFirst(e.request));
});
async function savedFirst(q){
 const c=await caches.open(NAME),old=await c.match(q);if(old)return old;
 const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r;
}
/* newest version if it arrives within four seconds, otherwise the saved copy */
async function newestFirst(q){
 const c=await caches.open(NAME),key=q.mode==='navigate'?'./':q,old=await c.match(key);
 const live=fetch(q.mode==='navigate'?q.url:q,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
 if(!old)return live;
 live.catch(()=>{});
 const r=await Promise.race([live.catch(()=>null),new Promise(f=>setTimeout(f,4000,null))]);
 return r&&r.ok?r:old;
}
