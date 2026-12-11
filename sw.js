// sw.js — Permite instalar la web como app y seguir viendo lo ya abierto aunque falle Internet.
// Siempre intenta traer lo más nuevo; si no hay conexión, usa la última copia guardada.
const CACHE = 'mi-cole-v21';
const BASICO = ['./', 'index.html', 'cole.css', 'cole.js', 'nube.js', 'qr.js', 'sala.js', 'pizarra.js', 'profe.js', 'preparar.js', 'generar.js', 'aula.js', 'cuaderno.js', 'ia.js', 'curriculo-asturias.json', 'manifest.webmanifest', 'iconos/icono.svg', 'iconos/icono-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const sinConsulta = (u) => { const x = new URL(u); x.search = ''; return x.href; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  // Tipografías de Google: la copia guardada vale
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => { const c = res.clone(); caches.open(CACHE).then((k) => k.put(req, c)); return res; })));
    return;
  }
  if (url.origin !== location.origin) return; // GitHub (modo profe) siempre en directo
  e.respondWith((async () => {
    const portada = new URL('./', location).href;
    const esPortada = req.mode === 'navigate' && (url.href.split(/[?#]/)[0] === portada || url.pathname.endsWith('/index.html') && sinConsulta(url.href) === portada + 'index.html');
    const clave = esPortada ? portada : sinConsulta(req.url);
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200 && !/^(video|audio)\//.test(res.headers.get('content-type') || '')) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(clave, copia));
      }
      return res;
    } catch (err) {
      const guardada = await caches.match(clave);
      if (guardada) return guardada;
      if (req.mode === 'navigate' && !url.pathname.includes('/archivos/')) { const p = await caches.match(portada); if (p) return p; }
      throw err;
    }
  })());
});
