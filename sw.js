const CACHE='mg-tally-v12';
const ASSETS=['./','./index.html','./styles.css?v=12','./app.js?v=12','./pricing.mjs?v=12','./catalog.mjs?v=12','./estimator.mjs?v=12','./quote-tools.js?v=12','./clients.mjs?v=12','./features.js?v=12','./workspace-ui.js?v=12','./checklist-editor.js?v=12','./service-checklists.mjs?v=12','./window-services.mjs?v=12','./service-options.js?v=12','./estimate-draft-ui.js?v=12','./estimate-drafts.mjs?v=12','./customer-documents.mjs?v=12','./pdf-export.js?v=12','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=12','./legacy-beds.mjs?v=12','./assets/hummingbird.svg','./quote-rules.mjs?v=12','./quote-settings-ui.js?v=12','./icon.png','./manifest.webmanifest'];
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
