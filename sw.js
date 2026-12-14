const CACHE='mg-tally-v18';
const ASSETS=['./','./index.html','./styles.css?v=18','./app.js?v=18','./pricing.mjs?v=18','./catalog.mjs?v=18','./estimator.mjs?v=18','./quote-tools.js?v=18','./clients.mjs?v=18','./features.js?v=18','./workspace-ui.js?v=18','./checklist-editor.js?v=18','./service-checklists.mjs?v=18','./window-services.mjs?v=18','./service-options.js?v=18','./estimate-draft-ui.js?v=18','./estimate-drafts.mjs?v=18','./customer-documents.mjs?v=18','./pdf-export.js?v=18','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=18','./legacy-beds.mjs?v=18','./assets/hummingbird.svg','./quote-rules.mjs?v=18','./quote-settings-ui.js?v=18','./extras-settings-ui.js?v=18','./floor-scope-ui.js?v=18','./room-counter-settings.js?v=18','./icon.png','./manifest.webmanifest'];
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
