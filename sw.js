const CACHE='mg-tally-v16';
const ASSETS=['./','./index.html','./styles.css?v=16','./app.js?v=16','./pricing.mjs?v=16','./catalog.mjs?v=16','./estimator.mjs?v=16','./quote-tools.js?v=16','./clients.mjs?v=16','./features.js?v=16','./workspace-ui.js?v=16','./checklist-editor.js?v=16','./service-checklists.mjs?v=16','./window-services.mjs?v=16','./service-options.js?v=16','./estimate-draft-ui.js?v=16','./estimate-drafts.mjs?v=16','./customer-documents.mjs?v=16','./pdf-export.js?v=16','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=16','./legacy-beds.mjs?v=16','./assets/hummingbird.svg','./quote-rules.mjs?v=16','./quote-settings-ui.js?v=16','./extras-settings-ui.js?v=16','./floor-scope-ui.js?v=16','./icon.png','./manifest.webmanifest'];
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
