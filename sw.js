const CACHE='mg-tally-v23';
const ASSETS=['./','./index.html','./styles.css?v=23','./app.js?v=23','./pricing.mjs?v=23','./catalog.mjs?v=23','./estimator.mjs?v=23','./quote-tools.js?v=23','./clients.mjs?v=23','./features.js?v=23','./workspace-ui.js?v=23','./checklist-editor.js?v=23','./service-checklists.mjs?v=23','./service-categories.mjs?v=23','./window-services.mjs?v=23','./service-options.js?v=23','./estimate-draft-ui.js?v=23','./estimate-drafts.mjs?v=23','./customer-documents.mjs?v=23','./pdf-export.js?v=23','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=23','./legacy-beds.mjs?v=23','./assets/hummingbird.svg','./quote-rules.mjs?v=23','./quote-settings-ui.js?v=23','./extras-settings-ui.js?v=23','./floor-scope-ui.js?v=23','./room-counter-settings.js?v=23','./total-editor.js?v=23','./icon.png','./manifest.webmanifest'];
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
