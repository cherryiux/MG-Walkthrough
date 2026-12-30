const CACHE='mg-tally-v26';
const ASSETS=['./','./index.html','./styles.css?v=26','./app.js?v=26','./pricing.mjs?v=26','./catalog.mjs?v=26','./estimator.mjs?v=26','./quote-tools.js?v=26','./clients.mjs?v=26','./features.js?v=26','./workspace-ui.js?v=26','./checklist-editor.js?v=26','./service-checklists.mjs?v=26','./service-categories.mjs?v=26','./window-services.mjs?v=26','./service-options.js?v=26','./estimate-draft-ui.js?v=26','./estimate-drafts.mjs?v=26','./customer-documents.mjs?v=26','./pdf-export.js?v=26','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=26','./legacy-beds.mjs?v=26','./assets/hummingbird.svg','./quote-rules.mjs?v=26','./quote-settings-ui.js?v=26','./extras-settings-ui.js?v=26','./floor-scope-ui.js?v=26','./room-counter-settings.js?v=26','./total-editor.js?v=26','./icon.png','./manifest.webmanifest'];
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
