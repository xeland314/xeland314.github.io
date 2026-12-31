// v2: purga cachés con respuestas redirigidas (/ruta -> /ruta/) guardadas por v1
// v3: purga el HTML viejo; las páginas ahora van primero a la red (ver fetch)
// v4: añade las cabeceras de aislamiento (COOP/COEP) que antes ponía coi-serviceworker
// v5: iconos y manifest nuevos
// v6: deja de interceptar las apps publicadas desde otros repositorios (ver EXTERNAL_APPS)
const CACHE_NAME = 'xeland-portfolio-v6';

// Apps que viven en este dominio pero se publican desde su propio repositorio. Sus archivos
// no llevan hash en el nombre (main.dart.js), así que servirlos desde la caché tras un deploy
// mezcla versiones y rompe la app. Van directas a la red.
const EXTERNAL_APPS = ['/chat_analyzer_ui'];
const isExternalApp = (path) => EXTERNAL_APPS.some((p) => path === p || path.startsWith(p + '/'));

// Páginas que necesitan cross-origin isolation (SharedArrayBuffer para la terminal WASM).
// Antes lo resolvía coi-serviceworker, pero dos service workers no pueden compartir el
// scope "/": este reemplazaba al otro y el worker de la terminal fallaba ("Error del
// worker"). Ahora este service worker pone las cabeceras él mismo.
const ISOLATED_PATHS = ['/terminal'];
const isIsolatedPath = (path) => ISOLATED_PATHS.some((p) => path === p || path.startsWith(p + '/'));

const withHeaders = (response, set) => {
  if (!response || response.status === 0 || response.type === 'opaque') return response;
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(set)) headers.set(k, v);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

// Páginas aisladas: COOP + COEP. Recursos del mismo origen: CORP, y COEP en los scripts de
// workers (un worker de una página aislada también debe declararlo).
const isolate = (request, response) => {
  const path = new URL(request.url).pathname;
  if (request.mode === 'navigate' && isIsolatedPath(path)) {
    return withHeaders(response, {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    });
  }
  const extra = { 'Cross-Origin-Resource-Policy': 'cross-origin' };
  if (request.destination === 'worker' || request.destination === 'sharedworker') {
    extra['Cross-Origin-Embedder-Policy'] = 'credentialless';
  }
  return withHeaders(response, extra);
};

// Recursos mínimos para que la app cargue offline
const ASSETS_TO_CACHE = [
  '/',
  '/manifest.json',
  '/assets/images/pwa/icon-192.png',
  '/assets/images/pwa/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Ignorar peticiones que no sean GET (como POSTs) o esquemas que no sean http/https
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) return;
  // Solo mismo origen: lo externo (CDN, APIs) va directo a la red
  if (new URL(event.request.url).origin !== self.location.origin) return;
  const path = new URL(event.request.url).pathname;
  if (isExternalApp(path)) return;

  // Páginas (HTML): primero la red y la caché solo sin conexión. Servir HTML viejo desde
  // la caché tras un deploy rompe la página: enlaza /_astro/*.js con hashes que ya no existen.
  // (ClientRouter pide las páginas con fetch(), sin mode 'navigate': se reconocen por la ruta.)
  const isPage = event.request.mode === 'navigate' || path.endsWith('/') || path.endsWith('.html') ||
    !/\.[a-z0-9]+$/i.test(path);
  if (isPage) {
    event.respondWith(
      fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok && !networkResponse.redirected) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return networkResponse;
      }).catch(() => caches.match(event.request).then((cached) => cached || caches.match('/')))
        .then((response) => isolate(event.request, response))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        // Guardar en caché dinámicamente lo que el usuario va visitando
        try {
          // No guardar respuestas redirigidas: GitHub Pages responde /ruta -> 301 -> /ruta/
          // y una navegación no acepta una respuesta con redirected=true (ERR_FAILED)
          if (networkResponse && networkResponse.ok && !networkResponse.redirected) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(event.request, clone))
              .catch(() => {});
          }
        } catch (err) {
          // Ignorar fallos al clonar/cachear (por ejemplo, cuerpos ya consumidos)
        }
        return networkResponse;
      }).catch(() => {
        // Si no hay internet y no está en caché
        return cachedResponse;
      });

      // Retorna la caché instantáneamente, o hace la petición a red
      // Por si quedó alguna redirigida en caché: ir a la red
      if (cachedResponse && cachedResponse.redirected) return fetchPromise;
      return cachedResponse || fetchPromise;
    }).then((response) => isolate(event.request, response))
  );
});
