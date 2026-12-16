/* 秋田の、むかし ウェブ版 service worker: オフラインキャッシュ */
var CACHE = "mukashi-web-v2";
var ASSETS = ["./", "index.html", "data.json", "manifest.webmanifest",
              "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS);})
    .then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;})
      .map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch", function(e){
  if(e.request.method!=="GET")return;
  var isPage = e.request.mode==="navigate" ||
               /index\.html$/.test(new URL(e.request.url).pathname) ||
               /\/$/.test(new URL(e.request.url).pathname);
  e.respondWith(
    caches.match(e.request,{ignoreSearch:true}).then(function(hit){
      var net = fetch(e.request).then(function(res){
        if(res&&res.ok){
          var copy=res.clone();
          caches.open(CACHE).then(function(c){c.put(e.request,copy);});
        }
        return res;
      }).catch(function(){return hit;});
      /* 画面(index)は新しい版を優先し、古いキャッシュに当たらないようにする */
      return isPage ? net.then(function(r){return r||hit;}) : (hit||net);
    })
  );
});
