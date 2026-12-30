const CACHE='mg-tally-v29';
const ASSETS=['./','./index.html','./styles.css?v=29','./app.js?v=29','./pricing.mjs?v=29','./catalog.mjs?v=29','./estimator.mjs?v=29','./quote-tools.js?v=29','./clients.mjs?v=29','./features.js?v=29','./workspace-ui.js?v=29','./checklist-editor.js?v=29','./service-checklists.mjs?v=29','./service-categories.mjs?v=29','./window-services.mjs?v=29','./service-options.js?v=29','./estimate-draft-ui.js?v=29','./estimate-drafts.mjs?v=29','./customer-documents.mjs?v=29','./pdf-export.js?v=29','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=29','./legacy-beds.mjs?v=29','./assets/hummingbird.svg','./quote-rules.mjs?v=29','./quote-settings-ui.js?v=29','./extras-settings-ui.js?v=29','./floor-scope-ui.js?v=29','./room-counter-settings.js?v=29','./total-editor.js?v=29','./icon.png','./manifest.webmanifest'];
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
