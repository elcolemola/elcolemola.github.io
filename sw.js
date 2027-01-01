// sw.js — Permite instalar la web como app y seguir viendo lo ya abierto aunque falle Internet.
// Siempre intenta traer lo más nuevo; si no hay conexión, usa la última copia guardada.
const CACHE = 'mi-cole-v69';
// Las herramientas del profe no van aquí: se guardan solas la primera vez que se usan
const BASICO = ['./', 'index.html', 'cole.css', 'cole.js', 'fiestas.js', 'epocas.js', 'panda.js', 'libreta.js', 'nube.js', 'qr.js', 'manifest.webmanifest', 'iconos/icono.svg', 'iconos/icono-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Lo subido a archivos/ (juegos, webs) comparte dirección con la web: abierto tal cual podría leer la sesión de un profe.
// Una página abierta por su dirección directa se manda al visor, que la aísla. Lo demás que pueda llevar código (un marco,
// un SVG…) se abre aislado («sandbox»). Los PDF se quedan igual: no pueden leer nada de la web.
const AISLADO = 'sandbox allow-scripts allow-forms allow-popups allow-modals allow-pointer-lock allow-downloads';
function aislar(req, url, res) {
  if (req.mode !== 'navigate' || !url.pathname.includes('/archivos/') || res.type === 'opaqueredirect') return res;
  const tipo = (res.headers.get('content-type') || '').toLowerCase();
  if (tipo.startsWith('application/pdf')) return res;
  if (res.ok && tipo.startsWith('text/html') && req.destination === 'document') {
    const base = new URL('./', location), ruta = decodeURIComponent(url.pathname.slice(base.pathname.length));
    return Response.redirect(`${base.href}#/archivo/${encodeURIComponent(ruta)}`, 302);
  }
  const h = new Headers(res.headers); h.set('Content-Security-Policy', AISLADO);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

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
      // La página y su código se piden siempre al servidor, sin fiarse de la copia del navegador
      const codigo = /\.(js|css|json|webmanifest)$/.test(url.pathname) && !url.pathname.includes('/archivos/');
      const res = await (esPortada ? fetch(req.url, { cache: 'no-cache' }) : codigo ? fetch(req, { cache: 'no-cache' }) : fetch(req));
      if (res.ok && res.status === 200 && !/^(video|audio)\//.test(res.headers.get('content-type') || '')) {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(clave, copia));
      }
      return aislar(req, url, res);
    } catch (err) {
      const guardada = await caches.match(clave);
      if (guardada) return aislar(req, url, guardada);
      if (req.mode === 'navigate' && !url.pathname.includes('/archivos/')) { const p = await caches.match(portada); if (p) return p; }
      throw err;
    }
  })());
});
