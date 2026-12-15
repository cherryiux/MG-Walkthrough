const CACHE='mg-tally-v19';
const ASSETS=['./','./index.html','./styles.css?v=19','./app.js?v=19','./pricing.mjs?v=19','./catalog.mjs?v=19','./estimator.mjs?v=19','./quote-tools.js?v=19','./clients.mjs?v=19','./features.js?v=19','./workspace-ui.js?v=19','./checklist-editor.js?v=19','./service-checklists.mjs?v=19','./window-services.mjs?v=19','./service-options.js?v=19','./estimate-draft-ui.js?v=19','./estimate-drafts.mjs?v=19','./customer-documents.mjs?v=19','./pdf-export.js?v=19','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=19','./legacy-beds.mjs?v=19','./assets/hummingbird.svg','./quote-rules.mjs?v=19','./quote-settings-ui.js?v=19','./extras-settings-ui.js?v=19','./floor-scope-ui.js?v=19','./room-counter-settings.js?v=19','./total-editor.js?v=19','./icon.png','./manifest.webmanifest'];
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
