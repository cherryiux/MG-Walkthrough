const CACHE='mg-tally-v27';
const ASSETS=['./','./index.html','./styles.css?v=27','./app.js?v=27','./pricing.mjs?v=27','./catalog.mjs?v=27','./estimator.mjs?v=27','./quote-tools.js?v=27','./clients.mjs?v=27','./features.js?v=27','./workspace-ui.js?v=27','./checklist-editor.js?v=27','./service-checklists.mjs?v=27','./service-categories.mjs?v=27','./window-services.mjs?v=27','./service-options.js?v=27','./estimate-draft-ui.js?v=27','./estimate-drafts.mjs?v=27','./customer-documents.mjs?v=27','./pdf-export.js?v=27','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=27','./legacy-beds.mjs?v=27','./assets/hummingbird.svg','./quote-rules.mjs?v=27','./quote-settings-ui.js?v=27','./extras-settings-ui.js?v=27','./floor-scope-ui.js?v=27','./room-counter-settings.js?v=27','./total-editor.js?v=27','./icon.png','./manifest.webmanifest'];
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
