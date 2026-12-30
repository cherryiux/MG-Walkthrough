const CACHE='mg-tally-v28';
const ASSETS=['./','./index.html','./styles.css?v=28','./app.js?v=28','./pricing.mjs?v=28','./catalog.mjs?v=28','./estimator.mjs?v=28','./quote-tools.js?v=28','./clients.mjs?v=28','./features.js?v=28','./workspace-ui.js?v=28','./checklist-editor.js?v=28','./service-checklists.mjs?v=28','./service-categories.mjs?v=28','./window-services.mjs?v=28','./service-options.js?v=28','./estimate-draft-ui.js?v=28','./estimate-drafts.mjs?v=28','./customer-documents.mjs?v=28','./pdf-export.js?v=28','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=28','./legacy-beds.mjs?v=28','./assets/hummingbird.svg','./quote-rules.mjs?v=28','./quote-settings-ui.js?v=28','./extras-settings-ui.js?v=28','./floor-scope-ui.js?v=28','./room-counter-settings.js?v=28','./total-editor.js?v=28','./icon.png','./manifest.webmanifest'];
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
