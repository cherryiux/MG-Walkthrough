const CACHE='mg-tally-v22';
const ASSETS=['./','./index.html','./styles.css?v=22','./app.js?v=22','./pricing.mjs?v=22','./catalog.mjs?v=22','./estimator.mjs?v=22','./quote-tools.js?v=22','./clients.mjs?v=22','./features.js?v=22','./workspace-ui.js?v=22','./checklist-editor.js?v=22','./service-checklists.mjs?v=22','./service-categories.mjs?v=22','./window-services.mjs?v=22','./service-options.js?v=22','./estimate-draft-ui.js?v=22','./estimate-drafts.mjs?v=22','./customer-documents.mjs?v=22','./pdf-export.js?v=22','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=22','./legacy-beds.mjs?v=22','./assets/hummingbird.svg','./quote-rules.mjs?v=22','./quote-settings-ui.js?v=22','./extras-settings-ui.js?v=22','./floor-scope-ui.js?v=22','./room-counter-settings.js?v=22','./total-editor.js?v=22','./icon.png','./manifest.webmanifest'];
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
