const CACHE='mg-tally-v21';
const ASSETS=['./','./index.html','./styles.css?v=21','./app.js?v=21','./pricing.mjs?v=21','./catalog.mjs?v=21','./estimator.mjs?v=21','./quote-tools.js?v=21','./clients.mjs?v=21','./features.js?v=21','./workspace-ui.js?v=21','./checklist-editor.js?v=21','./service-checklists.mjs?v=21','./service-categories.mjs?v=21','./window-services.mjs?v=21','./service-options.js?v=21','./estimate-draft-ui.js?v=21','./estimate-drafts.mjs?v=21','./customer-documents.mjs?v=21','./pdf-export.js?v=21','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=21','./legacy-beds.mjs?v=21','./assets/hummingbird.svg','./quote-rules.mjs?v=21','./quote-settings-ui.js?v=21','./extras-settings-ui.js?v=21','./floor-scope-ui.js?v=21','./room-counter-settings.js?v=21','./total-editor.js?v=21','./icon.png','./manifest.webmanifest'];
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
