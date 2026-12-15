const CACHE='mg-tally-v20';
const ASSETS=['./','./index.html','./styles.css?v=20','./app.js?v=20','./pricing.mjs?v=20','./catalog.mjs?v=20','./estimator.mjs?v=20','./quote-tools.js?v=20','./clients.mjs?v=20','./features.js?v=20','./workspace-ui.js?v=20','./checklist-editor.js?v=20','./service-checklists.mjs?v=20','./window-services.mjs?v=20','./service-options.js?v=20','./estimate-draft-ui.js?v=20','./estimate-drafts.mjs?v=20','./customer-documents.mjs?v=20','./pdf-export.js?v=20','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=20','./legacy-beds.mjs?v=20','./assets/hummingbird.svg','./quote-rules.mjs?v=20','./quote-settings-ui.js?v=20','./extras-settings-ui.js?v=20','./floor-scope-ui.js?v=20','./room-counter-settings.js?v=20','./total-editor.js?v=20','./icon.png','./manifest.webmanifest'];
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
