// Webs de la clase (versión en Internet): galería pública + panel del profe.
// Las webs se guardan en GitHub y se publican con GitHub Pages (ver gh.js).
const $app = document.getElementById('app');
let pending = null; // archivos soltados en la portada, esperando a crear la web

// ---------- Utilidades ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1).replace('.', ',')} KB` : `${(n / 1048576).toFixed(1).replace('.', ',')} MB`;
const fmtDate = (d) => new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function timeAgo(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 7) { const n = Math.floor(s / 86400); return `hace ${n} día${n > 1 ? 's' : ''}`; }
  return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
const siteUrl = (slug, { file = '' } = {}) => GH.siteUrl(slug, file ? encPath(file) : '');
const appUrl = GH.config.app;
const prettyUrl = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
function qrSrc(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }));
}
const repoHash = (slug, rest = '') => `#/r/${encodeURIComponent(slug)}${rest}`;
const TEXT_EXT = /\.(html?|css|m?js|json|txt|md|xml|csv|svg)$/i;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const ext = (p) => p.split('.').pop().toLowerCase();
const isAdmin = () => GH.isAdmin();
const onGithub = /\.github\.io$/i.test(location.hostname);

function avatar(name, cls = '') {
  let h = 0;
  for (const c of name) h = (h * 31 + c.codePointAt(0)) % 360;
  const letter = [...name.trim()][0]?.toUpperCase() || '?';
  return `<span class="avatar ${cls}" style="background:hsl(${h} 55% 36%)" aria-hidden="true">${esc(letter)}</span>`;
}
// Miniatura en vivo de la web. El iframe va aislado (sandbox) para que la web no pueda leer nada del panel.
function thumb(w, big = false) {
  return `<div class="thumb ${big ? 'big' : ''}" aria-hidden="true">${w.hasIndex
    ? `<iframe src="${esc(siteUrl(w.slug))}" sandbox="allow-scripts" loading="lazy" tabindex="-1" title=""></iframe>`
    : `<div class="thumb-empty">${avatar(w.name, 'lg')}<span>${w.fileCount ? 'Sin página principal' : 'Sin publicar'}</span></div>`}</div>`;
}
function fileIcon(p) {
  const e = ext(p);
  if (/^html?$/.test(e)) return '📄';
  if (e === 'css') return '🎨';
  if (/^m?js$|^json$/.test(e)) return '⚙️';
  if (/^(png|jpe?g|gif|webp|svg|ico|avif)$/.test(e)) return '🖼️';
  if (/^(mp3|wav|ogg)$/.test(e)) return '🎵';
  if (/^(mp4|webm)$/.test(e)) return '🎬';
  if (e === 'pdf') return '📕';
  if (/^(woff2?|ttf|otf)$/.test(e)) return '🔤';
  return '📎';
}
const sourceIcon = { carpeta: '📦', archivos: '➕', editor: '✏️', restaurar: '⏪' };

function toast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (isError ? ' error' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = ''), isError ? 7000 : 4000);
}
// Ejecuta una operación con GitHub y trata la llave caducada.
async function run(fn) {
  try { return await fn(); }
  catch (e) { if (e.status === 401) logout(true); throw e; }
}
const focusEl = (el) => { if (!el) return; el.tabIndex = -1; el.focus({ preventScroll: false }); };

// Tras cada cambio, GitHub Pages tarda un poco en publicarlo: lo mostramos en la cabecera.
function watchPublish() {
  const $s = document.getElementById('pub-state');
  $s.hidden = false;
  $s.className = 'pub-state building';
  $s.textContent = '⏳ Publicándose en Internet…';
  clearInterval(watchPublish.t);
  let tries = 0;
  watchPublish.t = setInterval(async () => {
    const st = await GH.pagesStatus();
    tries++;
    if (st === 'built' || st === null || tries > 60 || (st === 'unknown' && tries > 18)) {
      clearInterval(watchPublish.t);
      $s.className = 'pub-state done';
      $s.textContent = st === 'unknown' ? '✅ Guardado. En 1–2 minutos se verá en Internet.' : '✅ Ya está en Internet';
      setTimeout(() => ($s.hidden = true), 8000);
      $app.querySelectorAll('.thumb iframe').forEach((f) => (f.src = f.src.split('?')[0] + '?t=' + Date.now()));
    } else if (st === 'errored') {
      clearInterval(watchPublish.t);
      $s.className = 'pub-state error';
      $s.textContent = '⚠️ GitHub no pudo publicar el último cambio. Inténtalo otra vez.';
    }
  }, 5000);
}

// ---------- Diálogo accesible ----------
function ask({ title, text = '', html = '', label, type = 'text', value = '', placeholder = '', ok = 'Aceptar', danger = false, mustType, validate, error = '', check }) {
  const d = document.getElementById('dialog');
  const $in = document.getElementById('dlg-input');
  const $err = document.getElementById('dlg-error');
  const $ok = document.getElementById('dlg-ok');
  const $check = document.getElementById('dlg-check');
  document.getElementById('dlg-title').textContent = title;
  const $text = document.getElementById('dlg-text');
  if (html) $text.innerHTML = html; else $text.textContent = text;
  document.getElementById('dlg-field').hidden = !label;
  document.getElementById('dlg-label').textContent = label || '';
  $in.type = type; $in.value = value; $in.placeholder = placeholder;
  $in.autocomplete = type === 'password' ? 'current-password' : 'off';
  $err.textContent = error;
  if (error) $in.setAttribute('aria-invalid', 'true'); else $in.removeAttribute('aria-invalid');
  $in.setAttribute('aria-describedby', 'dlg-error');
  $check.hidden = !check;
  if (check) { document.getElementById('dlg-check-label').textContent = check; document.getElementById('dlg-check-input').checked = false; }
  $ok.textContent = ok;
  $ok.className = 'btn ' + (danger ? 'danger solid' : 'primary');
  $ok.disabled = false;
  const opener = document.activeElement;
  return new Promise((resolve) => {
    const finish = (result) => {
      d.removeEventListener('close', onClose);
      document.getElementById('dlg-form').onsubmit = null;
      document.getElementById('dlg-cancel').onclick = null;
      if (d.open) d.close();
      if (result === false) opener?.focus?.();
      resolve(result);
    };
    // El evento «close» llega un momento después: si la ventana ya se ha vuelto a abrir, es de la anterior y se ignora.
    const onClose = () => { if (!d.open) finish(false); };
    d.addEventListener('close', onClose);
    document.getElementById('dlg-cancel').onclick = () => finish(false);
    document.getElementById('dlg-form').onsubmit = (e) => {
      e.preventDefault();
      if (!label) return finish(true);
      const v = type === 'password' ? $in.value.trim() : $in.value.trim();
      const msg = mustType != null && v !== mustType ? `Escribe exactamente: ${mustType}` : validate ? validate(v) : (!v ? 'Este campo no puede estar vacío.' : '');
      if (msg) { $err.textContent = msg; $in.setAttribute('aria-invalid', 'true'); $in.focus(); return; }
      finish(check ? { value: v, checked: document.getElementById('dlg-check-input').checked } : v);
    };
    d.showModal();
    (label ? $in : danger ? document.getElementById('dlg-cancel') : $ok).focus();
  });
}

// ---------- Acceso del profe (contraseña propia; la llave de GitHub solo la primera vez) ----------
async function login() {
  let has = false;
  try { has = await GH.hasPassword(); } catch { /* sin conexión: se prueba con la llave */ }
  if (has) {
    let error = '';
    for (;;) {
      let useKey = false;
      const p = ask({
        title: 'Acceso del profe',
        html: 'Escribe tu <b>contraseña</b> para crear y cambiar webs.<br><small>¿La has olvidado? <a href="#" id="usar-llave">Entra con la llave de GitHub</a> y pon una nueva.</small>',
        label: 'Contraseña', type: 'password', ok: 'Entrar', error,
        check: 'Recordarme en este dispositivo (no lo marques en ordenadores compartidos)',
      });
      document.getElementById('usar-llave').onclick = (e) => { e.preventDefault(); useKey = true; document.getElementById('dialog').close(); };
      const r = await p;
      if (useKey) break;
      if (!r) return false;
      try {
        await GH.loginPassword(r.value, r.checked);
        renderHeader();
        toast('¡Hola, profe! Ya puedes crear y cambiar webs.');
        return true;
      } catch (err) { error = err.message; if (err.status === 401) break; }
    }
  }
  return loginWithKey(has);
}
async function loginWithKey(hadPassword) {
  let error = '';
  for (;;) {
    const r = await ask({
      title: hadPassword ? 'Nueva contraseña: entra con tu llave' : 'Primera vez: entra con tu llave',
      html: 'Pega tu <b>llave de GitHub</b> (empieza por <code>github_pat_</code>). Solo hace falta esta vez: después eliges <b>tu propia contraseña</b> y entrarás siempre con ella, desde cualquier dispositivo.',
      label: 'Llave de GitHub', type: 'password', placeholder: 'github_pat_…', ok: 'Siguiente', error,
      check: 'Recordarme en este dispositivo (no lo marques en ordenadores compartidos)',
    });
    if (!r) return false;
    try { await GH.login(r.value, r.checked); break; } catch (err) { error = err.message; }
  }
  renderHeader();
  if (await choosePassword()) toast('¡Listo! A partir de ahora entra con tu contraseña.');
  else toast('Has entrado con la llave. Puedes poner tu contraseña con el botón 🔑.');
  return true;
}
async function choosePassword() {
  const pw = await ask({
    title: 'Elige tu contraseña',
    html: 'La que tú quieras, de <b>al menos 10 caracteres</b>. Con ella solo tú podrás hacer cambios.<br><small>Que no sea fácil de adivinar: mejor una frase, por ejemplo «la-clase-de-5B-vuela».</small>',
    label: 'Contraseña nueva', type: 'password', ok: 'Siguiente',
    validate: (v) => (v.length < 10 ? 'Tiene que tener al menos 10 caracteres.' : ''),
  });
  if (!pw) return false;
  const again = await ask({
    title: 'Repite la contraseña', text: 'Escríbela otra vez para comprobar que no hay ningún error.',
    label: 'Repite la contraseña', type: 'password', ok: 'Guardar contraseña',
    validate: (v) => (v !== pw ? 'No coincide con la anterior. Escríbela otra vez.' : ''),
  });
  if (!again) return false;
  try { await run(() => GH.setPassword(pw)); return true; }
  catch (e) { toast(e.message, true); return false; }
}
function logout(expired = false) {
  GH.logout();
  renderHeader();
  if (expired) toast('Tu acceso ha caducado. Vuelve a entrar.', true);
  else toast('Has salido del modo profe.');
  route();
}
function renderHeader() {
  const $a = document.getElementById('top-actions');
  if (isAdmin()) {
    $a.innerHTML = `
      <a class="btn top-ghost" href="#/clase" aria-label="Compartir con la clase"><span aria-hidden="true">📣</span> <span class="hide-sm" aria-hidden="true">Compartir con la clase</span></a>
      <a class="btn primary" href="#/nuevo"><span aria-hidden="true">＋</span> Nueva web</a>
      <button class="btn top-ghost" id="change-pw" title="Cambiar mi contraseña"><span aria-hidden="true">🔑</span><span class="sr-only">Cambiar mi contraseña</span></button>
      <button class="btn top-ghost" id="logout" title="Salir del modo profe"><span aria-hidden="true">🚪</span><span class="sr-only">Salir del modo profe</span></button>`;
    document.getElementById('logout').onclick = () => logout();
    document.getElementById('change-pw').onclick = async () => { if (await choosePassword()) toast('Contraseña cambiada. La anterior ya no sirve.'); };
  } else {
    $a.innerHTML = '<button class="btn top-ghost" id="login-btn"><span aria-hidden="true">🔐</span> Soy el profe</button>';
    document.getElementById('login-btn').onclick = async () => { if (await login()) route(); };
  }
}
async function requireAdmin() {
  if (isAdmin()) return true;
  if (await login()) return true;
  location.hash = '#/';
  return false;
}

// ---------- Recoger archivos (soltar, elegir archivos, elegir carpeta) ----------
function stripRoot(items) {
  const tops = new Set(items.map((i) => i.path.split('/')[0]));
  if (tops.size === 1 && items.every((i) => i.path.includes('/'))) return items.map((i) => ({ ...i, path: i.path.split('/').slice(1).join('/') }));
  return items;
}
function readEntry(entry, base) {
  return new Promise((resolve) => {
    if (entry.isFile) entry.file((f) => resolve([{ file: f, path: base + f.name }]), () => resolve([]));
    else if (entry.isDirectory) {
      const reader = entry.createReader();
      const all = [];
      const next = () => reader.readEntries(async (batch) => {
        if (!batch.length) resolve((await Promise.all(all.map((e) => readEntry(e, base + entry.name + '/')))).flat());
        else { all.push(...batch); next(); }
      }, () => resolve([]));
      next();
    } else resolve([]);
  });
}
const clean = (items) => items.filter((i) => !i.path.split('/').some((p) => p.startsWith('.')));
function setupDrop(root, onFiles) {
  const $drop = root.querySelector('.drop');
  const $files = root.querySelector('[data-pick=files]');
  const $folder = root.querySelector('[data-pick=folder]');
  root.querySelector('[data-open=files]')?.addEventListener('click', () => $files.click());
  root.querySelector('[data-open=folder]')?.addEventListener('click', () => $folder.click());
  const pick = (input, isFolder) => input?.addEventListener('change', () => {
    const items = [...input.files].map((f) => ({ file: f, path: f.webkitRelativePath || f.name }));
    input.value = '';
    if (items.length) onFiles(clean(isFolder ? stripRoot(items) : items));
  });
  pick($files, false);
  pick($folder, true);
  $drop.addEventListener('dragover', (e) => { e.preventDefault(); $drop.classList.add('over'); });
  $drop.addEventListener('dragleave', (e) => { if (!$drop.contains(e.relatedTarget)) $drop.classList.remove('over'); });
  $drop.addEventListener('drop', async (e) => {
    e.preventDefault();
    $drop.classList.remove('over');
    const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    let items = [];
    if (entries.length) for (const en of entries) items.push(...await readEntry(en, ''));
    else items = [...e.dataTransfer.files].map((f) => ({ file: f, path: f.name }));
    if (entries.length === 1 && entries[0].isDirectory) items = stripRoot(items);
    items = clean(items);
    if (items.length) onFiles(items); else toast('No había archivos que subir.', true);
  });
}
const dropHtml = ({ title, sub, folderFirst = true, extra = '' }) => `
  <div class="drop">
    <span class="drop-ico" aria-hidden="true">🚀</span>
    <p class="big-text">${title}</p>
    <p class="muted small">${sub}</p>
    <div class="actions">
      ${folderFirst ? `<button class="btn primary" type="button" data-open="folder"><span aria-hidden="true">📁</span> Elegir carpeta</button>
      <button class="btn" type="button" data-open="files"><span aria-hidden="true">📄</span> Elegir archivos o .zip</button>`
      : `<button class="btn primary" type="button" data-open="files"><span aria-hidden="true">📄</span> Elegir archivos</button>
      <button class="btn" type="button" data-open="folder"><span aria-hidden="true">📁</span> Elegir carpeta</button>`}
      ${extra}
    </div>
    <input type="file" data-pick="files" multiple hidden>
    <input type="file" data-pick="folder" webkitdirectory hidden>
  </div>
  <div class="progress" hidden>
    <p class="progress-text" aria-live="polite"></p>
    <div class="bar" role="progressbar" aria-label="Progreso de la subida" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div></div></div>
  </div>`;

// Muestra el progreso de una subida dentro de "root" mientras se ejecuta fn(onProgress).
async function withProgress(root, count, fn) {
  const $p = root?.querySelector('.progress');
  const $bar = $p?.querySelector('[role=progressbar]');
  const $txt = $p?.querySelector('.progress-text');
  if ($p) { $p.hidden = false; $txt.textContent = `Preparando ${plural(count, 'archivo', 'archivos')}…`; $bar.firstElementChild.style.width = '0%'; }
  root?.querySelectorAll('.drop button, button[type=submit]').forEach((b) => (b.disabled = true));
  try {
    return await run(() => fn((done, total) => {
      if (!$p) return;
      const pct = Math.round((done / total) * 100);
      $bar.firstElementChild.style.width = pct + '%';
      $bar.setAttribute('aria-valuenow', pct);
      $txt.textContent = done < total ? `Subiendo ${done} de ${total}…` : 'Guardando la versión…';
    }));
  } finally {
    root?.querySelectorAll('.drop button, button[type=submit]').forEach((b) => (b.disabled = false));
    if ($p) $p.hidden = true;
  }
}
const skippedMsg = (r) => r.skipped?.length ? ` (${plural(r.skipped.length, 'archivo no se subió', 'archivos no se subieron')} porque su nombre no es válido)` : '';

// ---------- Rutas ----------
let firstRender = true;
async function route() {
  const hash = location.hash.slice(1) || '/';
  const parts = hash.split('/');
  const [, page, slug, sub] = parts;
  if (page === 'clase') await viewClase();
  else if (page === 'nuevo') { if (await requireAdmin()) await viewNew(); else return; }
  else if (page === 'r' && slug) {
    if (!(await requireAdmin())) return;
    if (sub === 'editar') await viewEditor(decodeURIComponent(slug), decodeURIComponent(parts.slice(4).join('/')));
    else await viewRepo(decodeURIComponent(slug), sub || 'resumen');
  } else await viewList();
  const h1 = $app.querySelector('h1');
  if (h1) {
    document.title = `${h1.dataset.title || h1.textContent.trim()} · Webs de la clase`;
    const typing = $app.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (!firstRender && !route.keepScroll) window.scrollTo(0, 0);
    if (!firstRender && !typing) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  }
  route.keepScroll = false;
  firstRender = false;
}
window.addEventListener('hashchange', route);

// Ajusta las miniaturas (iframes de 1280px) al ancho de su tarjeta.
const thumbObserver = new ResizeObserver((entries) => {
  for (const e of entries) e.target.style.setProperty('--s', e.contentRect.width / 1280);
});
new MutationObserver(() => $app.querySelectorAll('.thumb:not([data-fit])').forEach((t) => { t.dataset.fit = '1'; thumbObserver.observe(t); }))
  .observe($app, { childList: true, subtree: true });

renderHeader();
route();

// ---------- Portada ----------
async function viewList() {
  const admin = isAdmin();
  $app.innerHTML = admin ? `
    <section class="hero">
      <h1>Publica una web <span class="hl">arrastrando una carpeta</span></h1>
      <p class="lead">Suelta aquí la carpeta de la web. En un minuto tendrá un enlace que cualquiera puede abrir desde cualquier sitio.</p>
      <div class="hero-drop">${dropHtml({
        title: 'Arrastra aquí la carpeta de la web',
        sub: 'Tiene que tener un archivo <code>index.html</code>. También vale un .zip.',
        extra: '<a class="btn ghost" href="#/nuevo">Empezar desde cero</a>',
      })}</div>
    </section>
    <div class="share-strip">
      <span aria-hidden="true">📣</span>
      <p>Tus alumnos entran en <b class="mono">${esc(prettyUrl(appUrl))}</b> desde cualquier sitio.</p>
      <a class="btn sm primary" href="#/clase">Mostrar el código QR a la clase</a>
    </div>` : `
    <section class="hero kids">
      <h1>Webs de <span class="hl">la clase</span></h1>
      <p class="lead">Toca una web para abrirla.</p>
    </section>`;
  $app.insertAdjacentHTML('beforeend', `
    <section aria-labelledby="explora">
      <div class="section-head">
        <h2 id="explora">${admin ? 'Tus webs' : 'Todas las webs'}</h2>
        <div class="search-wrap">
          <span aria-hidden="true">🔎</span>
          <label for="q" class="sr-only">Buscar webs</label>
          <input class="search" id="q" type="search" placeholder="Buscar una web" autocomplete="off">
        </div>
      </div>
      <p id="count" class="sr-only" aria-live="polite"></p>
      <div id="list"><p class="muted">Cargando…</p></div>
    </section>`);
  if (admin) setupDrop($app.querySelector('.hero-drop'), (items) => { pending = items; location.hash = '#/nuevo'; });
  const $list = document.getElementById('list');
  let all = [];
  try { all = admin ? await run(() => GH.list()) : (await GH.publicList()).filter((w) => w.hasIndex); }
  catch (e) { $list.innerHTML = `<div class="empty"><span class="ico" aria-hidden="true">⚠️</span><p>${esc(e.message)}</p></div>`; return; }
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const show = (q = '') => {
    const webs = all.filter((w) => !q || norm(`${w.name} ${w.description} ${w.owner}`).includes(norm(q)));
    document.getElementById('count').textContent = plural(webs.length, 'web encontrada', 'webs encontradas');
    $list.innerHTML = webs.length ? `<ul class="grid">${webs.map((w) => `
      <li><article class="site">
        ${thumb(w)}
        <div class="site-body">
          <h3><a href="${admin ? repoHash(w.slug) : esc(siteUrl(w.slug))}">${esc(w.name)}</a></h3>
          ${w.description ? `<p class="site-desc">${esc(w.description)}</p>` : ''}
          <p class="meta">${w.owner ? `${esc(w.owner)} · ` : ''}${w.fileCount ? `Actualizada ${timeAgo(w.updatedAt)}` : 'Sin publicar'}</p>
        </div>
      </article></li>`).join('')}</ul>` :
      q ? `<div class="empty"><span class="ico" aria-hidden="true">🤔</span>No hay ninguna web que coincida con «${esc(q)}».</div>`
        : `<div class="empty"><span class="ico" aria-hidden="true">🌱</span><p>${admin ? 'Todavía no hay ninguna web. ¡Suelta una carpeta arriba!' : 'Todavía no hay webs. ¡Pronto habrá!'}</p></div>`;
  };
  let t;
  document.getElementById('q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => show(e.target.value.trim()), 150); });
  show();
}

// ---------- Compartir con la clase (para proyectar) ----------
async function viewClase() {
  const url = appUrl;
  let webs = [];
  try { webs = (await GH.publicList()).filter((w) => w.hasIndex); } catch {}
  $app.innerHTML = `
    <div class="clase">
      <h1 data-title="Compartir con la clase">Entra en las webs de la clase</h1>
      ${onGithub ? '' : `<div class="notice warn" role="note"><span class="ico" aria-hidden="true">🧪</span>
        <div><p>Estás viendo una copia de prueba en este ordenador. La dirección para los alumnos será la de GitHub Pages.</p></div></div>`}
      <div class="clase-main">
        <img class="qr big" src="${qrSrc(url)}" alt="Código QR para abrir ${esc(prettyUrl(url))}" width="320" height="320">
        <div>
          <p class="clase-step"><span aria-hidden="true">📷</span> Escanea el código con la cámara</p>
          <p class="clase-or">o escribe en el navegador:</p>
          <p class="clase-url">${esc(prettyUrl(url))}</p>
          <p class="muted">Funciona desde cualquier sitio: en clase, en casa o con datos del móvil.</p>
          <div class="actions">
            <button class="btn" id="copy"><span aria-hidden="true">📋</span> Copiar enlace</button>
            <button class="btn" id="full"><span aria-hidden="true">⛶</span> Pantalla completa</button>
          </div>
        </div>
      </div>
      ${webs.length ? `<h2 class="clase-sub">O ve directo a una web</h2>
      <ul class="qr-grid">${webs.map((w) => `<li>
        <img class="qr" src="${qrSrc(siteUrl(w.slug))}" alt="" width="150" height="150" loading="lazy">
        <a href="${esc(siteUrl(w.slug))}">${esc(w.name)}</a>
      </li>`).join('')}</ul>` : ''}
    </div>`;
  document.getElementById('copy').onclick = () => navigator.clipboard.writeText(url).then(() => toast('Enlace copiado'), () => toast('No se pudo copiar', true));
  document.getElementById('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
}

// ---------- Crear web (profe) ----------
const NAMES = ['estrella', 'cometa', 'planeta', 'galaxia', 'arcoiris', 'volcan', 'delfin', 'cohete', 'girasol', 'brujula'];
const ADJ = ['azul', 'verde', 'brillante', 'veloz', 'sonriente', 'curiosa', 'valiente', 'feliz'];
const randomName = () => `${NAMES[Math.floor(Math.random() * NAMES.length)]}-${ADJ[Math.floor(Math.random() * ADJ.length)]}-${Math.floor(100 + Math.random() * 900)}`;
async function viewNew() {
  const suggestion = randomName();
  const files = pending;
  const hasIndex = files?.some((i) => /^index\.html?$/i.test(i.path));
  $app.innerHTML = `
    <a class="back" href="#/"><span aria-hidden="true">←</span> Volver al inicio</a>
    <div class="form-card">
      <h1>${files ? 'Último paso: publica la web' : 'Nueva web'}</h1>
      <p class="muted" style="margin:6px 0 24px">${files ? 'Ponle nombre y en un minuto estará en Internet.' : 'Crea una web vacía. Luego podrás subir archivos o escribirlos aquí mismo.'}</p>
      ${files ? `<div class="notice ${hasIndex ? 'ok' : 'warn'}" role="note" style="margin:0 0 20px">
        <span class="ico" aria-hidden="true">${hasIndex ? '📦' : '💡'}</span>
        <div><p><b>${plural(files.length, 'archivo listo', 'archivos listos')} para publicar</b> (${fmtSize(files.reduce((n, i) => n + i.file.size, 0))}).</p>
        ${hasIndex || files.some((i) => /\.zip$/i.test(i.path)) ? '' : '<p>No hemos visto un <code>index.html</code>: es la página que se abre al entrar. Puedes publicar igualmente y crearlo después.</p>'}
        <button type="button" class="btn sm" id="discard">Quitar estos archivos</button></div>
      </div>` : ''}
      <form class="card" id="f" novalidate>
        <div class="field">
          <label for="name">Nombre de la web</label>
          <input id="name" type="text" maxlength="60" placeholder="Por ejemplo: El sistema solar" aria-describedby="name-hint name-err" autocomplete="off">
          <div class="hint" id="name-hint">Si lo dejas vacío, se llamará <b>${esc(suggestion)}</b>. Estará en:<br><span class="url-preview" id="preview">${esc(prettyUrl(siteUrl(suggestion)))}</span></div>
          <p class="field-error" id="name-err" role="alert"></p>
        </div>
        <div class="field">
          <label for="description">¿De qué trata? <span class="opt">(opcional)</span></label>
          <textarea id="description" maxlength="300" placeholder="Una frase para que los alumnos sepan qué van a encontrar"></textarea>
        </div>
        <div class="field">
          <label for="owner">Autor o grupo <span class="opt">(opcional)</span></label>
          <input id="owner" type="text" maxlength="60" placeholder="Por ejemplo: 5.º B o Grupo 3">
        </div>
        <div class="actions">
          <button class="btn primary big" type="submit">${files ? '<span aria-hidden="true">🚀</span> Publicar' : 'Crear web <span aria-hidden="true">→</span>'}</button>
          <a class="btn" href="#/">Cancelar</a>
        </div>
        <div class="progress" hidden>
          <p class="progress-text" aria-live="polite"></p>
          <div class="bar" role="progressbar" aria-label="Progreso de la subida" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div></div></div>
        </div>
      </form>
    </div>`;
  const $name = document.getElementById('name');
  document.getElementById('discard')?.addEventListener('click', () => { pending = null; viewNew(); });
  $name.addEventListener('input', () => {
    document.getElementById('preview').textContent = prettyUrl(siteUrl(GH.slugify($name.value) || suggestion));
    clearErr($name, 'name-err');
  });
  $name.focus();
  const $f = document.getElementById('f');
  $f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($name.value.trim() && GH.slugify($name.value).length < 2) return setErr($name, 'name-err', 'Escribe un nombre con al menos 2 letras o números, o déjalo vacío.').focus();
    const body = { name: $name.value.trim() || suggestion, description: document.getElementById('description').value, owner: document.getElementById('owner').value };
    try {
      const w = await withProgress($f, files?.length || 0, (onProgress) => GH.create(body, files, onProgress));
      pending = null;
      toast(files ? `🚀 ¡Web guardada!${skippedMsg(w)}` : '¡Web creada! Ahora súbele archivos.');
      watchPublish();
      location.hash = repoHash(w.slug);
    } catch (err) { setErr($name, 'name-err', err.message).focus(); }
  });
}
function setErr(input, id, msg) { document.getElementById(id).textContent = msg; input.setAttribute('aria-invalid', 'true'); return input; }
function clearErr(input, id) { document.getElementById(id).textContent = ''; input.removeAttribute('aria-invalid'); }

// ---------- Una web (profe) ----------
const TABS = [['resumen', 'Resumen'], ['despliegues', 'Versiones'], ['archivos', 'Archivos'], ['ajustes', 'Ajustes']];
async function viewRepo(slug, tab) {
  let repo;
  try { repo = await run(() => GH.get(slug)); }
  catch (e) {
    $app.innerHTML = `<div class="empty"><span class="ico" aria-hidden="true">🔍</span><h1 style="font-size:1.4rem">No encontramos esa web</h1><p>${esc(e.message)}</p><div class="actions"><a class="btn primary" href="#/">Ir al inicio</a></div></div>`;
    return;
  }
  const url = siteUrl(slug);
  if (!TABS.some(([t]) => t === tab)) tab = 'resumen';
  $app.innerHTML = `
    <a class="back" href="#/"><span aria-hidden="true">←</span> Todas las webs</a>
    <header class="repo-head">
      ${avatar(repo.name, 'lg')}
      <div class="info">
        <h1 data-title="${esc(repo.name)}">${esc(repo.name)}</h1>
        <a class="site-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(prettyUrl(url))} <span aria-hidden="true">↗</span><span class="sr-only">(se abre en otra pestaña)</span></a>
      </div>
      <div class="head-actions">
        <a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener">Abrir web <span aria-hidden="true">↗</span><span class="sr-only">(se abre en otra pestaña)</span></a>
      </div>
    </header>
    <nav class="tabs" aria-label="Secciones de la web">
      ${TABS.map(([t, label]) => `<a href="${repoHash(slug, t === 'resumen' ? '' : '/' + t)}" ${t === tab ? 'aria-current="page"' : ''}>${label}${t === 'despliegues' ? ` <span class="count">${repo.deploys.length}</span>` : ''}</a>`).join('')}
    </nav>
    <div id="tab"></div>`;
  const $tab = document.getElementById('tab');
  const ctx = { slug, repo, url, $tab, refresh: async (focusSel) => { route.keepScroll = true; await viewRepo(slug, tab); focusEl($app.querySelector(focusSel || '.tab-title')); } };
  ({ resumen: tabResumen, despliegues: tabDeploys, archivos: tabFiles, ajustes: tabSettings })[tab](ctx);
}

// --- Resumen ---
function tabResumen(ctx) {
  const { slug, repo, url, $tab } = ctx;
  $tab.innerHTML = `
    <h2 class="sr-only tab-title">Resumen</h2>
    <section class="card prod" aria-labelledby="h-prod">
      ${thumb(repo, true)}
      <div class="prod-info">
        <h3 id="h-prod" class="eyebrow">Versión publicada</h3>
        ${repo.fileCount ? `
          <p class="prod-msg"><span aria-hidden="true">${sourceIcon[repo.source] || '📦'}</span> ${esc(repo.message || 'Publicada')}</p>
          <p class="muted small">Actualizada ${timeAgo(repo.updatedAt)} · ${plural(repo.fileCount, 'archivo', 'archivos')} · ${fmtSize(repo.size)}${repo.published ? ` · versión <code>${esc(repo.published)}</code>` : ''}</p>`
        : '<p class="prod-msg">Todavía no has publicado nada</p><p class="muted small">Sube la carpeta de la web para que aparezca aquí.</p>'}
        <div class="share">
          <div class="link-box" id="link">${esc(url)}</div>
          <button class="btn" id="copy"><span aria-hidden="true">📋</span> Copiar enlace</button>
        </div>
        <div class="qr-inline">
          <img class="qr" src="${qrSrc(url)}" alt="Código QR de ${esc(repo.name)}" width="120" height="120">
          <p class="muted small">Cualquiera puede escanear este código para abrir esta web directamente.</p>
        </div>
      </div>
    </section>
    ${repo.fileCount && !repo.hasIndex ? `
      <div class="notice warn" role="note">
        <span class="ico" aria-hidden="true">💡</span>
        <div><p><b>La web aún no tiene página principal</b>, así que los alumnos no la verán en la lista. Tiene que haber un archivo llamado <code>index.html</code>.</p>
        <div class="actions"><a class="btn sm primary" href="${repoHash(slug, '/editar/index.html')}">Crear index.html ahora</a></div></div>
      </div>` : ''}
    <section class="card" aria-labelledby="h-deploy">
      <h3 id="h-deploy" class="card-title"><span aria-hidden="true">🚀</span> Publicar una versión nueva</h3>
      <p class="card-sub">Suelta la carpeta completa de la web: sustituirá a la versión actual. La anterior queda guardada en <a href="${repoHash(slug, '/despliegues')}">Versiones</a> por si quieres volver atrás.</p>
      <div id="deploy-zone">${dropHtml({ title: 'Arrastra aquí la carpeta actualizada', sub: 'o un .zip con toda la web' })}</div>
      <p class="muted small" style="margin-top:12px">¿Solo quieres cambiar un archivo? Hazlo en <a href="${repoHash(slug, '/archivos')}">Archivos</a>.</p>
    </section>`;
  document.getElementById('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast('Enlace copiado. ¡Ya puedes pegarlo donde quieras!'); }
    catch { getSelection().selectAllChildren(document.getElementById('link')); toast('Pulsa Ctrl+C (o ⌘+C) para copiarlo'); }
  };
  const $zone = document.getElementById('deploy-zone');
  setupDrop($zone, async (items) => {
    const has = items.some((i) => /^index\.html?$/i.test(i.path) || /\.zip$/i.test(i.path));
    const ok = await ask({
      title: 'Publicar versión nueva',
      text: `Vas a publicar ${plural(items.length, 'archivo', 'archivos')}. La web pasará a tener exactamente estos archivos.${has ? '' : '\n\nOjo: no vemos ningún index.html.'}\nLa versión actual quedará guardada en Versiones.`,
      ok: 'Publicar',
    });
    if (!ok) return;
    try {
      const r = await withProgress($zone, items.length, (p) => GH.deploy(slug, items, 'replace', p));
      toast(`🚀 ¡Versión nueva guardada!${skippedMsg(r)}`);
      watchPublish();
      ctx.refresh('#h-prod');
    } catch (err) { toast(err.message, true); }
  });
}

// --- Versiones ---
function tabDeploys(ctx) {
  const { slug, repo, $tab } = ctx;
  $tab.innerHTML = `
    <section class="card" aria-labelledby="h-deploys">
      <h2 id="h-deploys" class="card-title tab-title"><span aria-hidden="true">🕒</span> Historial de versiones</h2>
      <p class="card-sub">Cada vez que subes o cambias algo se guarda una versión. Puedes volver a cualquiera: la actual tampoco se pierde.</p>
      ${repo.deploys.length ? `<ol class="deploys">${repo.deploys.map((d, i) => {
        const live = i === 0;
        return `<li class="${live ? 'live' : ''}">
          <span class="dot" aria-hidden="true"></span>
          <div class="d-main">
            <p class="d-msg">${live ? '<span class="badge">Publicada</span> ' : ''}${esc(d.message)}</p>
            <p class="muted small"><time datetime="${esc(d.createdAt)}" title="${esc(fmtDate(d.createdAt))}">${timeAgo(d.createdAt)}</time> · <code>${esc(d.id)}</code></p>
          </div>
          <div class="ops">
            <a class="btn sm" href="${esc(GH.versionUrl(slug, d.sha))}" target="_blank" rel="noopener">Ver archivos<span class="sr-only"> de la versión ${esc(d.id)} (se abre en GitHub)</span></a>
            ${!live ? `<button class="btn sm primary" data-publish="${esc(d.sha)}">Volver a esta<span class="sr-only"> versión ${esc(d.id)}</span></button>` : ''}
          </div>
        </li>`;
      }).join('')}</ol>` : '<div class="empty" style="border:0;padding:24px"><span class="ico" aria-hidden="true">🫙</span>Aún no hay versiones.</div>'}
    </section>`;
  $tab.querySelectorAll('[data-publish]').forEach((b) => b.onclick = async () => {
    const d = repo.deploys.find((x) => x.sha === b.dataset.publish);
    const ok = await ask({ title: '¿Volver a esta versión?', text: `La web volverá a mostrar la versión «${d.message}» (${timeAgo(d.createdAt)}). La actual no se pierde: seguirá en la lista.`, ok: 'Sí, volver a ella' });
    if (!ok) return;
    try {
      await run(() => GH.restore(slug, d.sha));
      toast('✅ Versión recuperada');
      watchPublish();
      ctx.refresh('.deploys .live .d-msg');
    } catch (err) { toast(err.message, true); }
  });
}

// --- Archivos ---
function tabFiles(ctx) {
  const { slug, repo, $tab } = ctx;
  $tab.innerHTML = `
    <section class="card" aria-labelledby="h-add">
      <h2 id="h-add" class="card-title tab-title"><span aria-hidden="true">➕</span> Añadir o cambiar archivos</h2>
      <p class="card-sub">Se suman a los que ya hay (si uno se llama igual, se sustituye). Cada cambio se guarda como versión nueva.</p>
      <div id="add-zone">${dropHtml({ title: 'Arrastra aquí archivos sueltos', sub: 'imágenes, páginas nuevas, estilos…', folderFirst: false,
        extra: '<button class="btn" type="button" id="new-file"><span aria-hidden="true">✏️</span> Escribir un archivo</button>' })}</div>
    </section>
    <section class="card" aria-labelledby="h-files">
      <h2 id="h-files" class="card-title"><span aria-hidden="true">🗂️</span> Archivos publicados</h2>
      ${repo.files.length ? `<ul class="files">${repo.files.map((f) => `
        <li>
          <span class="fi" aria-hidden="true">${fileIcon(f.path)}</span>
          <span class="fname">
            <a href="${esc(siteUrl(slug, { file: f.path }))}" target="_blank" rel="noopener">${esc(f.path)}<span class="sr-only"> (se abre en otra pestaña)</span></a>
            <span class="fmeta">${fmtSize(f.size)}</span>
          </span>
          <span class="ops">
            ${TEXT_EXT.test(f.path) ? `<a class="btn sm" href="${repoHash(slug, '/editar/' + encPath(f.path))}">Editar<span class="sr-only"> ${esc(f.path)}</span></a>` : ''}
            <button class="btn sm danger" data-del="${esc(f.path)}">Borrar<span class="sr-only"> ${esc(f.path)}</span></button>
          </span>
        </li>`).join('')}</ul>` :
        '<div class="empty" style="border:0;padding:24px"><span class="ico" aria-hidden="true">🫙</span>Todavía no hay archivos.</div>'}
    </section>`;
  const $zone = document.getElementById('add-zone');
  setupDrop($zone, async (items) => {
    try {
      const r = await withProgress($zone, items.length, (p) => GH.deploy(slug, items, 'merge', p));
      toast(`¡Listo! ${plural(r.uploaded.length, 'archivo guardado', 'archivos guardados')}${skippedMsg(r)}`);
      watchPublish();
      ctx.refresh('#h-files');
    } catch (err) { toast(err.message, true); }
  });
  document.getElementById('new-file').onclick = async () => {
    const name = await ask({
      title: 'Escribir un archivo nuevo',
      text: 'Ponle nombre con su extensión. La página principal siempre se llama index.html.',
      label: 'Nombre del archivo', value: repo.hasIndex ? '' : 'index.html', placeholder: 'pagina2.html o estilos.css', ok: 'Crear y escribir',
      validate: (v) => !v ? 'Escribe un nombre.' : !TEXT_EXT.test(v) ? 'Usa una extensión de texto: .html, .css, .js, .txt…' : '',
    });
    if (name) location.hash = repoHash(slug, '/editar/' + encPath(name));
  };
  $tab.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
    const ok = await ask({ title: '¿Borrar este archivo?', text: `Se quitará «${b.dataset.del}» de la web. Si te equivocas, puedes volver a la versión anterior en Versiones.`, ok: 'Sí, borrar', danger: true });
    if (!ok) return;
    try {
      await run(() => GH.removeFile(slug, b.dataset.del));
      toast('Archivo borrado');
      watchPublish();
      ctx.refresh('#h-files');
    } catch (err) { toast(err.message, true); }
  });
}

// --- Ajustes ---
function tabSettings(ctx) {
  const { slug, repo, $tab } = ctx;
  $tab.innerHTML = `
    <section class="card" aria-labelledby="h-set">
      <h2 id="h-set" class="card-title tab-title"><span aria-hidden="true">⚙️</span> Datos de la web</h2>
      <form id="settings">
        <div class="field"><label for="sname">Nombre que se muestra</label><input id="sname" type="text" maxlength="60" value="${esc(repo.name)}">
          <div class="hint">La dirección no cambia: sigue siendo <b>${esc(prettyUrl(siteUrl(slug)))}</b>.</div></div>
        <div class="field"><label for="desc">Descripción</label><textarea id="desc" maxlength="300">${esc(repo.description)}</textarea></div>
        <div class="field"><label for="own">Autor o grupo</label><input id="own" type="text" maxlength="60" value="${esc(repo.owner)}"></div>
        <div class="actions"><button class="btn primary">Guardar cambios</button></div>
      </form>
    </section>
    <section class="card" aria-labelledby="h-extra">
      <h2 id="h-extra" class="card-title"><span aria-hidden="true">🧰</span> Trucos de experto</h2>
      <ul class="tips">
        <li><b>Direcciones bonitas.</b> <code>contacto</code> abre <code>contacto.html</code> sin tener que escribir «.html».</li>
        <li><b>Página de error propia.</b> Si subes un <code>404.html</code>, se mostrará cuando alguien entre en una página de esta web que no existe.</li>
        <li><b>Enlaces entre páginas.</b> Escríbelos sin barra al principio: <code>href="planetas.html"</code>, no <code>href="/planetas.html"</code>.</li>
        <li><b>Todo es público.</b> Cualquiera con el enlace ve la web y sus archivos. No subas exámenes, soluciones ni datos personales.</li>
      </ul>
    </section>
    <section class="card danger-zone" aria-labelledby="h-danger">
      <h2 id="h-danger" class="card-title"><span aria-hidden="true">⚠️</span> Zona peligrosa</h2>
      <p class="card-sub">Borrar la web la quita de Internet. Sus versiones antiguas siguen en el historial de GitHub del repositorio.</p>
      <button class="btn danger" type="button" id="del-repo">Borrar esta web</button>
    </section>`;
  document.getElementById('settings').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await run(() => GH.update(slug, { name: document.getElementById('sname').value, description: document.getElementById('desc').value, owner: document.getElementById('own').value }));
      toast('Cambios guardados');
      watchPublish();
      ctx.refresh('#h-set');
    } catch (err) { toast(err.message, true); }
  });
  document.getElementById('del-repo').onclick = async () => {
    const ok = await ask({
      title: '¿Borrar la web entera?', text: `«${repo.name}» dejará de verse en Internet.`,
      label: `Para confirmarlo, escribe: ${slug}`, ok: 'Borrar la web', danger: true, mustType: slug,
    });
    if (!ok) return;
    try {
      await run(() => GH.remove(slug));
      toast('Web borrada');
      watchPublish();
      location.hash = '#/';
    } catch (err) { toast(err.message, true); }
  };
}

// ---------- Editor (profe) ----------
async function viewEditor(slug, filePath) {
  let repo, content = '';
  try { repo = await run(() => GH.get(slug)); } catch (e) { toast(e.message, true); location.hash = '#/'; return; }
  const exists = repo.files.some((f) => f.path === filePath);
  const isHtml = /\.html?$/i.test(filePath);
  const fileUrl = siteUrl(slug, { file: filePath });
  if (exists) content = (await run(() => GH.readText(slug, filePath))) ?? '';
  else if (isHtml) content = `<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${esc(repo.name)}</title>\n  <style>\n    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.6; }\n    h1 { color: #017a78; }\n  </style>\n</head>\n<body>\n  <h1>¡Hola! Esta es mi web</h1>\n  <p>Cambia este texto por el tuyo y pulsa «Guardar y publicar».</p>\n</body>\n</html>\n`;

  $app.innerHTML = `
    <a class="back" href="${repoHash(slug, '/archivos')}"><span aria-hidden="true">←</span> Volver a «${esc(repo.name)}»</a>
    <h1 data-title="Editar ${esc(filePath)}" class="editor-title"><span aria-hidden="true">${fileIcon(filePath)}</span> ${esc(filePath)} ${exists ? '' : '<span class="badge new">Nuevo</span>'}</h1>
    <p class="muted" style="margin:6px 0 20px">Escribe y pulsa <b>Guardar y publicar</b>. Se guarda como versión nueva y en un minuto se verá en Internet. Atajo: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>S</kbd>.</p>
    <div class="editor-grid ${isHtml ? 'with-preview' : ''}">
      <div class="card editor" style="margin:0">
        <label for="code" class="sr-only">Contenido de ${esc(filePath)}</label>
        <textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="code-help"></textarea>
        <p id="code-help" class="sr-only">La tecla Tabulador inserta espacios. Pulsa Escape y luego Tabulador para salir del editor.</p>
        <div class="actions">
          <button class="btn primary" id="save"><span aria-hidden="true">🚀</span> Guardar y publicar</button>
          <a class="btn" href="${repoHash(slug, '/archivos')}">Terminar</a>
          <span class="save-state" id="state" aria-live="polite"></span>
        </div>
      </div>
      ${isHtml ? `<div class="card preview-box" style="margin:0">
        <div class="preview-head"><h2>Vista previa</h2>
          <a class="btn sm" href="${esc(fileUrl)}" target="_blank" rel="noopener">Abrir <span aria-hidden="true">↗</span><span class="sr-only">en otra pestaña</span></a></div>
        <iframe class="preview" id="prev" sandbox="allow-scripts" title="Vista previa de ${esc(filePath)}"></iframe>
      </div>` : ''}
    </div>`;
  const $code = document.getElementById('code');
  const $state = document.getElementById('state');
  const $prev = document.getElementById('prev');
  $code.value = content;
  // Vista previa al momento, con la carpeta de la web como base para imágenes y estilos
  const dir = fileUrl.replace(/[^/]*$/, '');
  const paint = () => { if ($prev) $prev.srcdoc = `<base href="${esc(dir)}">` + $code.value; };
  paint();
  let dirty = !exists, tabTraps = true, pt;
  const markDirty = () => { dirty = true; $state.textContent = 'Cambios sin publicar'; clearTimeout(pt); pt = setTimeout(paint, 400); };
  if (!exists) $state.textContent = 'Aún no está publicado';
  $code.addEventListener('input', markDirty);
  $code.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { tabTraps = false; return; }
    if (e.key === 'Tab' && tabTraps && !e.shiftKey) { e.preventDefault(); $code.setRangeText('  ', $code.selectionStart, $code.selectionEnd, 'end'); markDirty(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  });
  $code.addEventListener('focus', () => (tabTraps = true));
  const $save = document.getElementById('save');
  const save = async () => {
    if ($save.disabled) return;
    $save.disabled = true;
    $state.textContent = 'Guardando…';
    try {
      await run(() => GH.saveText(slug, filePath, $code.value));
      dirty = false;
      $app.querySelector('h1 .badge')?.remove();
      $state.textContent = `Guardado a las ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
      toast('🚀 Guardado');
      watchPublish();
    } catch (err) { $state.textContent = 'No se pudo guardar'; toast(err.message, true); }
    finally { $save.disabled = false; }
  };
  $save.onclick = save;
  const guard = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', guard);
  window.addEventListener('hashchange', () => window.removeEventListener('beforeunload', guard), { once: true });
  $code.setSelectionRange(0, 0);
  $code.focus({ preventScroll: true });
}
