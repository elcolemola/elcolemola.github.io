// nube.js — Guarda los cambios de la web del cole directamente en su repositorio de GitHub.
// Los archivos van en archivos/… y la lista en materiales.json. GitHub Pages lo publica.
// Para cambiar algo hace falta la contraseña del profe, que abre la llave de GitHub guardada cifrada en llave.json.
const Nube = (() => {
  const C = Object.assign({ owner: 'elcolemola', repo: 'elcolemola.github.io', sala: 'sala-de-profes', buzon: 'buzon-deseos', branch: 'main', api: 'https://api.github.com' }, window.COLE_CONFIG || {});
  const m = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (m) {
    C.owner = m[1];
    const seg = location.pathname.split('/')[1];
    C.repo = seg && !seg.includes('.') ? decodeURIComponent(seg) : `${m[1]}.github.io`;
  }
  C.base = location.origin + location.pathname.replace(/[^/]*$/, ''); // carpeta de la web
  // Sesión: { token, id, nombre, rol: 'jefe' | 'profe', recordar }
  const KEY = 'cole-llave';
  function leerSesion() {
    const raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
    if (!raw) return null;
    if (raw.startsWith('{')) { try { return JSON.parse(raw); } catch { return null; } }
    return { token: raw, id: 'principal', nombre: 'Profe principal', rol: 'jefe', recordar: !!localStorage.getItem(KEY) }; // sesión antigua
  }
  let sesion = leerSesion();
  // Desde que GitHub vigila las firmas, una sesión sin clave de firma no puede guardar: hay que volver a entrar
  if (sesion && !sesion.firma && !sesion.sinFirma) { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); sesion = null; }
  // «Recordarme» dura 7 días. A las sesiones de antes se les empieza a contar ahora
  const DIAS_RECORDAR = 7;
  if (sesion && !sesion.desde) { sesion.desde = Date.now(); (sesion.recordar ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(sesion)); }
  if (sesion?.recordar && Date.now() - sesion.desde > DIAS_RECORDAR * 864e5) { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); sesion = null; }
  let token = sesion?.token || null, bloqueada = false;
  function guardarSesion(s) {
    sesion = s && { ...s, desde: s.desde || Date.now() }; token = s?.token || null; bloqueada = false;
    sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
    if (s) (s.recordar ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(sesion));
  }
  const MAX_FILE = 25 * 1024 * 1024, MAX_TOTAL = 100 * 1024 * 1024, MAX_FILES = 1000;

  const enc = new TextEncoder(), dec = new TextDecoder();
  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const now = () => new Date().toISOString();
  const b64url = (bytes) => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  // ---------- Firma de cada cambio ----------
  // Cada profe tiene una clave de firma (Ed25519) guardada cifrada con su contraseña en llave.json; la parte pública
  // («pub») está a la vista. Cada cambio de la web lleva la firma de «commit anterior:contenido nuevo». Un robot de
  // GitHub (.github/workflows/guardian.yml) comprueba la firma y que el profe solo toque sus materias; si no, lo deshace.
  const PKCS8 = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20]);
  async function claveFirma(seed) {
    const der = new Uint8Array(48); der.set(PKCS8); der.set(seed, 16);
    const key = await crypto.subtle.importKey('pkcs8', der, { name: 'Ed25519' }, true, ['sign']);
    return { key, pub: (await crypto.subtle.exportKey('jwk', key)).x };
  }
  // La sala de profes (repositorio privado) usa otro prefijo: una firma de la web no vale en la sala ni al revés
  const textoFirma = (padre, arbol, sala = false) => `elcolemola-${sala ? 'sala-' : ''}v1:${padre}:${arbol}`;
  async function firmar(padre, arbol, sala = false) {
    if (!sesion?.firma) throw new NubeError('Para guardar cambios tienes que entrar con tu contraseña. Sal y vuelve a entrar.', 401);
    const { key } = await claveFirma(unb64(sesion.firma));
    return `${sesion.id}.${b64url(new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, key, enc.encode(textoFirma(padre, arbol, sala)))))}`;
  }

  const ARREGLO = 'Arréglalo en GitHub: Settings → Personal access tokens → tu llave → Edit → en «Repository access» marca los dos repositorios (elcolemola.github.io y sala-de-profes) y en «Contents» elige «Read and write».';
  class NubeError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

  async function gh(path, { method = 'GET', body, auth = true, conLlave, repo = C.repo, raw = false } = {}) {
    const headers = { Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    const t = conLlave || token;
    if (auth && t) headers.Authorization = `Bearer ${t}`;
    if (body) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(`${C.api}/repos/${C.owner}/${encodeURIComponent(repo)}${path}`, { method, headers, body: body && JSON.stringify(body), cache: 'no-store' });
    } catch { throw new NubeError('No hay conexión a Internet. Revisa la conexión y vuelve a intentarlo.', 0); }
    if (res.status === 204) return null;
    if (raw && res.ok) return new Uint8Array(await res.arrayBuffer());
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const msg = {
      401: 'Tu llave de GitHub no es válida o ha caducado. Vuelve a entrar con una llave nueva.',
      403: /rate limit/i.test(data.message || '') ? 'GitHub ha recibido demasiadas peticiones. Espera unos minutos.' : `Tu llave no tiene permiso para cambiar ${repo === C.sala ? 'la sala de profes' : 'la web'}. ${ARREGLO}`,
      404: repo === C.sala ? `Tu llave no tiene acceso a la sala de profes (o la sala aún no existe). ${ARREGLO}` : `Tu llave no tiene acceso a la web. ${ARREGLO}`,
    }[res.status] || `GitHub respondió con un error (${res.status}): ${data.message || 'desconocido'}.`;
    throw new NubeError(msg, res.status);
  }

  // ---------- Lectura ----------
  let caches = {};
  async function snapshot(force = false, repo = C.repo) {
    const cache = caches[repo];
    if (cache && !force && Date.now() - cache.at < 4000) return cache;
    const ref = await gh(`/git/ref/heads/${C.branch}`, { repo });
    const head = ref.object.sha;
    const commit = await gh(`/git/commits/${head}`, { repo });
    const t = await gh(`/git/trees/${commit.tree.sha}?recursive=1`, { repo });
    if (t.truncated) throw new NubeError('Hay demasiados archivos para leerlos de una vez.', 0);
    const tree = new Map(t.tree.filter((e) => e.type === 'blob').map((e) => [e.path, { sha: e.sha, size: e.size }]));
    return (caches[repo] = { at: Date.now(), head, treeSha: commit.tree.sha, tree, repo });
  }
  async function readJson(snap, path, fallback) {
    const e = snap.tree.get(path);
    if (!e) return fallback;
    try { return JSON.parse(dec.decode(unb64((await gh(`/git/blobs/${e.sha}`, { repo: snap.repo })).content))); } catch { return fallback; }
  }

  // ---------- Escritura: un commit con todos los cambios ----------
  // files: [{path, bytes} o {path, sha} (un archivo que ya estuvo en GitHub)] · remove: [rutas o carpetas terminadas en "/"]
  // listaFn: (materiales) => materiales · json: { 'avisos.json': { fn: (datos) => datos, vacio: {...} } }
  // Devuelve la lista nueva de materiales (si hay listaFn) o los JSON nuevos.
  let lastCommit = null;
  // Las páginas y juegos públicos llevan almacen.js lo primero, para poder guardar el progreso dentro del visor
  function conAlmacen(f) {
    if (!f.bytes || !/^archivos\/.*\.html?$/i.test(f.path)) return f;
    let t;
    try { t = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(f.bytes); } catch { return f; } // otra codificación: no se toca
    if (t.includes('/almacen.js')) return f;
    const m = t.match(/<head\b[^>]*>/i) || t.match(/<html\b[^>]*>/i) || t.match(/<!doctype[^>]*>/i);
    const i = m ? m.index + m[0].length : 0;
    return { ...f, bytes: new TextEncoder().encode(`${t.slice(0, i)}<script src="/almacen.js"></script>${t.slice(i)}`) };
  }
  async function commit({ files = [], remove = [], listaFn, json = {}, message, onProgress, repo = C.repo }) {
    if (repo === C.repo) files = files.map(conAlmacen);
    // En la web (repositorio público) no se pone el nombre del profe: su historial lo puede ver cualquiera en GitHub.
    // Quién hizo cada cambio va en la firma (su id), y solo el profe principal lo ve con nombre, en Ajustes.
    if (sesion?.nombre && repo !== C.repo) message = `${message} (por ${sesion.nombre})`;
    const shas = new Map();
    let done = 0;
    for (const f of files) if (f.sha) shas.set(f.path, f.sha);
    const queue = files.filter((f) => !f.sha);
    const worker = async () => {
      for (let f; (f = queue.shift());) {
        const r = await gh('/git/blobs', { method: 'POST', body: { content: b64(f.bytes), encoding: 'base64' }, repo });
        shas.set(f.path, r.sha);
        onProgress?.(++done, total);
      }
    };
    const total = queue.length;
    await Promise.all(Array.from({ length: Math.min(4, total) }, worker));
    for (let attempt = 0; ; attempt++) {
      const snap = await snapshot(true, repo);
      const entries = files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', sha: shas.get(f.path) }));
      const adding = new Set(files.map((f) => f.path));
      for (const r of remove) {
        for (const p of snap.tree.keys()) if ((r.endsWith('/') ? p.startsWith(r) : p === r) && !adding.has(p)) entries.push({ path: p, mode: '100644', type: 'blob', sha: null });
      }
      let lista = null;
      if (listaFn) {
        lista = listaFn((await readJson(snap, 'materiales.json', { materiales: [] })).materiales || []);
        entries.push({ path: 'materiales.json', mode: '100644', type: 'blob', content: JSON.stringify({ materiales: lista }, null, 2) + '\n' });
      }
      const nuevos = {};
      for (const [path, { fn, vacio }] of Object.entries(json)) {
        nuevos[path] = fn(await readJson(snap, path, structuredClone(vacio ?? {})));
        entries.push({ path, mode: '100644', type: 'blob', content: JSON.stringify(nuevos[path], null, 2) + '\n' });
      }
      const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: snap.treeSha, tree: entries }, repo });
      // Todo cambio lleva la firma del profe: en la web y en la sala lo comprueba un robot vigilante
      const firmado = `${message}\n\nFirma: ${await firmar(snap.head, tree.sha, repo !== C.repo)}`;
      const c = await gh('/git/commits', { method: 'POST', body: { message: firmado, tree: tree.sha, parents: [snap.head] }, repo });
      try {
        await gh(`/git/refs/heads/${C.branch}`, { method: 'PATCH', body: { sha: c.sha, force: false }, repo });
        delete caches[repo];
        if (repo === C.repo) lastCommit = c.sha;
        return listaFn ? lista : nuevos;
      } catch (e) {
        if (attempt < 2 && (e.status === 422 || e.status === 409)) continue;
        throw e;
      }
    }
  }

  // Un repositorio recién creado sin ningún archivo no deja guardar por partes: se empieza con el índice vacío
  async function asegurarSala() {
    try { await gh(`/git/ref/heads/${C.branch}`, { repo: C.sala }); }
    catch (e) {
      if (e.status !== 409 && e.status !== 404) throw e;
      await gh('/contents/indice.json', { method: 'PUT', repo: C.sala, body: { message: 'Empieza la sala de profes', content: b64(enc.encode('{\n  "docs": []\n}\n')), branch: C.branch } });
      delete caches[C.sala];
    }
  }

  // ---------- Contraseña del profe ----------
  // La llave de GitHub se guarda en llave.json CIFRADA con tu contraseña (PBKDF2 + AES-GCM, en el navegador).
  const LLAVE = 'llave.json', ITER = 600000;
  async function deriveKey(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  // llave.json guarda una llave por profe: { v: 2, llaves: [{ id, nombre, rol, iter, salt, iv, data, updatedAt }] }
  const normalizar = (l) => (!l ? { v: 2, llaves: [] } : l.v === 2 ? l
    : { v: 2, llaves: [{ id: 'principal', nombre: 'Profe principal', rol: 'jefe', iter: l.iter, salt: l.salt, iv: l.iv, data: l.data, updatedAt: l.updatedAt }] });
  async function readLlave() {
    try {
      const r = await gh(`/contents/${LLAVE}?ref=${C.branch}&t=${Date.now()}`, { auth: false });
      return normalizar(JSON.parse(dec.decode(unb64(r.content))));
    } catch (e) {
      if (e.status === 404) return normalizar(null);
      const r = await fetch(`${C.base}${LLAVE}?t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
      return normalizar(r && r.ok ? await r.json() : null);
    }
  }
  // Cifra la llave de GitHub y la clave de firma (seed: 32 bytes) con la contraseña
  async function cifrar(llave, password, seed) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), fiv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, ITER);
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(llave)));
    const fdata = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: fiv }, key, seed));
    return { iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data), pub: (await claveFirma(seed)).pub, fiv: b64(fiv), fdata: b64(fdata), updatedAt: now() };
  }
  // Devuelve la llave de GitHub y la clave de firma (null si este profe aún no tiene)
  async function descifrar(slot, password) {
    try {
      const key = await deriveKey(password, unb64(slot.salt), slot.iter);
      const llave = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.iv) }, key, unb64(slot.data)));
      const seed = slot.fdata ? new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.fiv) }, key, unb64(slot.fdata))) : null;
      return { llave, seed };
    } catch { throw new NubeError('Contraseña incorrecta.', 0); }
  }
  // Cambiar la llave de GitHub de un profe sin saber su contraseña: el profe principal la cierra para la clave pública
  // de ese profe («pub», Ed25519 pasada a X25519) y la deja en «nueva». Solo se abre con su clave de firma, y esa
  // solo se abre con su contraseña de siempre.
  const P25519 = 2n ** 255n - 19n;
  const PKCS8X = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x04, 0x22, 0x04, 0x20]);
  const unb64url = (s) => unb64(s.replace(/-/g, '+').replace(/_/g, '/'));
  function aX25519(pub) { // u = (1 + y) / (1 - y)
    let y = 0n;
    pub.forEach((v, i) => { y |= BigInt(i === 31 ? v & 127 : v) << BigInt(8 * i); });
    let base = (((1n - y) % P25519) + P25519) % P25519, inv = 1n;
    for (let e = P25519 - 2n; e; e >>= 1n) { if (e & 1n) inv = (inv * base) % P25519; base = (base * base) % P25519; }
    let u = ((1n + y) * inv) % P25519;
    return Uint8Array.from({ length: 32 }, () => { const v = Number(u & 255n); u >>= 8n; return v; });
  }
  async function claveSobre(privada, publica, efimera, id) {
    const pub = await crypto.subtle.importKey('raw', publica, { name: 'X25519' }, false, []);
    const secreto = await crypto.subtle.deriveBits({ name: 'X25519', public: pub }, privada, 256);
    const base = await crypto.subtle.importKey('raw', secreto, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: efimera, info: enc.encode(`elcolemola-llave-nueva:${id}`) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cerrarPara(slot, llave) {
    const par = await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']);
    const e = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await claveSobre(par.privateKey, aX25519(unb64url(slot.pub)), e, slot.id);
    return { e: b64(e), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(llave)))), fecha: now() };
  }
  async function abrirNueva(slot, seed) {
    if (!slot.nueva || !seed) return null;
    try {
      const der = new Uint8Array(48); der.set(PKCS8X); der.set(new Uint8Array(await crypto.subtle.digest('SHA-512', seed)).subarray(0, 32), 16);
      const priv = await crypto.subtle.importKey('pkcs8', der, { name: 'X25519' }, false, ['deriveBits']), e = unb64(slot.nueva.e);
      return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.nueva.iv) }, await claveSobre(priv, e, e, slot.id), unb64(slot.nueva.data)));
    } catch { return null; }
  }
  const nuevaSeed = () => crypto.getRandomValues(new Uint8Array(32));
  function checkKeyShape(t) {
    const v = (t || '').trim();
    if (!v) throw new NubeError('Pega la llave de GitHub.', 0);
    if (/\s/.test(v) || !/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v))
      throw new NubeError(`Eso no parece una llave de GitHub (empieza por «github_pat_» y es larga, sin espacios). Has pegado ${v.length} caracteres${v.startsWith('github_pat_') ? '' : ' que no empiezan por «github_pat_»'}. Vuelve a copiarla con el botón de copiar de GitHub.`, 0);
  }
  // Comprueba que una llave sirve para cambiar la web
  async function probar(t) {
    checkKeyShape(t);
    const r = await gh('', { conLlave: t.trim() });
    if (!r.permissions?.push) throw new NubeError('Esa llave puede ver la web, pero no cambiarla. Créala con permiso de escritura («Contents: Read and write»).', 403);
  }
  // Entrar con la llave de GitHub: solo para el profe principal (primera vez o si olvida su contraseña)
  async function loginKey(t, remember) {
    await probar(t);
    const jefe = (await readLlave()).llaves.find((x) => x.rol === 'jefe');
    guardarSesion({ token: t.trim(), id: jefe?.id || 'principal', nombre: jefe?.nombre || 'Profe principal', rol: 'jefe', recordar: !!remember, sinFirma: true });
  }
  async function guardarLlaves(message, fn) {
    await commit({ message, json: { [LLAVE]: { fn: (l) => fn(normalizar(l?.v || l?.data ? l : null)), vacio: { v: 2, llaves: [] } } } });
  }

  // ---------- Preparar archivos subidos ----------
  const okName = (p) => p && !p.split('/').some((s) => !s || s === '.' || s === '..' || s.startsWith('.') || s.startsWith('_')) && !/[\u0000-\u001f\\]/.test(p);
  async function read(items) {
    const out = [];
    let total = 0;
    for (const it of items) {
      if (!okName(it.path)) continue;
      if (it.file.size > MAX_FILE) throw new NubeError(`«${it.path}» pesa más de 25 MB. Hazlo más pequeño o súbelo a otro sitio (por ejemplo, un vídeo a YouTube).`, 0);
      total += it.file.size;
      out.push({ path: it.path, bytes: new Uint8Array(await it.file.arrayBuffer()) });
    }
    if (out.length > MAX_FILES) throw new NubeError(`Son demasiados archivos (${out.length}). El máximo es ${MAX_FILES}.`, 0);
    if (total > MAX_TOTAL) throw new NubeError('Entre todos los archivos pasan de 100 MB. Súbelos en varias veces o quita vídeos grandes.', 0);
    return out;
  }

  return {
    config: C,
    isAdmin: () => !!token,
    url: (ruta) => C.base + ruta.split('/').map(encodeURIComponent).join('/'),

    // Lo que ve cualquiera: lo publicado en GitHub Pages
    async publico(path) {
      const r = await fetch(`${C.base}${path}?t=${Math.floor(Date.now() / 20000)}`, { cache: 'no-store' });
      if (!r.ok) throw new NubeError(`No se pudo cargar ${path}.`, r.status);
      return r.json();
    },
    // Un JSON de la web tal y como está ahora en GitHub (para el profe)
    async webJson(path, vacio = {}) { return readJson(await snapshot(true), path, structuredClone(vacio)); },
    // Lo más reciente (para el profe, sin esperar a GitHub Pages)
    async fresco() {
      const snap = await snapshot(true);
      return (await readJson(snap, 'materiales.json', { materiales: [] })).materiales || [];
    },
    read,
    commit,
    // Lo que hay ahora mismo en GitHub (para el profe)
    async leer(path, vacio) { return readJson(await snapshot(), path, vacio); },
    // Archivos guardados bajo una ruta, para poder deshacer un borrado
    async entradas(ruta, repo = C.repo) {
      const snap = await snapshot(true, repo);
      return [...snap.tree].filter(([p]) => (ruta.endsWith('/') ? p.startsWith(ruta) : p === ruta)).map(([path, e]) => ({ path, sha: e.sha }));
    },

    // ---------- Profes y contraseñas ----------
    quien: () => (sesion ? { id: sesion.id, nombre: sesion.nombre, rol: sesion.rol } : null),
    esJefe: () => sesion?.rol === 'jefe',
    async profes() { return (await readLlave()).llaves.map(({ id, nombre, rol, pub }) => ({ id, nombre, rol, firma: !!pub })); },
    async hasPassword() { return (await readLlave()).llaves.length > 0; },
    async loginPassword(id, password, remember) {
      const slot = (await readLlave()).llaves.find((x) => x.id === id);
      if (!slot) throw new NubeError('Ese profe ya no está en la lista. Recarga la página.', 0);
      const { llave: vieja, seed } = await descifrar(slot, password);
      // Primero la llave que haya puesto el profe principal; si no vale, la guardada con la contraseña
      const llaves = [await abrirNueva(slot, seed), vieja].filter(Boolean);
      let t = '';
      for (const [i, k] of llaves.entries()) {
        try { await probar(k); t = k; break; }
        catch (e) {
          if (e.status !== 401 && e.status !== 404) throw e;
          if (i === llaves.length - 1) throw Object.assign(new NubeError('La contraseña es correcta, pero la llave de GitHub ya no vale.', 401), { renovar: true });
        }
      }
      if (seed) { guardarSesion({ token: t, id: slot.id, nombre: slot.nombre, rol: slot.rol, recordar: !!remember, firma: b64(seed) }); return; }
      if (slot.pub) throw new NubeError('Tu clave de firma no se puede abrir. Pide al profe principal que te dé una contraseña nueva.', 0);
      // Primera vez desde que hay firmas: se crea la clave de este profe y se guarda (cifrada) junto a su llave
      const s = nuevaSeed();
      guardarSesion({ token: t, id: slot.id, nombre: slot.nombre, rol: slot.rol, recordar: !!remember, firma: b64(s) });
      const c = await cifrar(t, password, s);
      await guardarLlaves(`Firma de ${slot.nombre} registrada`, (l) => ({ ...l, llaves: l.llaves.map((x) => (x.id === slot.id ? { ...x, ...c } : x)) }));
    },
    loginKey,
    // Entra con la contraseña de siempre y una llave de GitHub nueva, y la deja guardada (cuando la vieja ya no vale)
    async renovarLlave(id, password, llave, remember) {
      const slot = (await readLlave()).llaves.find((x) => x.id === id);
      if (!slot) throw new NubeError('Ese profe ya no está en la lista. Recarga la página.', 0);
      const { seed: s } = await descifrar(slot, password);
      if (!s && slot.pub) throw new NubeError('Tu clave de firma no se puede abrir. Pide ayuda al profe principal.', 0);
      const seed = s || nuevaSeed(), t = llave.trim();
      await probar(t);
      const c = await cifrar(t, password, seed);
      guardarSesion({ token: t, id: slot.id, nombre: slot.nombre, rol: slot.rol, recordar: !!remember, firma: b64(seed) });
      await guardarLlaves(`Llave de ${slot.nombre} renovada`, (l) => ({ ...l, llaves: l.llaves.map((x) => (x.id === id ? { ...x, ...c } : x)) }));
    },
    // El profe principal cambia la llave de GitHub de cualquiera; su contraseña y su firma no cambian
    async cambiarLlave(id, llave) {
      if (sesion?.rol !== 'jefe') throw new NubeError('Solo el profe principal puede cambiar las llaves.', 0);
      const t = llave.trim();
      await probar(t);
      const slot = (await readLlave()).llaves.find((x) => x.id === id);
      if (!slot?.pub) throw new NubeError('Este profe tiene que entrar una vez en la web antes de cambiarle la llave.', 0);
      const nueva = await cerrarPara(slot, t);
      if (id === sesion.id) guardarSesion({ ...sesion, token: t }); // la vieja puede haber dejado de valer ya
      await guardarLlaves(`Llave de ${slot.nombre} cambiada`, (l) => {
        const x = l.llaves.find((y) => y.id === id);
        if (x?.pub !== slot.pub) throw new NubeError('La firma de ese profe acaba de cambiar. Vuelve a intentarlo.', 0);
        x.nueva = nueva;
        return l;
      });
    },
    tieneFirma: () => !!sesion?.firma,
    // Cambia la contraseña (y el nombre) de quien ha entrado
    async setPassword(password, nombre) {
      if (!sesion) throw new NubeError('Primero entra como profe.', 401);
      let seed = sesion.firma ? unb64(sesion.firma) : null;
      if (!seed) {
        const mio = (await readLlave()).llaves.find((x) => x.id === sesion.id);
        if (mio?.pub) throw new NubeError('Has entrado con la llave de GitHub y tu clave de firma está guardada con tu contraseña anterior. Para empezar de cero, en el Mac abre «Publicar/Reiniciar firma.command», súbelo con GitHub Desktop y vuelve a entrar con tu llave.', 0);
        seed = nuevaSeed();
        guardarSesion({ ...sesion, firma: b64(seed), sinFirma: undefined });
      }
      const c = await cifrar(token, password, seed);
      nombre = (nombre || sesion.nombre || 'Profe principal').slice(0, 40);
      await guardarLlaves(`Contraseña de ${nombre} actualizada`, (l) => {
        const i = l.llaves.findIndex((x) => x.id === sesion.id);
        if (i >= 0) l.llaves[i] = { ...l.llaves[i], nombre, ...c };
        else l.llaves.unshift({ id: sesion.id || 'principal', nombre, rol: sesion.rol, ...c });
        return l;
      });
      guardarSesion({ ...sesion, nombre });
    },
    async addProfe({ nombre, password, llave }) {
      if (sesion?.rol !== 'jefe') throw new NubeError('Solo el profe principal puede añadir profes.', 0);
      await probar(llave);
      const c = await cifrar(llave.trim(), password, nuevaSeed());
      const id = crypto.randomUUID().slice(0, 8);
      await guardarLlaves(`Nuevo profe: ${nombre}`, (l) => ({ ...l, llaves: [...l.llaves, { id, nombre: nombre.slice(0, 40), rol: 'profe', ...c }] }));
      return id;
    },
    async quitarProfe(id) {
      if (sesion?.rol !== 'jefe') throw new NubeError('Solo el profe principal puede quitar profes.', 0);
      await guardarLlaves('Quita un profe', (l) => ({ ...l, llaves: l.llaves.filter((x) => x.id !== id || x.rol === 'jefe') }));
    },
    async historial() {
      const r = await gh('/commits?per_page=40');
      return r.map((c) => ({ mensaje: c.commit.message.split('\n')[0], quien: [...c.commit.message.matchAll(/^Firma: ([A-Za-z0-9_-]+)\./gm)].pop()?.[1] || '', fecha: c.commit.author?.date, url: c.html_url }));
    },
    // Sin uso: la sesión se quita del navegador (si recargan la página, están fuera) y se queda solo en la memoria de esta
    // pestaña, para que quien vuelva a poner su contraseña siga donde estaba sin perder nada
    bloqueada: () => bloqueada,
    recordada: () => !!sesion?.recordar,
    bloquear() { if (!sesion || bloqueada) return; bloqueada = true; sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); },
    async desbloquear(password) {
      const slot = (await readLlave()).llaves.find((x) => x.id === sesion?.id);
      if (!slot) throw new NubeError('No se ha podido comprobar. Revisa la conexión y prueba otra vez.', 0);
      await descifrar(slot, password);
      guardarSesion({ ...sesion, desde: undefined });
    },
    logout() { guardarSesion(null); caches = {}; },

    // ---------- Sala de profes: repositorio PRIVADO (solo lo ven quienes tienen llave) ----------
    sala: {
      nombre: C.sala,
      // 'ok' | 'sin-acceso' (la llave no incluye la sala o la sala no existe) | 'sin-permiso' (solo lectura)
      async estado() {
        try { const r = await gh('', { repo: C.sala }); return r.permissions?.push ? 'ok' : 'sin-permiso'; }
        catch (e) { if (e.status === 404 || e.status === 403) return 'sin-acceso'; throw e; }
      },
      async indice() { await asegurarSala(); return (await readJson(await snapshot(true, C.sala), 'indice.json', { docs: [] })).docs || []; },
      // Devuelve los bytes de un archivo de la sala
      async archivo(path) {
        return gh(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${C.branch}`, { repo: C.sala, raw: true });
      },
      // Cambia la sala: archivos nuevos o borrados y el índice, en un solo guardado
      async guardar({ files = [], remove = [], fn, message, onProgress }) {
        const r = await commit({ files, remove, message, onProgress, repo: C.sala, json: { 'indice.json': { fn: (d) => ({ docs: fn(d.docs || []) }), vacio: { docs: [] } } } });
        return r['indice.json'].docs;
      },
      // Datos de las herramientas del profe (agenda, tablón, reservas…): un JSON dentro de la sala
      async json(path, vacio = {}) { await asegurarSala(); return readJson(await snapshot(true, C.sala), path, structuredClone(vacio)); },
      // Varios JSON de una vez (una sola lectura de la sala): { ruta: vacío } → { ruta: datos }
      async varios(rutas) {
        await asegurarSala();
        const snap = await snapshot(true, C.sala);
        const r = {};
        await Promise.all(Object.entries(rutas).map(async ([p, v]) => { r[p] = await readJson(snap, p, structuredClone(v)); }));
        return r;
      },
      // Todos los JSON de una carpeta: { ruta: datos }
      async carpeta(dir) {
        await asegurarSala();
        const snap = await snapshot(true, C.sala), r = {};
        await Promise.all([...snap.tree.keys()].filter((p) => p.startsWith(dir) && p.endsWith('.json')).map(async (p) => { r[p] = await readJson(snap, p, {}); }));
        return r;
      },
      // Cambia un JSON de la sala partiendo SIEMPRE de lo último guardado (si dos profes guardan a la vez, no se pisan)
      async cambiarJson(path, vacio, fn, message) {
        await asegurarSala();
        const r = await commit({ message, repo: C.sala, json: { [path]: { fn, vacio } } });
        return r[path];
      },
    },

    // ---------- Buzón de los deseos: repositorio PRIVADO aparte, solo para que lleguen las cartas de los niños ----------
    // Usa una llave que únicamente puede escribir avisos («issues») en ese repositorio: no abre ni la web ni la sala.
    // Las cartas van cifradas (deseos.js), así que con esa llave tampoco se pueden leer.
    buzon: {
      nombre: C.buzon,
      async echar(k, body) { await gh('/issues', { method: 'POST', conLlave: k, repo: C.buzon, body: { title: 'Carta', body } }); },
      async lista(k) {
        const l = [];
        for (let p = 1; p < 6; p++) { const r = await gh(`/issues?state=open&per_page=100&page=${p}`, { conLlave: k, repo: C.buzon }); l.push(...r); if (r.length < 100) break; }
        return l.map((x) => ({ n: x.number, t: x.body || '' }));
      },
      async cerrar(k, n) { await gh(`/issues/${n}`, { method: 'PATCH', conLlave: k, repo: C.buzon, body: { state: 'closed', body: 'Recogida' } }); },
      // Antes de repartirla, se comprueba que la llave abre el buzón y NADA más
      async probar(k) {
        const puede = async (path, o) => { try { return (await gh(path, { ...o, conLlave: k })) || true; } catch (e) { if ([401, 403, 404, 409, 410].includes(e.status)) return null; throw e; } };
        if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(k)) throw new NubeError('Eso no parece una llave de GitHub: empieza por «github_pat_». Vuelve a copiarla con el botón de copiar.', 0);
        const r = await puede('', { repo: C.buzon });
        if (!r) throw new NubeError(`Esa llave no abre «${C.buzon}». Crea primero el repositorio y márcalo al hacer la llave.`, 0);
        if (!r.private) throw new NubeError(`El repositorio «${C.buzon}» tiene que ser privado.`, 0);
        if (await puede('', { repo: C.sala })) throw new NubeError(`Esa llave también abre la sala de profes. Haz otra y marca solo «${C.buzon}».`, 0);
        if (await puede('/git/blobs', { method: 'POST', body: { content: 'prueba', encoding: 'utf-8' } })) throw new NubeError(`Esa llave también puede cambiar la web. Haz otra y marca solo «${C.buzon}».`, 0);
        const c = await puede('/issues', { method: 'POST', repo: C.buzon, body: { title: 'Prueba', body: 'Prueba' } });
        if (!c) throw new NubeError('A esa llave le falta el permiso «Issues: Read and write».', 0);
        await this.cerrar(k, c.number);
      },
    },

    async pagesStatus() {
      if (!lastCommit) return null;
      try {
        const b = await gh('/pages/builds/latest');
        if (b.commit === lastCommit && b.status === 'built') { lastCommit = null; return 'built'; }
        if (b.status === 'errored') return 'errored';
        return 'building';
      } catch { return 'unknown'; }
    },
  };
})();
