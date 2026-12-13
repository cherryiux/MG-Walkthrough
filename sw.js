const CACHE='mg-tally-v11';
const ASSETS=['./','./index.html','./styles.css?v=11','./app.js?v=11','./pricing.mjs?v=11','./catalog.mjs?v=11','./estimator.mjs?v=11','./quote-tools.js?v=11','./clients.mjs?v=11','./features.js?v=11','./workspace-ui.js?v=11','./checklist-editor.js?v=11','./service-checklists.mjs?v=11','./window-services.mjs?v=11','./service-options.js?v=11','./estimate-draft-ui.js?v=11','./estimate-drafts.mjs?v=11','./customer-documents.mjs?v=11','./pdf-export.js?v=11','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=11','./legacy-beds.mjs?v=11','./assets/hummingbird.svg','./icon.png','./manifest.webmanifest'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mg-tally-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).then(response=>{
      if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));}
      return response;
    }).catch(()=>caches.match(event.request).then(response=>response||caches.match('./index.html'))));
  }else{
    event.respondWith(caches.match(event.request).then(response=>response||fetch(event.request)));
  }
});
