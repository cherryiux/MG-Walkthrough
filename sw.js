const CACHE='mg-tally-v13';
const ASSETS=['./','./index.html','./styles.css?v=13','./app.js?v=13','./pricing.mjs?v=13','./catalog.mjs?v=13','./estimator.mjs?v=13','./quote-tools.js?v=13','./clients.mjs?v=13','./features.js?v=13','./workspace-ui.js?v=13','./checklist-editor.js?v=13','./service-checklists.mjs?v=13','./window-services.mjs?v=13','./service-options.js?v=13','./estimate-draft-ui.js?v=13','./estimate-drafts.mjs?v=13','./customer-documents.mjs?v=13','./pdf-export.js?v=13','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=13','./legacy-beds.mjs?v=13','./assets/hummingbird.svg','./quote-rules.mjs?v=13','./quote-settings-ui.js?v=13','./icon.png','./manifest.webmanifest'];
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
