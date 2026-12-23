const CACHE='mg-tally-v25';
const ASSETS=['./','./index.html','./styles.css?v=25','./app.js?v=25','./pricing.mjs?v=25','./catalog.mjs?v=25','./estimator.mjs?v=25','./quote-tools.js?v=25','./clients.mjs?v=25','./features.js?v=25','./workspace-ui.js?v=25','./checklist-editor.js?v=25','./service-checklists.mjs?v=25','./service-categories.mjs?v=25','./window-services.mjs?v=25','./service-options.js?v=25','./estimate-draft-ui.js?v=25','./estimate-drafts.mjs?v=25','./customer-documents.mjs?v=25','./pdf-export.js?v=25','./vendor/jspdf-4.2.1.umd.min.js','./vendor/Lato-Regular.ttf','./vendor/Lato-Bold.ttf','./room-options.mjs?v=25','./legacy-beds.mjs?v=25','./assets/hummingbird.svg','./quote-rules.mjs?v=25','./quote-settings-ui.js?v=25','./extras-settings-ui.js?v=25','./floor-scope-ui.js?v=25','./room-counter-settings.js?v=25','./total-editor.js?v=25','./icon.png','./manifest.webmanifest'];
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
