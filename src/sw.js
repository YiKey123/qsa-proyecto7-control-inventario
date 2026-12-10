const CACHE_NAME = 'inventario-qsa-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './models/Producto.js',
  './models/MovimientoStock.js',
  './models/AlertaStock.js',
  './models/GestorAlertas.js',
  './models/RepositorioInventario.js',
  './models/InventarioController.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
