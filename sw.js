const NAME='mucky-teeth-main-v2',VOICE='voice-uk-1.bin';
const local=path=>new URL(path,self.registration.scope).href;
async function valid(r,path){
 if(!r?.ok||r.status!==200)return false;
 if(path===VOICE){
  const bytes=await r.clone().arrayBuffer();
  if(bytes.byteLength!==691262)return false;
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')==='08f03c094ab6b74368b54a803a15754940cbdf774a48e9d1a561164441cca584'
 }
 if(path==='./'){
  const html=await r.clone().text();
  return html.includes('id="ver"')&&html.includes('</html>')&&html.includes('Mucky Teeth')
 }
 return true
}
async function download(c,path){
 const control=new AbortController(),timer=setTimeout(()=>control.abort(),12000);
 try{
  const r=await fetch(local(path),{cache:'reload',signal:control.signal});
  if(!await valid(r,path))throw Error('Incomplete download');
  await c.put(local(path),r.clone()).catch(()=>{});
  return r
 }finally{clearTimeout(timer)}
}
async function get(c,path){
 const old=await c.match(local(path));
 if(old&&await valid(old,path))return old;
 return download(c,path)
}
addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(NAME);
 await Promise.all([get(c,VOICE).catch(()=>{}),get(c,'baloo.woff').catch(()=>{}),get(c,'icon.png'),download(c,'./')]);
 await self.skipWaiting()
})()));
addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||!u.href.startsWith(self.registration.scope)||u.searchParams.has('fresh'))return;
 if(q.mode==='navigate'&&[local('./'),local('index.html')].includes(u.origin+u.pathname)){
  const task=caches.open(NAME).then(async c=>{
   const old=await c.match(local('./'));
   if(u.searchParams.has('verified')&&old)return {response:old};
   const live=download(c,'./');
   if(!old)return {response:await live};
   const done=live.catch(()=>old);
   return {response:Promise.race([done,new Promise(ok=>setTimeout(()=>ok(old),4000))]),done}
  });
  e.waitUntil(task.then(t=>t.done).catch(()=>{}));e.respondWith(task.then(t=>t.response));return
 }
 const path=[VOICE,'icon.png','baloo.woff'].find(p=>local(p)===u.href);
 if(path)e.respondWith(caches.open(NAME).then(c=>get(c,path)))
});
