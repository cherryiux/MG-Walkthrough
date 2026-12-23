const CACHE='mg-tally-v24';
const ASSETS=['./','./index.html','./styles.css?v=24','./app.js?v=24','./pricing.mjs?v=24','./catalog.mjs?v=24','./estimator.mjs?v=24','./quote-tools.js?v=24','./clients.mjs?v=24','./features.js?v=24','./workspace-ui.js?v=24','./checklist-editor.js?v=24','./service-checklists.mjs?v=24','./service-categories.mjs?v=24','./window-services.mjs?v=24','./service-options.js?v=24','./estimate-draft-ui.js?v=24','./estimate-drafts.mjs?v=24','./customer-documents.mjs?v=24','./pdf-export.js?v=24','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=24','./legacy-beds.mjs?v=24','./assets/hummingbird.svg','./quote-rules.mjs?v=24','./quote-settings-ui.js?v=24','./extras-settings-ui.js?v=24','./floor-scope-ui.js?v=24','./room-counter-settings.js?v=24','./total-editor.js?v=24','./icon.png','./manifest.webmanifest'];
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
