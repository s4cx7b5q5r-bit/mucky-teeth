const NAME='mucky-teeth-comparison-v1';
addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(['./','icon.png'].map(path=>new Request(path,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(Promise.all([clients.claim(),caches.delete('mucky-teeth-1')])));
addEventListener('fetch',e=>{
 const u=new URL(e.request.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if(e.request.method!=='GET'||(!font&&u.origin!==location.origin))return;
 e.respondWith(font?savedFirst(e.request):newestFirst(e.request));
});
async function savedFirst(q){
 const c=await caches.open(NAME),old=await c.match(q);if(old)return old;
 const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r;
}
/* newest version if it arrives within four seconds, otherwise the saved copy */
async function newestFirst(q){
 const c=await caches.open(NAME),key=q,old=await c.match(key);
 const live=fetch(q.mode==='navigate'?q.url:q,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
 if(!old)return live.catch(()=>new Response('<meta name=viewport content=width=device-width><h1>Mucky Teeth</h1><p>Open this version online once to play offline.</p><a href="">Retry</a> <a href="./">‹ Versions</a>',{headers:{'Content-Type':'text/html;charset=utf-8'}}));
 live.catch(()=>{});
 const r=await Promise.race([live.catch(()=>null),new Promise(f=>setTimeout(f,4000,null))]);
 return r&&r.ok?r:old;
}
// Cover a first direct visit made before the worker gained control.
addEventListener('activate',e=>e.waitUntil((async()=>{
 const cache=await caches.open(NAME);
 for(const client of await clients.matchAll({type:'window',includeUncontrolled:true})){
  for(const path of ['original.html','updated.html']){
   const url=new URL(path,self.registration.scope).href;
   if(client.url===url&&!await cache.match(url))await cache.add(url).catch(console.warn)
  }
 }
})()));
