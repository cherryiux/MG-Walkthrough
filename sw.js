const CACHE='mg-tally-v17';
const ASSETS=['./','./index.html','./styles.css?v=17','./app.js?v=17','./pricing.mjs?v=17','./catalog.mjs?v=17','./estimator.mjs?v=17','./quote-tools.js?v=17','./clients.mjs?v=17','./features.js?v=17','./workspace-ui.js?v=17','./checklist-editor.js?v=17','./service-checklists.mjs?v=17','./window-services.mjs?v=17','./service-options.js?v=17','./estimate-draft-ui.js?v=17','./estimate-drafts.mjs?v=17','./customer-documents.mjs?v=17','./pdf-export.js?v=17','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=17','./legacy-beds.mjs?v=17','./assets/hummingbird.svg','./quote-rules.mjs?v=17','./quote-settings-ui.js?v=17','./extras-settings-ui.js?v=17','./floor-scope-ui.js?v=17','./room-counter-settings.js?v=17','./icon.png','./manifest.webmanifest'];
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
