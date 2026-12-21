/* 秋田の、むかし ウェブ版 service worker v30
   地図タイル（tile.openstreetmap.org）は容量のためキャッシュしない。
   Leaflet同梱ファイルはキャッシュ対象に入れる。
   画面(index)はネットワーク優先で、更新が確実に届くようにする。
   オフライン時はキャッシュで開く。 */
var CACHE = "mukashi-web-v30";
var ASSETS = ["./", "index.html", "data.json", "manifest.webmanifest",
              "leaflet.css", "leaflet.js",
              "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    /* HTTPキャッシュを避けて新しい版を取り込む */
    return Promise.all(ASSETS.map(function(u){
      return fetch(u,{cache:"reload"}).then(function(r){
        if(r&&r.ok)return c.put(u,r);
      }).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;})
      .map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch", function(e){
  if(e.request.method!=="GET")return;
  var url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  var isPage = e.request.mode==="navigate" ||
               /index\.html$/.test(url.pathname) ||
               /\/$/.test(url.pathname);
  if(isPage){
    /* ネットワーク優先（キャッシュ再検証付き）。失敗時だけキャッシュ */
    e.respondWith(
      fetch(e.request,{cache:"no-cache"}).then(function(res){
        if(res&&res.ok){
          var copy=res.clone();
          caches.open(CACHE).then(function(c){c.put("index.html",copy);});
        }
        return res;
      }).catch(function(){
        return caches.match("index.html",{ignoreSearch:true});
      })
    );
    return;
  }
  /* データ等はキャッシュ優先＋裏で更新 */
  e.respondWith(
    caches.match(e.request,{ignoreSearch:true}).then(function(hit){
      var net=fetch(e.request).then(function(res){
        if(res&&res.ok){
          var copy=res.clone();
          caches.open(CACHE).then(function(c){c.put(e.request,copy);});
        }
        return res;
      }).catch(function(){return hit;});
      return hit||net;
    })
  );
});
