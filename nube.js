// nube.js — Guarda los cambios de la web del cole directamente en su repositorio de GitHub.
// Los archivos van en archivos/… y la lista en materiales.json. GitHub Pages lo publica.
// Para cambiar algo hace falta la contraseña del profe, que abre la llave de GitHub guardada cifrada en llave.json.
const Nube = (() => {
  const C = Object.assign({ owner: 'elcolemola', repo: 'elcolemola.github.io', branch: 'main', api: 'https://api.github.com' }, window.COLE_CONFIG || {});
  const m = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (m) {
    C.owner = m[1];
    const seg = location.pathname.split('/')[1];
    C.repo = seg && !seg.includes('.') ? decodeURIComponent(seg) : `${m[1]}.github.io`;
  }
  C.base = location.origin + location.pathname.replace(/[^/]*$/, ''); // carpeta de la web
  const KEY = 'cole-llave';
  let token = sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || null;
  const MAX_FILE = 25 * 1024 * 1024, MAX_TOTAL = 100 * 1024 * 1024, MAX_FILES = 1000;

  const enc = new TextEncoder(), dec = new TextDecoder();
  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const now = () => new Date().toISOString();

  class NubeError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

  async function gh(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(`${C.api}/repos/${C.owner}/${C.repo}${path}`, { method, headers, body: body && JSON.stringify(body), cache: 'no-store' });
    } catch { throw new NubeError('No hay conexión a Internet. Revisa la conexión y vuelve a intentarlo.', 0); }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const msg = {
      401: 'Tu llave de GitHub no es válida o ha caducado. Vuelve a entrar con una llave nueva.',
      403: /rate limit/i.test(data.message || '') ? 'GitHub ha recibido demasiadas peticiones. Espera unos minutos.' : 'Tu llave no tiene permiso para cambiar la web.',
      404: 'No se encuentra la web en GitHub, o tu llave no tiene acceso a ella.',
    }[res.status] || `GitHub respondió con un error (${res.status}): ${data.message || 'desconocido'}.`;
    throw new NubeError(msg, res.status);
  }

  // ---------- Lectura ----------
  let cache = null;
  async function snapshot(force = false) {
    if (cache && !force && Date.now() - cache.at < 4000) return cache;
    const ref = await gh(`/git/ref/heads/${C.branch}`);
    const head = ref.object.sha;
    const commit = await gh(`/git/commits/${head}`);
    const t = await gh(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (t.truncated) throw new NubeError('La web es demasiado grande para leerla de una vez.', 0);
    const tree = new Map(t.tree.filter((e) => e.type === 'blob').map((e) => [e.path, { sha: e.sha, size: e.size }]));
    cache = { at: Date.now(), head, treeSha: commit.tree.sha, tree };
    return cache;
  }
  async function readJson(snap, path, fallback) {
    const e = snap.tree.get(path);
    if (!e) return fallback;
    try { return JSON.parse(dec.decode(unb64((await gh(`/git/blobs/${e.sha}`)).content))); } catch { return fallback; }
  }

  // ---------- Escritura: un commit con todos los cambios ----------
  // files: [{path, bytes} o {path, sha} (un archivo que ya estuvo en GitHub)] · remove: [rutas o carpetas terminadas en "/"]
  // listaFn: (materiales) => materiales · json: { 'avisos.json': { fn: (datos) => datos, vacio: {...} } }
  // Devuelve la lista nueva de materiales (si hay listaFn) o los JSON nuevos.
  let lastCommit = null;
  async function commit({ files = [], remove = [], listaFn, json = {}, message, onProgress }) {
    const shas = new Map();
    let done = 0;
    for (const f of files) if (f.sha) shas.set(f.path, f.sha);
    const queue = files.filter((f) => !f.sha);
    const worker = async () => {
      for (let f; (f = queue.shift());) {
        const r = await gh('/git/blobs', { method: 'POST', body: { content: b64(f.bytes), encoding: 'base64' } });
        shas.set(f.path, r.sha);
        onProgress?.(++done, total);
      }
    };
    const total = queue.length;
    await Promise.all(Array.from({ length: Math.min(4, total) }, worker));
    for (let attempt = 0; ; attempt++) {
      const snap = await snapshot(true);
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
      const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: snap.treeSha, tree: entries } });
      const c = await gh('/git/commits', { method: 'POST', body: { message, tree: tree.sha, parents: [snap.head] } });
      try {
        await gh(`/git/refs/heads/${C.branch}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
        cache = null;
        lastCommit = c.sha;
        return listaFn ? lista : nuevos;
      } catch (e) {
        if (attempt < 2 && (e.status === 422 || e.status === 409)) continue;
        throw e;
      }
    }
  }

  // ---------- Contraseña del profe ----------
  // La llave de GitHub se guarda en llave.json CIFRADA con tu contraseña (PBKDF2 + AES-GCM, en el navegador).
  const LLAVE = 'llave.json', ITER = 600000;
  async function deriveKey(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function readLlave() {
    try {
      const r = await gh(`/contents/${LLAVE}?ref=${C.branch}&t=${Date.now()}`, { auth: false });
      return JSON.parse(dec.decode(unb64(r.content)));
    } catch (e) {
      if (e.status === 404) return null;
      const r = await fetch(`${C.base}${LLAVE}?t=${Date.now()}`, { cache: 'no-store' }).catch(() => null);
      return r && r.ok ? r.json() : null;
    }
  }
  function checkKeyShape(t) {
    const v = (t || '').trim();
    if (!v) throw new NubeError('Pega la llave de GitHub.', 0);
    if (/\s/.test(v) || !/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v))
      throw new NubeError(`Eso no parece una llave de GitHub (empieza por «github_pat_» y es larga, sin espacios). Has pegado ${v.length} caracteres${v.startsWith('github_pat_') ? '' : ' que no empiezan por «github_pat_»'}. Vuelve a copiarla con el botón de copiar de GitHub.`, 0);
  }
  async function loginKey(t, remember) {
    checkKeyShape(t);
    const prev = token;
    token = t.trim();
    try {
      const r = await gh('');
      if (!r.permissions?.push) throw new NubeError('Esa llave puede ver la web, pero no cambiarla. Créala con permiso de escritura («Contents: Read and write»).', 403);
    } catch (e) { token = prev; throw e; }
    (remember ? localStorage : sessionStorage).setItem(KEY, token);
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
    async entradas(ruta) {
      const snap = await snapshot(true);
      return [...snap.tree].filter(([p]) => (ruta.endsWith('/') ? p.startsWith(ruta) : p === ruta)).map(([path, e]) => ({ path, sha: e.sha }));
    },

    async hasPassword() { return !!(await readLlave()); },
    async loginPassword(password, remember) {
      const l = await readLlave();
      if (!l) throw new NubeError('Todavía no hay contraseña. Entra con la llave de GitHub para crearla.', 0);
      let t;
      try {
        const key = await deriveKey(password, unb64(l.salt), l.iter);
        t = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(l.iv) }, key, unb64(l.data)));
      } catch { throw new NubeError('Contraseña incorrecta.', 0); }
      try { await loginKey(t, remember); }
      catch (e) { if (e.status === 401) throw new NubeError('La contraseña es correcta, pero la llave de GitHub guardada ha caducado. Entra con una llave nueva y vuelve a poner tu contraseña.', 401); throw e; }
    },
    loginKey,
    async setPassword(password) {
      if (!token) throw new NubeError('Primero entra como profe.', 401);
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, salt, ITER);
      const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(token)));
      const body = { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data), updatedAt: now() };
      await commit({ files: [{ path: LLAVE, bytes: enc.encode(JSON.stringify(body, null, 2) + '\n') }], message: 'Contraseña del profe actualizada' });
    },
    logout() { token = null; sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); cache = null; },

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
