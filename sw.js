const CACHE='mg-tally-v14';
const ASSETS=['./','./index.html','./styles.css?v=14','./app.js?v=14','./pricing.mjs?v=14','./catalog.mjs?v=14','./estimator.mjs?v=14','./quote-tools.js?v=14','./clients.mjs?v=14','./features.js?v=14','./workspace-ui.js?v=14','./checklist-editor.js?v=14','./service-checklists.mjs?v=14','./window-services.mjs?v=14','./service-options.js?v=14','./estimate-draft-ui.js?v=14','./estimate-drafts.mjs?v=14','./customer-documents.mjs?v=14','./pdf-export.js?v=14','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=14','./legacy-beds.mjs?v=14','./assets/hummingbird.svg','./quote-rules.mjs?v=14','./quote-settings-ui.js?v=14','./icon.png','./manifest.webmanifest'];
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
