const CACHE='mg-tally-v31';
const ASSETS=['./','./index.html','./styles.css?v=31','./app.js?v=31','./google-sync.mjs?v=31','./pricing.mjs?v=31','./catalog.mjs?v=31','./estimator.mjs?v=31','./quote-tools.js?v=31','./clients.mjs?v=31','./features.js?v=31','./workspace-ui.js?v=31','./checklist-editor.js?v=31','./service-checklists.mjs?v=31','./service-categories.mjs?v=31','./window-services.mjs?v=31','./service-options.js?v=31','./estimate-draft-ui.js?v=31','./estimate-drafts.mjs?v=31','./customer-documents.mjs?v=31','./pdf-export.js?v=31','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=31','./legacy-beds.mjs?v=31','./assets/hummingbird.svg','./quote-rules.mjs?v=31','./quote-settings-ui.js?v=31','./extras-settings-ui.js?v=31','./floor-scope-ui.js?v=31','./room-counter-settings.js?v=31','./total-editor.js?v=31','./icon.png','./manifest.webmanifest'];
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
