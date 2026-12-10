// cole.js — La web del cole: cursos, asignaturas y materiales. Con la contraseña del profe se puede subir, cambiar y borrar.
'use strict';
const $app = document.getElementById('app');
let COLE = null;      // cole.json: título, cursos y asignaturas
let LISTA = [];       // materiales.json

// ---------- Utilidades ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/º|ª/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ordenar = (a, b) => a.localeCompare(b, 'es', { numeric: true });
const nMat = (n) => (n === 1 ? '1 material' : `${n} materiales`);
const fmtFecha = (t) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const sinExt = (f) => f.replace(/\.[^./]+$/, '');
const TIPOS = [
  ['PDF', '📕', ['pdf']], ['Web', '🖥️', ['html', 'htm']], ['Imagen', '🖼️', ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic']],
  ['Presentación', '📊', ['pptx', 'ppt', 'key', 'odp']], ['Documento', '📄', ['docx', 'doc', 'odt', 'txt', 'rtf', 'pages', 'md']],
  ['Hoja de cálculo', '📈', ['xlsx', 'xls', 'ods', 'csv', 'numbers']], ['Vídeo', '🎬', ['mp4', 'mov', 'webm', 'm4v']],
  ['Audio', '🎵', ['mp3', 'wav', 'm4a', 'ogg']], ['Comprimido', '📦', ['zip', 'rar', '7z']],
];
function tipoDe(ruta) {
  if (ruta.endsWith('/')) return { tipo: 'App', icono: '🚀' };
  const ext = ruta.split('.').pop().toLowerCase();
  const t = TIPOS.find(([, , e]) => e.includes(ext));
  return t ? { tipo: t[0], icono: t[1] } : { tipo: 'Archivo', icono: '📎' };
}
const SE_ABRE = ['PDF', 'Web', 'Imagen', 'Vídeo', 'Audio', 'App'];

// ---------- Cursos y asignaturas ----------
const TODOS = { slug: 'todos', nombre: 'Para todos los cursos', ciclo: 'Materiales comunes', color: '#ef476f', comun: true };
const cursos = () => [...COLE.cursos, TODOS];
const curso = (s) => cursos().find((c) => c.slug === s);
const nombreCurso = (c) => (c.comun ? c.nombre : `${c.nombre} Primaria`);
const asignaturasDe = (c) => (c.comun ? [] : COLE.asignaturas.filter((a) => !a.cursos || a.cursos.includes(COLE.cursos.indexOf(c) + 1)));
const asignatura = (s) => COLE.asignaturas.find((a) => a.slug === s);
const de = (cs, as) => LISTA.filter((m) => m.curso === cs && (as === undefined || (m.asig || '') === as));
const colorDe = (m) => (m.asig && asignatura(m.asig)?.color) || curso(m.curso)?.color || '#5c6b7a';

// ---------- Avisos ----------
function toast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (isError ? ' error' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = ''), isError ? 8000 : 4500);
}
async function run(fn) {
  try { return await fn(); }
  catch (e) { if (e.status === 401) salir(true); throw e; }
}
function vigilarPublicacion() {
  const $s = document.getElementById('pub-state');
  $s.hidden = false;
  $s.className = 'pub-state building';
  $s.textContent = '⏳ Guardado. Publicándose en Internet (1–2 minutos)…';
  clearInterval(vigilarPublicacion.t);
  let n = 0;
  vigilarPublicacion.t = setInterval(async () => {
    const st = await Nube.pagesStatus();
    n++;
    if (st === 'built' || st === null || n > 60 || (st === 'unknown' && n > 18)) {
      clearInterval(vigilarPublicacion.t);
      $s.className = 'pub-state done';
      $s.textContent = '✅ Ya está en Internet: lo ve todo el mundo.';
      setTimeout(() => ($s.hidden = true), 8000);
    } else if (st === 'errored') {
      clearInterval(vigilarPublicacion.t);
      $s.className = 'pub-state error';
      $s.textContent = '⚠️ GitHub no pudo publicar el último cambio. Inténtalo otra vez.';
    }
  }, 5000);
}

// ---------- Ventana de diálogo (formularios) ----------
// fields: [{ name, label, type: 'text'|'password'|'select', value, options: [[valor, texto]], placeholder, list }]
function dialogo({ title, html = '', fields = [], ok = 'Aceptar', danger = false, check, validate, error = '' }) {
  const d = document.getElementById('dialog');
  document.getElementById('dlg-title').textContent = title;
  document.getElementById('dlg-text').innerHTML = html;
  const $f = document.getElementById('dlg-fields');
  $f.innerHTML = fields.map((f, i) => `<div class="campo"><label for="dlg-f${i}">${esc(f.label)}</label>${f.type === 'select'
    ? `<select id="dlg-f${i}" name="${f.name}">${f.options.map(([v, t]) => `<option value="${esc(v)}"${v === f.value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`
    : `<input id="dlg-f${i}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}" autocomplete="${f.type === 'password' ? 'current-password' : 'off'}"${f.list ? ` list="dlg-list${i}"` : ''}>${f.list ? `<datalist id="dlg-list${i}">${f.list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`}</div>`).join('');
  const $err = document.getElementById('dlg-error');
  $err.textContent = error;
  const $check = document.getElementById('dlg-check');
  $check.hidden = !check;
  if (check) { document.getElementById('dlg-check-label').textContent = check; document.getElementById('dlg-check-input').checked = false; }
  const $ok = document.getElementById('dlg-ok');
  $ok.textContent = ok;
  $ok.className = 'boton ' + (danger ? 'peligro' : 'principal');
  return new Promise((resolve) => {
    const finish = (r) => {
      d.removeEventListener('close', onClose);
      document.getElementById('dlg-form').onsubmit = null;
      document.getElementById('dlg-cancel').onclick = null;
      if (d.open) d.close();
      resolve(r);
    };
    // El evento «close» llega un momento después: si la ventana ya se ha vuelto a abrir, es de la anterior.
    const onClose = () => { if (!d.open) finish(false); };
    d.addEventListener('close', onClose);
    document.getElementById('dlg-cancel').onclick = () => finish(false);
    document.getElementById('dlg-form').onsubmit = (e) => {
      e.preventDefault();
      const v = {};
      for (const f of fields) v[f.name] = ($f.querySelector(`[name="${f.name}"]`).value || '').trim();
      if (check) v.check = document.getElementById('dlg-check-input').checked;
      const msg = validate ? validate(v) : fields.find((f) => !f.optional && !v[f.name]) ? 'Rellena todos los campos.' : '';
      if (msg) { $err.textContent = msg; return; }
      finish(v);
    };
    d.showModal();
    ($f.querySelector('input,select') || $ok).focus();
  });
}

// ---------- Acceso del profe ----------
async function entrar() {
  let tiene = false;
  try { tiene = await Nube.hasPassword(); } catch { /* sin conexión */ }
  if (tiene) {
    let error = '';
    for (;;) {
      let conLlave = false;
      const p = dialogo({
        title: 'Acceso del profe',
        html: 'Escribe tu <b>contraseña</b> para subir y cambiar cosas.<br><small>¿La has olvidado? <a href="#" id="usar-llave">Entra con la llave de GitHub</a> y pon una nueva.</small>',
        fields: [{ name: 'pw', label: 'Contraseña', type: 'password' }], ok: 'Entrar', error,
        check: 'Recordarme en este dispositivo (no lo marques en ordenadores compartidos)',
      });
      document.getElementById('usar-llave').onclick = (e) => { e.preventDefault(); conLlave = true; document.getElementById('dialog').close(); };
      const r = await p;
      if (conLlave) break;
      if (!r) return false;
      try { await Nube.loginPassword(r.pw, r.check); return await alEntrar(); }
      catch (err) { error = err.message; if (err.status === 401) break; }
    }
  }
  let error = '';
  for (;;) {
    const r = await dialogo({
      title: tiene ? 'Nueva contraseña: entra con tu llave' : 'Primera vez: entra con tu llave',
      html: 'Pega tu <b>llave de GitHub</b> (empieza por <code>github_pat_</code>). Solo hace falta esta vez: después eliges <b>tu propia contraseña</b> y entrarás siempre con ella, desde cualquier dispositivo.',
      fields: [{ name: 'llave', label: 'Llave de GitHub', type: 'password', placeholder: 'github_pat_…' }], ok: 'Siguiente', error,
      check: 'Recordarme en este dispositivo (no lo marques en ordenadores compartidos)',
    });
    if (!r) return false;
    try { await Nube.loginKey(r.llave, r.check); break; } catch (err) { error = err.message; }
  }
  if (await elegirContrasena()) toast('¡Listo! A partir de ahora entra con tu contraseña.');
  else toast('Has entrado con la llave. Puedes poner tu contraseña con el botón 🔑.');
  return alEntrar(true);
}
async function alEntrar(silencioso) {
  try { LISTA = await Nube.fresco(); } catch { /* se queda la lista publicada */ }
  pintarBarraProfe();
  if (!silencioso) toast('¡Hola, profe! Ya puedes subir y cambiar cosas.');
  ruta();
  return true;
}
async function elegirContrasena() {
  const r = await dialogo({
    title: 'Elige tu contraseña',
    html: 'La que tú quieras, de <b>al menos 10 caracteres</b>. Con ella solo tú podrás hacer cambios.<br><small>Mejor una frase fácil de recordar y difícil de adivinar.</small>',
    fields: [{ name: 'a', label: 'Contraseña nueva', type: 'password' }, { name: 'b', label: 'Repítela', type: 'password' }], ok: 'Guardar contraseña',
    validate: (v) => (v.a.length < 10 ? 'Tiene que tener al menos 10 caracteres.' : v.a !== v.b ? 'Las dos no coinciden. Escríbelas otra vez.' : ''),
  });
  if (!r) return false;
  try { await run(() => Nube.setPassword(r.a)); return true; } catch (e) { toast(e.message, true); return false; }
}
function salir(caducada = false) {
  Nube.logout();
  pintarBarraProfe();
  toast(caducada ? 'Tu acceso ha caducado. Vuelve a entrar.' : 'Has salido del modo profe.', caducada);
  ruta();
}
function pintarBarraProfe() {
  const $b = document.getElementById('profe');
  if (Nube.isAdmin()) {
    $b.innerHTML = `<span class="profe-on">✏️ Modo profe</span>
      <button class="boton peque" id="cambiar-pw" type="button">🔑 Contraseña</button>
      <button class="boton peque" id="salir" type="button">🚪 Salir</button>`;
    document.getElementById('salir').onclick = () => salir();
    document.getElementById('cambiar-pw').onclick = async () => { if (await elegirContrasena()) toast('Contraseña cambiada. La anterior ya no sirve.'); };
  } else {
    $b.innerHTML = '<button class="boton peque" id="entrar" type="button">🔐 Soy el profe</button>';
    document.getElementById('entrar').onclick = () => entrar();
  }
}

// ---------- Plantillas ----------
function tarjeta(m, { conCurso = false } = {}) {
  const { tipo, icono } = tipoDe(m.ruta);
  const abre = SE_ABRE.includes(tipo);
  const c = curso(m.curso), a = m.asig && asignatura(m.asig);
  const donde = conCurso ? [c && nombreCurso(c), a && a.carpeta].filter(Boolean).join(' · ') : '';
  const ops = Nube.isAdmin() ? `<div class="mat-ops"><button class="boton mini" data-editar="${esc(m.id)}" type="button">✏️ Cambiar</button><button class="boton mini peligro" data-borrar="${esc(m.id)}" type="button">🗑️ Borrar</button></div>` : '';
  return `<li><a class="material" href="${esc(Nube.url(m.ruta))}"${abre ? ' target="_blank" rel="noopener"' : ' download'} style="--m:${colorDe(m)}">
    <span class="ico">${icono}</span>
    <span class="txt"><strong>${esc(m.titulo)}</strong><small>${esc(tipo)}${donde ? ` · ${esc(donde)}` : ''} · ${fmtFecha(m.fecha)}</small></span>
    <span class="flecha">${abre ? '→' : '⬇'}</span></a>${ops}</li>`;
}
function listaAgrupada(mats) {
  const grupos = new Map();
  for (const m of [...mats].sort((a, b) => ordenar(a.titulo, b.titulo))) { const g = m.grupo || ''; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(m); }
  return [...grupos.keys()].sort((a, b) => (a !== '') - (b !== '') || ordenar(a, b)).map((g) =>
    `${g ? `<h3 class="grupo">📂 ${esc(g)}</h3>` : ''}<ul class="materiales">${grupos.get(g).map((m) => tarjeta(m)).join('')}</ul>`).join('');
}
const vacio = () => `<div class="vacio"><span>🪁</span><p>Aquí todavía no hay nada.</p>${Nube.isAdmin() ? '<p class="pista">Sube algo con el recuadro de arriba.</p>' : ''}</div>`;
function migas(items) {
  document.getElementById('migas').innerHTML = items.map(([t, h]) => (h ? `<li><a href="${h}">${esc(t)}</a></li>` : `<li>${esc(t)}</li>`)).join('');
}
function marco({ titulo, color = '#ef476f', portada = false }) {
  document.title = titulo === COLE.titulo ? titulo : `${titulo} · ${COLE.titulo}`;
  document.body.classList.toggle('portada', portada);
  document.body.style.setProperty('--c', color);
}

// ---------- Páginas ----------
function portada() {
  marco({ titulo: COLE.titulo, portada: true });
  migas([]);
  const cs = cursos();
  const logo = [...COLE.titulo].map((ch, i) => (ch === ' ' ? ' ' : `<span style="color:${COLE.cursos[i % COLE.cursos.length].color};--r:${(i % 2 ? 1 : -1) * (2 + (i % 3) * 2)}deg">${esc(ch)}</span>`)).join('');
  const recientes = [...LISTA].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 8);
  $app.innerHTML = `
<header class="hero">
  <svg class="garabato g1" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5l12 30 33 3-25 21 8 33-28-18-28 18 8-33L5 38l33-3z" fill="#f7c531" stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round"/></svg>
  <svg class="garabato g2" viewBox="0 0 120 40" aria-hidden="true"><path d="M4 20c12-18 22 18 34 0s22 18 34 0 22 18 34 0" fill="none" stroke="#3b8fe6" stroke-width="7" stroke-linecap="round"/></svg>
  <svg class="garabato g3" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="#2ec27e" stroke="#1d1b2c" stroke-width="5"/><circle cx="50" cy="50" r="14" fill="#fffaf0" stroke="#1d1b2c" stroke-width="5"/></svg>
  <svg class="garabato g4" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L94 88H6z" fill="#f15bb5" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/></svg>
  <svg class="garabato g5" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4v52M4 30h52" stroke="#ff6b6b" stroke-width="9" stroke-linecap="round"/></svg>
  <h1 class="logo-grande">${logo}</h1>
  <p class="subtitulo">${esc(COLE.subtitulo)}</p>
  <div class="buscador"><span aria-hidden="true">🔎</span><input id="buscar" type="search" aria-label="Buscar materiales" placeholder="Busca entre ${nMat(LISTA.length)}…" autocomplete="off"></div>
</header>
<section id="resultados" hidden><h2 class="seccion">Resultados</h2><ul class="materiales" id="lista"></ul><p class="nada" id="nada" hidden>Nada coincide 🤷</p></section>
<div id="inicio">
<ul class="cursos">
${cs.map((c, i) => `<li><a href="#/${c.slug}" style="--c:${c.color};--r:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg" class="${c.comun ? 'comun' : ''}">
  <span class="numero">${esc(c.comun ? '★' : c.nombre)}</span>
  <span class="nombre">${esc(c.comun ? c.nombre : 'Primaria')}</span>
  <span class="ciclo">${esc(c.ciclo || '')}</span>
  <span class="pegatina">${nMat(de(c.slug).length)}</span></a></li>`).join('')}
</ul>
${recientes.length ? `<h2 class="seccion">✨ Lo último que he subido</h2><ul class="materiales">${recientes.map((m) => tarjeta(m, { conCurso: true })).join('')}</ul>` : ''}
</div>`;
  const q = document.getElementById('buscar');
  q.addEventListener('input', () => {
    const t = norm(q.value.trim());
    document.getElementById('resultados').hidden = !t;
    document.getElementById('inicio').hidden = !!t;
    if (!t) return;
    const palabras = t.split(/\s+/);
    const r = LISTA.filter((m) => {
      const c = curso(m.curso), a = m.asig && asignatura(m.asig);
      const s = norm([m.titulo, tipoDe(m.ruta).tipo, c && nombreCurso(c), a && a.carpeta, m.grupo].filter(Boolean).join(' '));
      return palabras.every((p) => s.includes(p));
    });
    document.getElementById('lista').innerHTML = r.map((m) => tarjeta(m, { conCurso: true })).join('');
    document.getElementById('nada').hidden = r.length > 0;
  });
}

function paginaCurso(c) {
  marco({ titulo: nombreCurso(c), color: c.color });
  migas([[nombreCurso(c)]]);
  const asigs = asignaturasDe(c);
  const sueltos = de(c.slug, '');
  $app.innerHTML = `<header class="cabecera curso" style="--c:${c.color}">
      <span class="numero">${esc(c.comun ? '★' : c.nombre)}</span>
      <div><p class="antetitulo">${esc(c.ciclo || 'Materiales')}</p><h1>${esc(nombreCurso(c))}</h1><p class="cuenta">${nMat(de(c.slug).length)}</p></div></header>
    ${asigs.length ? `<ul class="asignaturas">${asigs.map((a, i) => { const n = de(c.slug, a.slug).length; return `<li><a href="#/${c.slug}/${a.slug}" style="--a:${a.color};--r:${(i % 2 ? 1 : -1) * 0.8}deg" class="${n ? '' : 'sin'}">
      <span class="emoji">${a.icono}</span><strong>${esc(a.carpeta)}</strong><small>${n ? nMat(n) : 'vacía'}</small></a></li>`; }).join('')}</ul>` : ''}
    ${c.comun ? subida(c, null) : ''}
    ${sueltos.length ? `<h2 class="seccion">${c.comun ? 'Materiales' : 'Otros materiales del curso'}</h2>${listaAgrupada(sueltos)}` : c.comun ? vacio() : ''}`;
  if (c.comun) activarSubida(c, null);
}

function paginaAsignatura(c, a) {
  marco({ titulo: `${a.carpeta} · ${nombreCurso(c)}`, color: a.color });
  migas([[nombreCurso(c), `#/${c.slug}`], [a.carpeta]]);
  const mats = de(c.slug, a.slug);
  $app.innerHTML = `<header class="cabecera asig" style="--c:${a.color}"><span class="emoji grande">${a.icono}</span>
      <div><p class="antetitulo">${esc(nombreCurso(c))}</p><h1>${esc(a.carpeta)}</h1><p class="cuenta">${nMat(mats.length)}</p></div></header>
    ${subida(c, a)}
    ${mats.length ? listaAgrupada(mats) : vacio()}`;
  activarSubida(c, a);
}

// ---------- Subir (solo profe) ----------
const gruposDe = (c, a) => [...new Set(de(c.slug, a ? a.slug : '').map((m) => m.grupo).filter(Boolean))].sort(ordenar);
function subida(c, a) {
  if (!Nube.isAdmin()) return '';
  return `<section class="subir" aria-label="Subir materiales">
    <div class="drop">
      <p class="drop-titulo">📤 Sube materiales ${a ? `a <b>${esc(a.carpeta)}</b>` : 'para todos los cursos'}</p>
      <p class="pista">Arrastra aquí fichas, PDF, fotos, presentaciones… o una carpeta con un juego (que tenga <code>index.html</code>).</p>
      <div class="campo-linea">
        <label for="grupo">Dentro de la carpeta <span class="opc">(opcional)</span></label>
        <input id="grupo" placeholder="Por ejemplo: Tema 4 - Fichas" list="grupos" autocomplete="off">
        <datalist id="grupos">${gruposDe(c, a).map((g) => `<option value="${esc(g)}">`).join('')}</datalist>
      </div>
      <div class="acciones">
        <button class="boton principal" type="button" data-abrir="archivos">📄 Elegir archivos</button>
        <button class="boton" type="button" data-abrir="carpeta">📁 Elegir carpeta</button>
      </div>
      <input type="file" data-elegir="archivos" multiple hidden>
      <input type="file" data-elegir="carpeta" webkitdirectory hidden>
      <div class="progreso" hidden><p class="progreso-texto"></p><div class="barra-p"><div></div></div></div>
    </div>
  </section>`;
}
function leerEntrada(entry, base) {
  return new Promise((resolve) => {
    if (entry.isFile) entry.file((f) => resolve([{ file: f, path: base + f.name }]), () => resolve([]));
    else if (entry.isDirectory) {
      const reader = entry.createReader(), all = [];
      const next = () => reader.readEntries(async (batch) => {
        if (!batch.length) resolve((await Promise.all(all.map((e) => leerEntrada(e, base + entry.name + '/')))).flat());
        else { all.push(...batch); next(); }
      }, () => resolve([]));
      next();
    } else resolve([]);
  });
}
function activarSubida(c, a) {
  const root = $app.querySelector('.subir');
  if (!root) return;
  const $drop = root.querySelector('.drop');
  const $arch = root.querySelector('[data-elegir=archivos]'), $carp = root.querySelector('[data-elegir=carpeta]');
  root.querySelector('[data-abrir=archivos]').onclick = () => $arch.click();
  root.querySelector('[data-abrir=carpeta]').onclick = () => $carp.click();
  const elegir = (input) => input.addEventListener('change', () => {
    const items = [...input.files].map((f) => ({ file: f, path: f.webkitRelativePath || f.name }));
    input.value = '';
    if (items.length) subir(c, a, items, root);
  });
  elegir($arch); elegir($carp);
  $drop.addEventListener('dragover', (e) => { e.preventDefault(); $drop.classList.add('encima'); });
  $drop.addEventListener('dragleave', (e) => { if (!$drop.contains(e.relatedTarget)) $drop.classList.remove('encima'); });
  $drop.addEventListener('drop', async (e) => {
    e.preventDefault();
    $drop.classList.remove('encima');
    const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    let items = [];
    if (entries.length) for (const en of entries) items.push(...await leerEntrada(en, ''));
    else items = [...e.dataTransfer.files].map((f) => ({ file: f, path: f.name }));
    if (items.length) subir(c, a, items, root); else toast('No había archivos que subir.', true);
  });
}
// Convierte lo elegido en materiales: cada archivo suelto es uno; una carpeta con index.html es un juego/app.
function agrupar(items) {
  const raiz = new Map();
  for (const it of items) {
    const p = it.path.split('/');
    const k = p.length > 1 ? p[0] : '';
    if (!raiz.has(k)) raiz.set(k, []);
    raiz.get(k).push(it);
  }
  const out = [];
  for (const [carpeta, its] of raiz) {
    if (carpeta && its.some((i) => i.path === `${carpeta}/index.html`)) {
      out.push({ app: true, titulo: carpeta, items: its.map((i) => ({ ...i, rel: i.path.slice(carpeta.length + 1) })) });
    } else {
      for (const i of its) {
        const partes = i.path.split('/');
        out.push({ titulo: sinExt(partes.pop()), sub: partes.join(' › '), items: [{ ...i, rel: i.path.split('/').pop() }] });
      }
    }
  }
  return out;
}
async function subir(c, a, items, root) {
  const grupo = root.querySelector('#grupo').value.trim();
  const ocultos = items.filter((i) => i.path.split('/').some((s) => s.startsWith('.') || s.startsWith('_')));
  items = items.filter((i) => !ocultos.includes(i));
  if (!items.length) { toast('Esos archivos empiezan por «_» o «.», así que no se publican (son borradores o soluciones).', true); return; }
  const mats = agrupar(items);
  const carpetaBase = `archivos/${c.slug}/${a ? a.slug : 'general'}`;
  const ahora = new Date().toISOString();
  const files = [], nuevos = [];
  const $p = root.querySelector('.progreso'), $t = root.querySelector('.progreso-texto'), $bar = root.querySelector('.barra-p > div');
  $p.hidden = false; $t.textContent = 'Preparando…'; $bar.style.width = '0';
  root.querySelectorAll('button').forEach((b) => (b.disabled = true));
  try {
    for (const m of mats) {
      const g = [grupo, m.sub].filter(Boolean).join(' › ');
      const dir = [carpetaBase, ...g.split(' › ').filter(Boolean).map(slug)].join('/');
      const ruta = m.app ? `${dir}/${slug(m.titulo)}/` : `${dir}/${m.items[0].rel}`;
      const leidos = await Nube.read(m.items.map((i) => ({ file: i.file, path: i.rel })));
      for (const f of leidos) files.push({ path: m.app ? `${ruta}${f.path}` : ruta, bytes: f.bytes });
      nuevos.push({ curso: c.slug, asig: a ? a.slug : '', grupo: g, titulo: m.titulo, ruta, fecha: ahora, tam: leidos.reduce((n, f) => n + f.bytes.length, 0) });
    }
    const quitar = nuevos.filter((n) => n.ruta.endsWith('/')).map((n) => n.ruta); // al reemplazar un juego, fuera lo viejo
    const lista = await run(() => Nube.commit({
      files, remove: quitar,
      message: `${a ? a.carpeta : 'Para todos'} (${nombreCurso(c)}): ${nuevos.length === 1 ? `sube «${nuevos[0].titulo}»` : `sube ${nuevos.length} materiales`}`,
      onProgress: (n, t) => { $t.textContent = `Subiendo ${n} de ${t}…`; $bar.style.width = `${Math.round((n / t) * 100)}%`; },
      listaFn: (l) => {
        for (const n of nuevos) {
          const i = l.findIndex((m) => m.ruta === n.ruta);
          if (i >= 0) l[i] = { ...l[i], fecha: n.fecha, tam: n.tam };
          else l.push({ id: crypto.randomUUID().slice(0, 8), ...n });
        }
        return l;
      },
    }));
    LISTA = lista;
    toast(`¡Subido! ${nuevos.length === 1 ? `«${nuevos[0].titulo}»` : `${nuevos.length} materiales`}${ocultos.length ? ` (${ocultos.length} con «_» no se han subido)` : ''}.`);
    vigilarPublicacion();
    ruta();
  } catch (e) {
    toast(e.message, true);
    root.querySelectorAll('button').forEach((b) => (b.disabled = false));
    $p.hidden = true;
  }
}

// ---------- Cambiar y borrar (solo profe) ----------
async function editar(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m) return;
  const c = curso(m.curso);
  const opciones = c.comun ? [['', 'Para todos los cursos']] : asignaturasDe(c).map((a) => [a.slug, a.carpeta]);
  const r = await dialogo({
    title: 'Cambiar material',
    fields: [
      { name: 'titulo', label: 'Nombre que se ve', value: m.titulo },
      { name: 'grupo', label: 'Carpeta (opcional)', value: m.grupo || '', optional: true, list: gruposDe(c, m.asig && asignatura(m.asig)) },
      { name: 'asig', label: c.comun ? 'Sección' : 'Asignatura', type: 'select', value: m.asig || '', options: opciones },
    ],
    ok: 'Guardar', validate: (v) => (!v.titulo ? 'El nombre no puede quedar vacío.' : ''),
  });
  if (!r) return;
  try {
    LISTA = await run(() => Nube.commit({
      message: `Cambia «${m.titulo}»`,
      listaFn: (l) => l.map((x) => (x.id === id ? { ...x, titulo: r.titulo.slice(0, 120), grupo: r.grupo.slice(0, 80), asig: r.asig } : x)),
    }));
    toast('Cambiado.');
    vigilarPublicacion();
    ruta();
  } catch (e) { toast(e.message, true); }
}
async function borrar(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m) return;
  const r = await dialogo({ title: '¿Borrar este material?', html: `Se quitará <b>${esc(m.titulo)}</b> de la web. Si te equivocas, se puede recuperar desde el historial de GitHub.`, ok: 'Borrar', danger: true });
  if (!r) return;
  try {
    LISTA = await run(() => Nube.commit({
      remove: [m.ruta], message: `Borra «${m.titulo}»`,
      listaFn: (l) => l.filter((x) => x.id !== id),
    }));
    toast('Borrado.');
    vigilarPublicacion();
    ruta();
  } catch (e) { toast(e.message, true); }
}
$app.addEventListener('click', (e) => {
  const ed = e.target.closest('[data-editar]'), bo = e.target.closest('[data-borrar]');
  if (ed) editar(ed.dataset.editar);
  if (bo) borrar(bo.dataset.borrar);
});

// ---------- Rutas ----------
function ruta() {
  const [cs, as] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const c = cs && curso(cs);
  const a = c && as && asignaturasDe(c).find((x) => x.slug === as);
  if (a) paginaAsignatura(c, a);
  else if (c) paginaCurso(c);
  else portada();
  if (ruta.ultima !== location.hash) { window.scrollTo(0, 0); ruta.ultima = location.hash; }
}
window.addEventListener('hashchange', ruta);

(async function inicio() {
  try {
    COLE = await Nube.publico('cole.json');
    LISTA = (await Nube.publico('materiales.json')).materiales || [];
  } catch {
    $app.innerHTML = '<div class="vacio"><span>📡</span><p>No se ha podido cargar la web. Revisa la conexión y recarga la página.</p></div>';
    return;
  }
  document.querySelector('.logo').textContent = '🎒 ' + COLE.titulo;
  document.getElementById('pie').textContent = `Hecho con 💛 para clase · ${COLE.subtitulo}`;
  document.querySelector('.arcoiris').innerHTML = COLE.cursos.map((c) => `<i style="background:${c.color}"></i>`).join('');
  pintarBarraProfe();
  if (Nube.isAdmin()) { try { LISTA = await Nube.fresco(); } catch (e) { if (e.status === 401) Nube.logout(), pintarBarraProfe(); } }
  ruta();
})();
