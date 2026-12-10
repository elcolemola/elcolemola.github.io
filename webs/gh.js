// gh.js — El "servidor" de Webs de la clase es el propio repositorio de GitHub.
// Las webs se guardan en s/<web>/ y la lista en webs.json. GitHub Pages las publica.
// Para cambiar algo hace falta la llave (token) del profe con permiso de escritura en el repositorio.
const GH = (() => {
  const C = Object.assign({ owner: '', repo: '', branch: 'main', api: 'https://api.github.com' }, window.WEBS_CONFIG || {});
  const m = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (m) {
    C.owner = m[1];
    const seg = location.pathname.split('/')[1];
    C.repo = seg && !seg.includes('.') ? decodeURIComponent(seg) : `${m[1]}.github.io`;
  }
  // La app vive en <web>/webs/; las webs (s/) y webs.json están en la raíz de la web.
  C.app = location.origin + location.pathname.replace(/[^/]*$/, '');
  C.base = C.app.replace(/webs\/$/, '');
  const KEY = 'webs-llave';
  let token = sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || null;

  const MAX_FILE = 25 * 1024 * 1024, MAX_TOTAL = 100 * 1024 * 1024, MAX_FILES = 1000;

  // ---------- Utilidades ----------
  const enc = new TextEncoder(), dec = new TextDecoder();
  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const now = () => new Date().toISOString();
  const okPath = (p) => p && !p.startsWith('/') && !p.split('/').some((s) => !s || s === '.' || s === '..' || s.startsWith('.')) && !/[\u0000-\u001f\\]/.test(p);
  const slugify = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

  class GHError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

  async function gh(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(`${C.api}/repos/${C.owner}/${C.repo}${path}`, { method, headers, body: body && JSON.stringify(body), cache: 'no-store' });
    } catch { throw new GHError('No hay conexión a Internet. Revisa la conexión y vuelve a intentarlo.', 0); }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const msg = {
      401: 'Tu llave de GitHub no es válida o ha caducado. Vuelve a entrar con una llave nueva.',
      403: /rate limit/i.test(data.message || '') ? 'GitHub ha recibido demasiadas peticiones. Espera unos minutos.' : 'Tu llave no tiene permiso para cambiar este repositorio.',
      404: 'No se encuentra el repositorio en GitHub, o tu llave no tiene acceso a él.',
    }[res.status] || `GitHub respondió con un error (${res.status}): ${data.message || 'desconocido'}.`;
    throw new GHError(msg, res.status);
  }

  // ---------- Lectura ----------
  let cache = null; // { head, tree: Map(path -> {sha,size}) }
  async function snapshot(force = false) {
    if (cache && !force && Date.now() - cache.at < 4000) return cache;
    const ref = await gh(`/git/ref/heads/${C.branch}`);
    const head = ref.object.sha;
    const commit = await gh(`/git/commits/${head}`);
    const t = await gh(`/git/trees/${commit.tree.sha}?recursive=1`);
    if (t.truncated) throw new GHError('El repositorio es demasiado grande para leerlo de una vez.', 0);
    const tree = new Map(t.tree.filter((e) => e.type === 'blob').map((e) => [e.path, { sha: e.sha, size: e.size }]));
    cache = { at: Date.now(), head, treeSha: commit.tree.sha, tree };
    return cache;
  }
  async function blobBytes(sha) { return unb64((await gh(`/git/blobs/${sha}`)).content); }
  async function readWebs(snap) {
    const e = snap.tree.get('webs.json');
    if (!e) return [];
    try { return JSON.parse(dec.decode(await blobBytes(e.sha))).webs || []; } catch { return []; }
  }
  function filesOf(snap, slug) {
    const pre = `s/${slug}/`;
    return [...snap.tree].filter(([p]) => p.startsWith(pre)).map(([p, v]) => ({ path: p.slice(pre.length), size: v.size, sha: v.sha }))
      .sort((a, b) => a.path.localeCompare(b.path, 'es'));
  }
  const stats = (files) => ({ fileCount: files.length, size: files.reduce((n, f) => n + f.size, 0), hasIndex: files.some((f) => /^index\.html?$/i.test(f.path)) });

  // ---------- Escritura: un commit con todos los cambios ----------
  // files: [{path, bytes}] (rutas completas en el repo) · remove: [rutas] · websFn: (webs, snap) => webs
  async function commit({ files = [], remove = [], websFn, message, onProgress }) {
    // 1) Subir el contenido de los archivos (una vez; sirve aunque haya que reintentar)
    const shas = new Map();
    let done = 0;
    const queue = files.slice();
    const worker = async () => {
      for (let f; (f = queue.shift());) {
        const r = await gh('/git/blobs', { method: 'POST', body: { content: b64(f.bytes), encoding: 'base64' } });
        shas.set(f.path, r.sha);
        onProgress?.(++done, files.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker));
    // 2) Árbol + commit + mover la rama. Si alguien cambió la rama a la vez, se reintenta.
    for (let attempt = 0; ; attempt++) {
      const snap = await snapshot(true);
      const entries = files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', sha: shas.get(f.path) }));
      const adding = new Set(files.map((f) => f.path));
      for (const p of remove) if (snap.tree.has(p) && !adding.has(p)) entries.push({ path: p, mode: '100644', type: 'blob', sha: null });
      if (websFn) {
        const webs = websFn(await readWebs(snap), snap).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        entries.push({ path: 'webs.json', mode: '100644', type: 'blob', content: JSON.stringify({ webs }, null, 2) + '\n' });
      }
      const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: snap.treeSha, tree: entries } });
      const c = await gh('/git/commits', { method: 'POST', body: { message, tree: tree.sha, parents: [snap.head] } });
      try {
        await gh(`/git/refs/heads/${C.branch}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
        cache = null;
        lastCommit = c.sha;
        return c.sha;
      } catch (e) {
        if (attempt < 2 && (e.status === 422 || e.status === 409)) continue;
        throw e;
      }
    }
  }
  let lastCommit = null;

  // Prepara los archivos subidos: abre los .zip, quita la carpeta raíz común y comprueba límites.
  async function prepare(items) {
    const out = [], skipped = [];
    for (const it of items) {
      if (/\.zip$/i.test(it.path)) {
        if (!window.JSZip) throw new GHError('No se pudo abrir el .zip en este navegador.', 0);
        const zip = await JSZip.loadAsync(it.file);
        const entries = Object.values(zip.files).filter((z) => !z.dir && !z.name.startsWith('__MACOSX/'));
        const names = entries.map((z) => z.name);
        const tops = new Set(names.map((n) => n.split('/')[0]));
        const strip = tops.size === 1 && names.every((n) => n.includes('/'));
        for (const z of entries) out.push({ path: strip ? z.name.split('/').slice(1).join('/') : z.name, bytes: await z.async('uint8array') });
      } else out.push({ path: it.path, bytes: new Uint8Array(await it.file.arrayBuffer()) });
    }
    const ok = [];
    for (const f of out) {
      if (!okPath(f.path)) { skipped.push(f.path); continue; }
      if (f.bytes.length > MAX_FILE) throw new GHError(`«${f.path}» pesa más de 25 MB. Hazlo más pequeño o súbelo a otro sitio.`, 0);
      ok.push(f);
    }
    if (ok.length > MAX_FILES) throw new GHError(`Son demasiados archivos (${ok.length}). El máximo es ${MAX_FILES}.`, 0);
    if (ok.reduce((n, f) => n + f.bytes.length, 0) > MAX_TOTAL) throw new GHError('Entre todos los archivos pasan de 100 MB. Quita vídeos o fotos muy grandes.', 0);
    return { files: ok, skipped };
  }

  const touch = (webs, slug, patch) => webs.map((w) => (w.slug === slug ? { ...w, ...patch } : w));
  const findWeb = async (slug) => {
    const snap = await snapshot();
    const w = (await readWebs(snap)).find((x) => x.slug === slug);
    if (!w) throw new GHError('Esa web no existe o se ha borrado.', 404);
    return { snap, w };
  };
  // Datos de la web tras aplicar cambios: se calculan sobre el árbol final
  function afterStats(snap, slug, files, removed, replace) {
    const pre = `s/${slug}/`;
    const map = new Map(replace ? [] : filesOf(snap, slug).map((f) => [f.path, f.size]));
    for (const p of removed) map.delete(p.slice(pre.length));
    for (const f of files) map.set(f.path.slice(pre.length), f.bytes.length);
    return stats([...map].map(([path, size]) => ({ path, size })));
  }

  // ---------- Contraseña del profe ----------
  // La llave de GitHub se guarda en llave.json CIFRADA con tu contraseña (PBKDF2 + AES-GCM, en el navegador).
  // Sin la contraseña no sirve para nada; con ella, entras desde cualquier dispositivo.
  const LLAVE = 'llave.json';
  const ITER = 600000;
  async function deriveKey(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function readLlave() {
    try { // la API da la versión más reciente; GitHub Pages puede tardar un par de minutos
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
    if (!v) throw new GHError('Pega la llave de GitHub.', 0);
    if (/\s/.test(v) || !/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v))
      throw new GHError(`Eso no parece una llave de GitHub (empieza por «github_pat_» y es larga, sin espacios). Has pegado ${v.length} caracteres${v.startsWith('github_pat_') ? '' : ' que no empiezan por «github_pat_»'}. Vuelve a copiarla con el botón de copiar de GitHub.`, 0);
  }

  return {
    config: C,
    slugify,
    get token() { return token; },
    isAdmin: () => !!token,
    siteUrl: (slug, file = '') => `${C.base}s/${encodeURIComponent(slug)}/${file}`,
    versionUrl: (slug, sha) => `https://github.com/${C.owner}/${C.repo}/tree/${sha}/s/${encodeURIComponent(slug)}`,

    async login(t, remember) {
      checkKeyShape(t);
      const prev = token;
      token = t.trim();
      try {
        const r = await gh('');
        if (!r.permissions?.push) throw new GHError('Esa llave puede ver el repositorio, pero no cambiarlo. Créala con permiso de escritura («Contents: Read and write»).', 403);
      } catch (e) { token = prev; throw e; }
      (remember ? localStorage : sessionStorage).setItem(KEY, token);
      return true;
    },
    checkKeyShape,
    async hasPassword() { return !!(await readLlave()); },
    async loginPassword(password, remember) {
      const l = await readLlave();
      if (!l) throw new GHError('Todavía no hay contraseña. Entra con la llave de GitHub para crearla.', 0);
      let t;
      try {
        const key = await deriveKey(password, unb64(l.salt), l.iter);
        t = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(l.iv) }, key, unb64(l.data)));
      } catch { throw new GHError('Contraseña incorrecta.', 0); }
      try { return await this.login(t, remember); }
      catch (e) { if (e.status === 401) throw new GHError('La contraseña es correcta, pero la llave de GitHub guardada ha caducado. Entra con una llave nueva y vuelve a poner tu contraseña.', 401); throw e; }
    },
    async setPassword(password) {
      if (!token) throw new GHError('Primero entra como profe.', 401);
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, salt, ITER);
      const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(token)));
      const body = { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(data), updatedAt: now() };
      await commit({ files: [{ path: LLAVE, bytes: enc.encode(JSON.stringify(body, null, 2) + '\n') }], message: 'Contraseña del profe actualizada' });
    },
    logout() { token = null; sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); cache = null; },

    // Lista pública: la lee cualquiera desde la propia web (sin llave).
    async publicList() {
      const r = await fetch(`${C.base}webs.json?t=${Math.floor(Date.now() / 30000)}`, { cache: 'no-store' });
      if (!r.ok) return [];
      return ((await r.json()).webs || []);
    },
    async list() {
      const snap = await snapshot(true);
      return (await readWebs(snap)).map((w) => ({ ...w, ...stats(filesOf(snap, w.slug)) }));
    },
    async get(slug) {
      const { snap, w } = await findWeb(slug);
      const files = filesOf(snap, slug);
      const commits = await gh(`/commits?sha=${C.branch}&path=${encodeURIComponent('s/' + slug)}&per_page=30`);
      const deploys = commits.map((c) => ({ id: c.sha.slice(0, 7), sha: c.sha, message: c.commit.message.replace(/^«[^»]*»: /, ''), createdAt: c.commit.author.date }));
      return { ...w, ...stats(files), files, deploys, published: deploys[0]?.id };
    },
    async readText(slug, path) {
      const snap = await snapshot();
      const e = snap.tree.get(`s/${slug}/${path}`);
      return e ? dec.decode(await blobBytes(e.sha)) : null;
    },

    async create({ name, description = '', owner = '' }, items, onProgress) {
      const snap = await snapshot(true);
      const webs = await readWebs(snap);
      const base = slugify(name) || 'mi-web';
      if (base.length < 2) throw new GHError('Escribe un nombre con al menos 2 letras o números.', 400);
      let slug = base;
      for (let i = 2; webs.some((w) => w.slug === slug) || [...snap.tree.keys()].some((p) => p.startsWith(`s/${slug}/`)); i++) slug = `${base}-${i}`;
      const prep = items ? await prepare(items) : { files: [], skipped: [] };
      const files = prep.files.map((f) => ({ path: `s/${slug}/${f.path}`, bytes: f.bytes }));
      const st = stats(prep.files.map((f) => ({ path: f.path, size: f.bytes.length })));
      const t = now();
      const meta = { slug, name: name.trim().slice(0, 60), description: description.trim().slice(0, 300), owner: owner.trim().slice(0, 60), createdAt: t, updatedAt: t,
        ...st, message: files.length ? `Primera versión (${files.length} archivos)` : 'Web creada', source: 'carpeta' };
      await commit({ files, websFn: (ws) => [...ws.filter((w) => w.slug !== slug), meta], message: `«${meta.name}»: ${meta.message}`, onProgress });
      return { ...meta, skipped: prep.skipped };
    },
    async deploy(slug, items, mode, onProgress) {
      const { snap, w } = await findWeb(slug);
      const prep = await prepare(items);
      if (!prep.files.length) throw new GHError('No había archivos que subir.', 400);
      const files = prep.files.map((f) => ({ path: `s/${slug}/${f.path}`, bytes: f.bytes }));
      const keep = new Set(files.map((f) => f.path));
      const remove = mode === 'replace' ? filesOf(snap, slug).map((f) => `s/${slug}/${f.path}`).filter((p) => !keep.has(p)) : [];
      const message = mode === 'replace' ? `Subida de ${files.length} archivo${files.length > 1 ? 's' : ''}` : `Añade ${files.length} archivo${files.length > 1 ? 's' : ''}`;
      const st = afterStats(snap, slug, files, remove, mode === 'replace');
      await commit({ files, remove, message: `«${w.name}»: ${message}`, onProgress,
        websFn: (ws) => touch(ws, slug, { ...st, updatedAt: now(), message, source: mode === 'replace' ? 'carpeta' : 'archivos' }) });
      return { uploaded: files.map((f) => f.path), skipped: prep.skipped };
    },
    async saveText(slug, path, text) {
      if (!okPath(path)) throw new GHError('Ese nombre de archivo no es válido.', 400);
      const { snap, w } = await findWeb(slug);
      const files = [{ path: `s/${slug}/${path}`, bytes: enc.encode(text) }];
      const message = `Edita ${path}`;
      const st = afterStats(snap, slug, files, [], false);
      await commit({ files, message: `«${w.name}»: ${message}`, websFn: (ws) => touch(ws, slug, { ...st, updatedAt: now(), message, source: 'editor' }) });
    },
    async removeFile(slug, path) {
      const { snap, w } = await findWeb(slug);
      const full = `s/${slug}/${path}`;
      const message = `Borra ${path}`;
      const st = afterStats(snap, slug, [], [full], false);
      await commit({ remove: [full], message: `«${w.name}»: ${message}`, websFn: (ws) => touch(ws, slug, { ...st, updatedAt: now(), message, source: 'archivos' }) });
    },
    // Volver a una versión anterior: se reutiliza el contenido ya guardado en GitHub.
    async restore(slug, sha) {
      const { snap, w } = await findWeb(slug);
      const old = await gh(`/git/commits/${sha}`);
      const t = await gh(`/git/trees/${old.tree.sha}?recursive=1`);
      const pre = `s/${slug}/`;
      const oldFiles = t.tree.filter((e) => e.type === 'blob' && e.path.startsWith(pre));
      const keep = new Set(oldFiles.map((e) => e.path));
      const message = `Vuelve a la versión ${sha.slice(0, 7)}`;
      const st = stats(oldFiles.map((e) => ({ path: e.path.slice(pre.length), size: e.size })));
      // Entradas que apuntan al contenido antiguo (sin volver a subirlo)
      const entries = oldFiles.map((e) => ({ path: e.path, sha: e.sha }));
      const remove = filesOf(snap, slug).map((f) => pre + f.path).filter((p) => !keep.has(p));
      await commitRefs({ entries, remove, message: `«${w.name}»: ${message}`, websFn: (ws) => touch(ws, slug, { ...st, updatedAt: now(), message, source: 'restaurar' }) });
    },
    async update(slug, patch) {
      const { w } = await findWeb(slug);
      const clean = { name: (patch.name || '').trim().slice(0, 60) || w.name, description: (patch.description || '').trim().slice(0, 300), owner: (patch.owner || '').trim().slice(0, 60) };
      await commit({ message: `«${clean.name}»: Cambia los datos de la web`, websFn: (ws) => touch(ws, slug, clean) });
    },
    async remove(slug) {
      const { snap, w } = await findWeb(slug);
      await commit({ remove: filesOf(snap, slug).map((f) => `s/${slug}/${f.path}`), message: `«${w.name}»: Borra la web`, websFn: (ws) => ws.filter((x) => x.slug !== slug) });
    },

    // Estado de la publicación en GitHub Pages tras el último cambio.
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

  // Commit que reutiliza contenido existente (para volver a versiones anteriores)
  async function commitRefs({ entries, remove, websFn, message }) {
    for (let attempt = 0; ; attempt++) {
      const snap = await snapshot(true);
      const keep = new Set(entries.map((e) => e.path));
      const tree = entries.map((e) => ({ path: e.path, mode: '100644', type: 'blob', sha: e.sha }));
      for (const p of remove) if (snap.tree.has(p) && !keep.has(p)) tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
      const webs = websFn(await readWebs(snap)).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      tree.push({ path: 'webs.json', mode: '100644', type: 'blob', content: JSON.stringify({ webs }, null, 2) + '\n' });
      const t = await gh('/git/trees', { method: 'POST', body: { base_tree: snap.treeSha, tree } });
      const c = await gh('/git/commits', { method: 'POST', body: { message, tree: t.sha, parents: [snap.head] } });
      try {
        await gh(`/git/refs/heads/${C.branch}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
        cache = null;
        lastCommit = c.sha;
        return c.sha;
      } catch (e) {
        if (attempt < 2 && (e.status === 422 || e.status === 409)) continue;
        throw e;
      }
    }
  }
})();
