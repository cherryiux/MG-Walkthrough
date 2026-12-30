const CACHE='mg-tally-v32';
const ASSETS=['./','./index.html','./styles.css?v=32','./app.js?v=32','./google-sync.mjs?v=32','./pricing.mjs?v=32','./catalog.mjs?v=32','./estimator.mjs?v=32','./quote-tools.js?v=32','./clients.mjs?v=32','./features.js?v=32','./workspace-ui.js?v=32','./checklist-editor.js?v=32','./service-checklists.mjs?v=32','./service-categories.mjs?v=32','./window-services.mjs?v=32','./service-options.js?v=32','./estimate-draft-ui.js?v=32','./estimate-drafts.mjs?v=32','./customer-documents.mjs?v=32','./pdf-export.js?v=32','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=32','./legacy-beds.mjs?v=32','./assets/hummingbird.svg','./quote-rules.mjs?v=32','./quote-settings-ui.js?v=32','./extras-settings-ui.js?v=32','./floor-scope-ui.js?v=32','./room-counter-settings.js?v=32','./total-editor.js?v=32','./icon.png','./manifest.webmanifest'];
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
