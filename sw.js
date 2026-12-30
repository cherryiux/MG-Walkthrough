const CACHE='mg-tally-v30';
const ASSETS=['./','./index.html','./styles.css?v=30','./app.js?v=30','./pricing.mjs?v=30','./catalog.mjs?v=30','./estimator.mjs?v=30','./quote-tools.js?v=30','./clients.mjs?v=30','./features.js?v=30','./workspace-ui.js?v=30','./checklist-editor.js?v=30','./service-checklists.mjs?v=30','./service-categories.mjs?v=30','./window-services.mjs?v=30','./service-options.js?v=30','./estimate-draft-ui.js?v=30','./estimate-drafts.mjs?v=30','./customer-documents.mjs?v=30','./pdf-export.js?v=30','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=30','./legacy-beds.mjs?v=30','./assets/hummingbird.svg','./quote-rules.mjs?v=30','./quote-settings-ui.js?v=30','./extras-settings-ui.js?v=30','./floor-scope-ui.js?v=30','./room-counter-settings.js?v=30','./total-editor.js?v=30','./icon.png','./manifest.webmanifest'];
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
