// cole.js — La web del cole: cursos, asignaturas y materiales. Con la contraseña del profe se puede subir, cambiar y borrar.
'use strict';
const $app = document.getElementById('app');
let COLE = null;      // cole.json: título, cursos y asignaturas
let LISTA = [];       // materiales.json
let AVISOS = [];      // avisos.json: tablón de avisos
let EXAMENES = [];    // examenes.json: fechas de exámenes
let INFO = [];        // info.json: información importante (fija)

// ---------- Utilidades ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/º|ª/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ordenar = (a, b) => a.localeCompare(b, 'es', { numeric: true });
const nMat = (n) => (n === 1 ? '1 material' : `${n} materiales`);
const fmtFecha = (t) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDia = (d) => new Date(d + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const hoy = () => new Date().toLocaleDateString('sv');
const sinExt = (f) => f.replace(/\.[^./]+$/, '');
const esNuevo = (m) => m.fecha && Date.now() - new Date(m.fecha) < 5 * 864e5;
const enlazar = (s) => esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, '<br>');
const pref = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('cole-' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('cole-' + k, JSON.stringify(v)); } catch { /* modo privado */ } },
};
const TIPOS = [
  ['PDF', '📕', ['pdf']], ['Juego', '🎮', ['html', 'htm']], ['Imagen', '🖼️', ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic']],
  ['Presentación', '📊', ['pptx', 'ppt', 'key', 'odp']], ['Documento', '📄', ['docx', 'doc', 'odt', 'txt', 'rtf', 'pages', 'md']],
  ['Hoja de cálculo', '📈', ['xlsx', 'xls', 'ods', 'csv', 'numbers']], ['Vídeo', '🎬', ['mp4', 'mov', 'webm', 'm4v']],
  ['Audio', '🎵', ['mp3', 'wav', 'm4a', 'ogg']], ['Comprimido', '📦', ['zip', 'rar', '7z']],
];
const youtube = (u) => (u || '').match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)?.[1];
function tipoDe(m) {
  if (m.url) return youtube(m.url) ? { tipo: 'Vídeo', icono: '▶️' } : { tipo: 'Enlace', icono: '🔗' };
  if (m.ruta.endsWith('/')) return { tipo: 'Juego', icono: '🎮' };
  const ext = m.ruta.split('.').pop().toLowerCase();
  const t = TIPOS.find(([, , e]) => e.includes(ext));
  return t ? { tipo: t[0], icono: t[1] } : { tipo: 'Archivo', icono: '📎' };
}
// El mismo material puesto en varios cursos sale una sola vez (el de tu curso, si lo tiene) y dice en cuáles está
function sinRepetir(mats) {
  const grupos = new Map();
  for (const m of mats) {
    const k = [norm(m.titulo), m.asig || '', tipoDe(m).tipo].join('|');
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(m);
  }
  const mio = pref.get('mi-curso', '');
  return [...grupos.values()].map((g) => {
    const cs = COLE.cursos.filter((c) => g.some((m) => m.curso === c.slug));
    const m = g.find((x) => x.curso === mio) || g[0];
    if (cs.length < 2) return { m };
    const a = m.asig && asignatura(m.asig);
    return { m, donde: [cs.length === COLE.cursos.length ? 'Todos los cursos' : cs.map((c) => c.nombre).join(', '), a && a.carpeta].filter(Boolean).join(' · ') };
  });
}
const extDe = (m) => (m.ruta && !m.ruta.endsWith('/') ? m.ruta.split('.').pop().toLowerCase() : '');
// 🛡️ Seguridad: los enlaces solo pueden ser http(s) (nunca «javascript:»), y las páginas web, juegos e imágenes SVG
// que suben los profes NUNCA se abren directamente en la web: se ven en el visor, dentro de un marco aislado (sandbox)
// sin acceso a la sesión del profe. Así, aunque alguien suba un archivo con código malicioso, no puede robar la llave.
const colorOk = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d); // solo colores #rrggbb
const urlSegura = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
const ACTIVOS = ['html', 'htm', 'xhtml', 'shtml', 'svg', 'svgz', 'xml', 'xsl', 'js', 'mjs'];
const esActivo = (m) => !m.url && !!m.ruta && (m.ruta.endsWith('/') || ACTIVOS.includes((m.ruta.split('.').pop() || '').toLowerCase()));
const urlDe = (m) => (m.url ? urlSegura(m.url) || '#' : Nube.url(m.ruta)); // dirección real del archivo (descargas)
const hrefDe = (m) => (esActivo(m) ? `#/ver/${encodeURIComponent(m.id)}` : urlDe(m)); // a dónde lleva pulsar en él

// ---------- ⬇️ Descargar varios a la vez (.zip, sin comprimir: vale para cualquier tipo de archivo) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function crearZip(archivos) { // [{ nombre: 'carpeta/archivo.pdf', bytes: Uint8Array }]
  const enc = new TextEncoder(), partes = [], central = [], usados = new Set();
  const d = new Date(), fecha = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), hora = (d.getHours() << 11) | (d.getMinutes() << 5);
  let off = 0;
  for (const f of archivos) {
    let n = f.nombre.replace(/^\/+/, ''), i = 2;
    while (usados.has(n.toLowerCase())) n = f.nombre.replace(/(\.[^./]+)?$/, ` (${i++})$1`);
    usados.add(n.toLowerCase());
    const nb = enc.encode(n), crc = crc32(f.bytes), sz = f.bytes.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, hora, true); h.setUint16(12, fecha, true);
    h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nb.length, true);
    partes.push(new Uint8Array(h.buffer), nb, f.bytes);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, hora, true); c.setUint16(14, fecha, true);
    c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + sz;
  }
  const csz = central.reduce((n, x) => n + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, archivos.length, true); e.setUint16(10, archivos.length, true); e.setUint32(12, csz, true); e.setUint32(16, off, true);
  return new Blob([...partes, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
// items: [{ nombre, obtener: async () => Uint8Array }]
async function descargarZip(nombreZip, items) {
  if (!items.length) return toast('No hay archivos para descargar.', true);
  if (items.length > 300) return toast('Son demasiados archivos de una vez (máximo 300). Filtra por carpeta o tipo.', true);
  const archivos = [], fallos = [];
  let total = 0;
  for (const [i, it] of items.entries()) {
    toast(`⬇️ Preparando ${i + 1} de ${items.length}…`);
    try { const bytes = await it.obtener(); total += bytes.length; if (total > 400 * 1048576) throw new Error('grande'); archivos.push({ nombre: it.nombre, bytes }); }
    catch (e) { if (e.message === 'grande') return toast('Pasa de 400 MB. Descárgalo por carpetas.', true); fallos.push(it.nombre); }
  }
  if (!archivos.length) return toast('No se ha podido descargar ninguno.', true);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(crearZip(archivos)); a.download = `${nombreZip.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'descarga'}.zip`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 120000);
  toast(`✅ ${archivos.length} archivo${archivos.length === 1 ? '' : 's'} en el .zip${fallos.length ? ` (${fallos.length} no se han podido bajar)` : ''}.`);
}
const esArchivo = (m) => !!m.ruta && !m.ruta.endsWith('/') && !m.url;
const archivoZip = (m) => ({ nombre: [...(m.grupo ? m.grupo.split(' › ') : []), m.ruta.split('/').pop()].join('/'), obtener: async () => { const r = await fetch(urlDe(m), { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return new Uint8Array(await r.arrayBuffer()); } });

// ---------- Cursos y asignaturas ----------
const TODOS = { slug: 'todos', nombre: 'Para todos los cursos', ciclo: 'Materiales comunes', color: '#ef476f', comun: true };
const cursos = () => [...COLE.cursos, TODOS];
const curso = (s) => cursos().find((c) => c.slug === s);
const nombreCurso = (c) => (c.comun ? c.nombre : `${c.nombre} Primaria`);
const corto = (c) => (c.comun ? '★ Comunes' : c.nombre);
const asignaturasDe = (c) => (c.comun ? [] : COLE.asignaturas.filter((a) => !a.cursos || a.cursos.includes(COLE.cursos.indexOf(c) + 1)));
const asignatura = (s) => COLE.asignaturas.find((a) => a.slug === s);
// Lo pendiente de revisar solo lo ven el profe principal y quien lo subió
const yo = () => Nube.quien();
const esJefe = () => Nube.esJefe();
const visible = (m) => ((!m.pendiente || !revisar()) && !apartado(m) && (Nube.isAdmin() || navidadAbierta() || !deNavidad(m))) || esJefe() || (yo() && m.autor === yo().id);
// Robot revisor (.github/workflows/revisor.yml): mira si lo que se sube es educativo y lo apunta en revision.json.
// «no» = apartado (no se ve hasta que el profe principal decida); «duda» = se ve, pero se le avisa a él.
let REVISION = { items: {} };
const claveRevision = (m) => `${m.ruta || m.url || ''}|${m.tam || 0}|${m.fecha || ''}`; // igual que en revisor.mjs
const dictamen = (m) => { const v = REVISION.items?.[m.id]; return v && v.clave === claveRevision(m) ? v : null; };
const apartado = (m) => dictamen(m)?.r === 'no';
const porMirar = (m) => m.pendiente || ['no', 'duda'].includes(dictamen(m)?.r);
// Las carpetas de temas creadas a mano van en la misma lista con «carpeta: true» (así cada profe puede crearlas con sus permisos)
const MATS = () => LISTA.filter((m) => !m.carpeta);
const lista = () => MATS().filter(visible);
// Materias de cada profe (las marca el profe principal en Ajustes): COLE.permisos[id] = ['5-primaria/matematicas', '5-primaria/', 'todos/'].
// Si un profe no tiene lista, puede en todas.
const misMaterias = () => (esJefe() || !yo() ? null : COLE.permisos?.[yo().id] || null);
const puedeEn = (cs, as = '') => { const p = misMaterias(); return !p || p.includes(`${cs}/${as || ''}`); };
const puedeCurso = (cs) => { const p = misMaterias(); return !p || p.some((k) => k.startsWith(`${cs}/`)); };
const tengoMaterias = () => { const p = misMaterias(); return !p || p.length > 0; };
const SIN_MATERIA = 'No tienes esa materia asignada. Si la necesitas, pídesela al profe principal.';
const puede = (m) => esJefe() || (!!yo() && m.autor === yo().id && puedeEn(m.curso, m.asig));
// Ordenar en carpetas sí se puede con todo lo de sus materias, aunque lo haya subido otro (cambiar, sustituir o borrar, solo lo suyo)
const puedeMover = (m) => Nube.isAdmin() && !!yo() && puedeEn(m.curso, m.asig);
const revisar = () => COLE.revisar !== false;
// Avisos e información: cualquier profe puede ponerlos para los cursos en los que tiene alguna materia
// («Todo el cole» si tiene «Para todos» o todas las materias) y solo cambia o quita lo suyo. El profe principal, todo.
const puedePublicarEn = (cs = '') => !!yo() && Nube.isAdmin() && (esJefe() || puedeCurso(cs || 'todos'));
const puedeTablon = () => Nube.isAdmin() && (esJefe() || COLE.cursos.some((c) => puedeCurso(c.slug)) || puedeCurso('todos'));
const esMio = (x) => esJefe() || (!!yo() && x.autor === yo().id);
// actual: el curso de lo que se está cambiando (se mantiene en la lista); null si es nuevo
const destinosTablon = (actual = null, todoTxt = 'Todo el cole') => [...(puedePublicarEn('') || actual === '' ? [['', todoTxt]] : []), ...COLE.cursos.filter((c) => puedePublicarEn(c.slug) || c.slug === actual).map((c) => [c.slug, nombreCurso(c)])];
const de = (cs, as) => lista().filter((m) => m.curso === cs && (as === undefined || (m.asig || '') === as));
const colorDe = (m) => (m.asig && asignatura(m.asig)?.color) || curso(m.curso)?.color || '#5c6b7a';
const paginaDe = (m) => `#/${m.curso}${m.asig ? '/' + m.asig : ''}`;
const dondeDe = (m) => { const c = curso(m.curso), a = m.asig && asignatura(m.asig); return [c && nombreCurso(c), a && a.carpeta].filter(Boolean).join(' · '); };
// Mismo orden que en la página: destacados, luego carpetas y títulos
function enOrden(mats) {
  const g = (m) => (m.destacado ? '' : m.grupo ? '1' + m.grupo : '0');
  return [...mats].sort((a, b) => ordenar(g(a), g(b)) || ordenar(a.titulo, b.titulo));
}
const avisosActivos = () => AVISOS.filter((a) => !a.hasta || a.hasta >= hoy());

// ---------- Mensajes ----------
function toast(msg, isError = false, accion) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${accion ? `<button type="button" class="boton mini">${esc(accion.texto)}</button>` : ''}`;
  t.className = 'show' + (isError ? ' error' : '') + (accion ? ' con-accion' : '');
  if (accion) t.querySelector('button').onclick = () => { t.className = ''; accion.fn(); };
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = ''), accion ? 10000 : isError ? Math.max(8000, String(msg).length * 80) : 4500);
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
function confeti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colores = COLE.cursos.map((c) => c.color);
  const caja = document.createElement('div');
  caja.className = 'confeti';
  caja.setAttribute('aria-hidden', 'true');
  caja.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colores[i % colores.length]};animation-delay:${Math.random() * 0.5}s;--g:${Math.random() * 720 - 360}deg;--x:${Math.random() * 160 - 80}px"></i>`).join('');
  document.body.append(caja);
  setTimeout(() => caja.remove(), 3200);
}

// ---------- Ventana de diálogo (formularios) ----------
// fields: [{ name, label, type: 'text'|'password'|'select'|'textarea'|'color'|'date'|'url'|'checks', value, options: [[valor, texto]], placeholder, list, optional, help }]
function campoHtml(f, i) {
  const id = `dlg-f${i}`, ph = esc(f.placeholder || '');
  let control;
  if (f.type === 'select') control = `<select id="${id}" name="${f.name}">${f.options.map(([v, t]) => `<option value="${esc(v)}"${v === f.value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') control = `<textarea id="${id}" name="${f.name}" rows="4" placeholder="${ph}">${esc(f.value || '')}</textarea>`;
  else if (f.type === 'checks') control = `<div class="checks" id="${id}">${f.options.map(([v, t]) => `<label><input type="checkbox" name="${f.name}" value="${esc(v)}"${(f.value || []).includes(v) ? ' checked' : ''}> ${esc(t)}</label>`).join('')}</div>`;
  else control = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value || '')}" placeholder="${ph}" autocomplete="${f.type === 'password' ? 'current-password' : 'off'}"${f.list ? ` list="dlg-list${i}"` : ''}>${f.list ? `<datalist id="dlg-list${i}">${f.list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`;
  return `<div class="campo${f.type === 'color' ? ' campo-color' : ''}"><label for="${id}">${esc(f.label)}${f.optional ? ' <span class="opc">(opcional)</span>' : ''}</label>${control}${f.help ? `<small class="ayuda">${esc(f.help)}</small>` : ''}</div>`;
}
function dialogo({ title, html = '', fields = [], ok = 'Aceptar', cancel = 'Cancelar', danger = false, check, validate, error = '', sinCancelar = false, ancho = false }) {
  const d = document.getElementById('dialog');
  d.classList.toggle('ancho', ancho);
  document.getElementById('dlg-title').textContent = title;
  document.getElementById('dlg-text').innerHTML = html;
  const $f = document.getElementById('dlg-fields');
  $f.innerHTML = fields.map(campoHtml).join('');
  const $err = document.getElementById('dlg-error');
  $err.textContent = error;
  const $check = document.getElementById('dlg-check');
  $check.hidden = !check;
  if (check) { document.getElementById('dlg-check-label').textContent = check; document.getElementById('dlg-check-input').checked = false; }
  const $ok = document.getElementById('dlg-ok');
  $ok.textContent = ok;
  $ok.className = 'boton ' + (danger ? 'peligro' : 'principal');
  document.getElementById('dlg-cancel').hidden = sinCancelar;
  document.getElementById('dlg-cancel').textContent = cancel;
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
      for (const f of fields) {
        v[f.name] = f.type === 'checks'
          ? [...$f.querySelectorAll(`[name="${f.name}"]:checked`)].map((x) => x.value)
          : ($f.querySelector(`[name="${f.name}"]`).value || '').trim();
      }
      if (check) v.check = document.getElementById('dlg-check-input').checked;
      const msg = validate ? validate(v) : fields.find((f) => !f.optional && f.type !== 'checks' && !v[f.name]) ? 'Rellena todos los campos.' : '';
      if (msg) { $err.textContent = msg; return; }
      finish(v);
    };
    d.showModal();
    ($f.querySelector('input:not([type=checkbox]),select,textarea') || $ok).focus();
  });
}

// ---------- Acceso del profe ----------
async function entrar() {
  let profes = [];
  try { profes = await Nube.profes(); } catch { /* sin conexión */ }
  const tiene = profes.length > 0;
  if (tiene) {
    let error = '', ultimo = pref.get('ultimo-profe', profes[0].id);
    for (;;) {
      let conLlave = false;
      const p = dialogo({
        title: 'Acceso de profes',
        html: 'Elige tu nombre y escribe tu <b>contraseña</b>.<br><small>¿La has olvidado? Si eres el profe principal, <a href="#" id="usar-llave">entra con tu llave de GitHub</a>. Si no, pide al profe principal que te dé una nueva.</small>',
        fields: [
          ...(profes.length > 1 ? [{ name: 'id', label: '¿Quién eres?', type: 'select', value: ultimo, options: profes.map((x) => [x.id, x.rol === 'jefe' ? `👑 ${x.nombre}` : x.nombre]) }] : []),
          { name: 'pw', label: 'Contraseña', type: 'password' },
        ], ok: 'Entrar', error,
        check: 'Recordarme 7 días en este dispositivo (solo en el tuyo, nunca en el del aula)',
      });
      document.getElementById('usar-llave').onclick = (e) => { e.preventDefault(); conLlave = true; document.getElementById('dialog').close(); };
      const r = await p;
      if (conLlave) break;
      if (!r) return false;
      const id = r.id || profes[0].id;
      ultimo = id;
      try { await Nube.loginPassword(id, r.pw, r.check); pref.set('ultimo-profe', id); return await alEntrar(); }
      catch (err) {
        error = err.message;
        if (err.renovar) { if (await renovarLlave(id, r.pw, r.check)) return alEntrar(); continue; }
        if (err.status === 401) break;
      }
    }
  }
  let error = '';
  for (;;) {
    const r = await dialogo({
      title: tiene ? 'Nueva contraseña: entra con tu llave' : 'Primera vez: entra con tu llave',
      html: 'Pega tu <b>llave de GitHub</b> (empieza por <code>github_pat_</code>). Solo hace falta esta vez: después eliges <b>tu propia contraseña</b> y entrarás siempre con ella, desde cualquier dispositivo.',
      fields: [{ name: 'llave', label: 'Llave de GitHub', type: 'password', placeholder: 'github_pat_…' }], ok: 'Siguiente', error,
      check: 'Recordarme 7 días en este dispositivo (solo en el tuyo, nunca en el del aula)',
    });
    if (!r) return false;
    try { await Nube.loginKey(r.llave, r.check); break; } catch (err) { error = err.message; }
  }
  if (await elegirContrasena(!tiene)) toast('¡Listo! A partir de ahora entra con tu contraseña.');
  else toast('Has entrado con la llave. Puedes poner tu contraseña con el botón 🔑.');
  return alEntrar(true);
}
// La contraseña es buena, pero su llave de GitHub ya no vale: se pega la nueva y la contraseña sigue igual
async function renovarLlave(id, pw, recordar) {
  let error = '';
  for (;;) {
    const r = await dialogo({
      title: '🔑 Hace falta una llave nueva',
      html: 'Tu contraseña es correcta, pero tu llave de GitHub ya no vale. Pega la nueva y seguirás entrando con <b>la misma contraseña</b>.<br><small>Si no la tienes, pídesela al profe principal.</small>',
      fields: [{ name: 'llave', label: 'Llave de GitHub nueva', type: 'password', placeholder: 'github_pat_…' }], ok: 'Entrar', error,
      validate: (v) => (v.llave ? '' : 'Pega la llave nueva.'),
    });
    if (!r) return false;
    try { await Nube.renovarLlave(id, pw, r.llave, recordar); return true; } catch (e) { error = e.message; }
  }
}
async function cambiarLlave(id, nombre) {
  let error = '';
  for (;;) {
    const r = await dialogo({
      title: `🔑 Cambiar la llave de ${nombre}`,
      html: `Su contraseña <b>no cambia</b>.
        <ol class="pasos"><li>Abre <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">tus llaves de GitHub ↗</a> y entra en la de <b>${esc(nombre)}</b>.</li>
        <li>Pulsa <b>Regenerate token</b>, elige cuándo caduca y copia la llave nueva.</li>
        <li>Pégala aquí. Hasta que lo hagas, ${esc(nombre)} no podrá guardar cambios.</li></ol>`,
      fields: [{ name: 'llave', label: 'Llave nueva', type: 'password', placeholder: 'github_pat_…' }], ok: 'Cambiar llave', error,
      validate: (v) => (v.llave ? '' : 'Pega la llave nueva.'),
    });
    if (!r) return;
    try {
      await Nube.cambiarLlave(id, r.llave);
      vigilarPublicacion();
      return toast(`✅ Llave de ${nombre} cambiada. Su contraseña sigue siendo la misma.`);
    } catch (e) { error = e.message; }
  }
}
async function cargarFresco() {
  const [l, c, a, ex, inf, rv] = await Promise.all([Nube.fresco(), Nube.leer('cole.json', COLE), Nube.leer('avisos.json', { avisos: AVISOS }),
    Nube.leer('examenes.json', { examenes: EXAMENES }), Nube.leer('info.json', { info: INFO }), Nube.leer('revision.json', REVISION)]);
  REVISION = rv || { items: {} };
  // Sin revisión, nada se queda esperando (p. ej. lo subido desde una pestaña abierta antes de desactivarla)
  if (c.revisar === false) l.forEach((m) => { delete m.pendiente; });
  LISTA = l; COLE = c; AVISOS = a.avisos || []; EXAMENES = ex.examenes || []; INFO = inf.info || [];
}
// Las herramientas del profe solo se descargan al entrar como profe: así la web abre antes a los alumnos
const ZONA_SCRIPTS = ['sala.js', 'pizarra.js', 'profe.js', 'preparar.js', 'generar.js', 'aula.js', 'cuaderno.js', 'ia.js'];
let zonaLista = null;
function cargarZona() {
  zonaLista ||= Promise.all(ZONA_SCRIPTS.map((src) => new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = src + VERSION_WEB; s.async = false; // en este orden
    s.onload = ok; s.onerror = () => mal(new Error('No se han podido cargar las herramientas del profe. Revisa la conexión y recarga la página.'));
    document.head.append(s);
  })));
  return zonaLista;
}
async function alEntrar(silencioso) {
  try { await cargarZona(); } catch (e) { toast(e.message, true); }
  if (typeof zpEstado !== 'undefined') zpEstado = null;
  try { await cargarFresco(); } catch { /* se queda lo publicado */ }
  pintarBarraProfe();
  pintarPie();
  if (!silencioso) toast(esJefe() ? `¡Hola, ${yo().nombre}! Tienes el control de toda la web.` : `¡Hola, ${yo().nombre}! Ya puedes subir cosas${revisar() ? ' (el profe principal las revisará antes de publicarlas)' : ''}.`);
  ruta();
  return true;
}
async function elegirContrasena(primera = false) {
  const r = await dialogo({
    title: primera ? 'Elige tu nombre y tu contraseña' : '🔑 Tu nombre y contraseña',
    html: 'La contraseña que tú quieras, de <b>al menos 10 caracteres</b>. Nadie más la sabrá.<br><small>Mejor una frase fácil de recordar y difícil de adivinar, como <i>mi-perro-come-pizza-los-martes</i>. No uses el nombre del cole.</small>',
    fields: [
      { name: 'nombre', label: 'Tu nombre (así te verán los demás profes)', value: primera && yo()?.nombre === 'Profe principal' ? '' : yo()?.nombre || '', placeholder: 'Por ejemplo: Pablo' },
      { name: 'a', label: 'Contraseña nueva', type: 'password' }, { name: 'b', label: 'Repítela', type: 'password' },
    ],
    ok: 'Guardar',
    validate: (v) => (!v.nombre ? 'Escribe tu nombre.' : v.a.length < 10 ? 'La contraseña tiene que tener al menos 10 caracteres.' : v.a !== v.b ? 'Las dos contraseñas no coinciden. Escríbelas otra vez.' : ''),
  });
  if (!r) return false;
  try { await run(() => Nube.setPassword(r.a, r.nombre)); pintarBarraProfe(); return true; } catch (e) { toast(e.message, true); return false; }
}
function salir(caducada = false) {
  olvidarPegProfe();
  Nube.logout();
  pintarBarraProfe();
  pintarPie();
  toast(caducada ? 'Tu acceso ha caducado. Vuelve a entrar.' : 'Has salido del modo profe.', caducada);
  if (location.hash.startsWith('#/ajustes')) location.hash = '#/'; else ruta();
}
// ---------- Bloqueo por falta de uso ----------
// Tras una hora sin tocar nada se tapa la página y se pide la contraseña. Lo que hubiera a medias sigue debajo, tal cual.
// No cuenta mientras se proyecta algo (visor, pizarra, aula o pantalla completa) ni en un dispositivo recordado.
const SIN_USO = 60 * 60 * 1000;
let ultimoUso = Date.now();
const proyectando = () => !!document.fullscreenElement || !!document.querySelector('.pizarra, dialog.visor[open], dialog.ds-clase[open]') || location.hash.startsWith('#/aula');
function mirarUso() {
  if (!Nube.isAdmin() || Nube.bloqueada()) return;
  if (proyectando() || Nube.recordada()) ultimoUso = Date.now();
  else if (Date.now() - ultimoUso > SIN_USO) ponerCandado();
}
function ponerCandado() {
  Nube.bloquear();
  const $d = document.createElement('dialog');
  $d.className = 'candado'; $d.setAttribute('aria-labelledby', 'candado-t');
  $d.innerHTML = `<form><h2 id="candado-t">🔒 ¿Sigues ahí, ${esc(yo()?.nombre || '')}?</h2><p>Hace más de una hora que nadie toca nada. Pon tu contraseña y seguirás donde estabas.</p>
    <div class="campo"><label for="candado-pw">Contraseña</label><input id="candado-pw" type="password" autocomplete="current-password"></div>
    <p class="dlg-error" role="alert"></p><div class="acciones fin"><button class="boton" type="button">Salir</button><button class="boton principal">Seguir</button></div></form>`;
  const $pw = $d.querySelector('input'), $err = $d.querySelector('.dlg-error'), [$salir, $ok] = $d.querySelectorAll('button');
  const quitar = () => { ultimoUso = Date.now(); $d.remove(); };
  $d.addEventListener('cancel', (e) => e.preventDefault());
  $d.addEventListener('close', () => { if ($d.isConnected) $d.showModal(); }); // con Esc dos veces algunos navegadores la cierran
  $salir.onclick = () => { quitar(); salir(); location.reload(); }; // recarga: no queda nada del profe a la vista
  $d.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    if (!$pw.value) { $err.textContent = 'Escribe tu contraseña.'; return; }
    $ok.disabled = true; $err.textContent = '';
    try { await Nube.desbloquear($pw.value); quitar(); }
    catch (er) { $err.textContent = er.message; $pw.select(); }
    finally { $ok.disabled = false; }
  };
  document.body.append($d); $d.showModal(); $pw.focus();
}
setInterval(mirarUso, 30000);
document.addEventListener('visibilitychange', mirarUso);
document.addEventListener('wheel', () => { mirarUso(); ultimoUso = Date.now(); }, { capture: true, passive: true });
for (const ev of ['pointerdown', 'keydown']) {
  document.addEventListener(ev, (e) => {
    const antes = Nube.bloqueada();
    mirarUso(); // al volver de la suspensión, el primer toque ya encuentra el candado
    if (!antes && Nube.bloqueada()) { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); return; }
    ultimoUso = Date.now();
  }, true);
}
function pintarBarraProfe() {
  const $b = document.getElementById('profe');
  document.body.classList.toggle('es-profe', Nube.isAdmin());
  if (Nube.isAdmin()) {
    const pend = esJefe() ? MATS().filter(porMirar).length : 0;
    $b.innerHTML = `<span class="profe-on" title="${esJefe() ? 'Profe principal' : 'Profe'}">${esJefe() ? '👑' : '✏️'} ${esc(yo().nombre)}</span>
      ${pend ? `<a class="boton peque aviso-revisar" href="#/ajustes">🔔 ${pend} por revisar</a>` : ''}
      <a class="boton peque" href="#/profe">🧰 Zona del profe</a>
      <a class="boton peque" href="#/clase">🏅 Pegatinas</a>
      <a class="boton peque" href="#/fiestas">🎄 Navidad y fiestas</a>
      <a class="boton peque" href="#/sala">🗄️ Sala</a>
      ${esJefe() ? '<a class="boton peque" href="#/ajustes">⚙️ Ajustes</a>' : ''}
      <button class="boton peque" id="cambiar-pw" type="button">🔑 Contraseña</button>
      <button class="boton peque" id="salir" type="button">🚪 Salir</button>`;
    document.getElementById('salir').onclick = () => salir();
    document.getElementById('cambiar-pw').onclick = async () => { if (await elegirContrasena()) toast('Contraseña cambiada. La anterior ya no sirve.'); };
  } else {
    $b.innerHTML = '<button class="entrar-profe" id="entrar" type="button">🔐 Soy el profe</button>';
    document.getElementById('entrar').onclick = () => entrar();
  }
}

// ---------- Favoritos y vistos ----------
const favs = () => pref.get('favs', []);
const esFav = (id) => favs().includes(id);
function alternarFav(id) {
  const f = favs(), i = f.indexOf(id);
  if (i >= 0) f.splice(i, 1); else f.unshift(id);
  pref.set('favs', f);
  document.querySelectorAll(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => { b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); });
  toast(i < 0 ? '⭐ Guardado en tus favoritos (en este dispositivo).' : 'Quitado de tus favoritos.');
  return i < 0;
}
function anotarVisto(id) {
  pref.set('vistos', [id, ...pref.get('vistos', []).filter((x) => x !== id)].slice(0, 8));
}
const porIds = (ids) => ids.map((id) => lista().find((m) => m.id === id)).filter(Boolean);

// ---------- Plantillas ----------
// Miniatura del material (la hace Publicar/portadas.mjs al subir desde el Mac). Si no tiene, se ve el icono de siempre
const conPortada = (m) => /^portadas\/[\w-]+\.jpg$/.test(m.portada || '');
const icoDe = (m, icono) => (conPortada(m) ? `<span class="mini-portada"><img src="${esc(m.portada)}?${encodeURIComponent(m.tam || '')}" alt="" loading="lazy" width="84" height="84"><i aria-hidden="true">${icono}</i></span>` : `<span class="ico">${icono}</span>`);
// Muchas imágenes de la misma carpeta seguidas (p. ej. las fotos del belén) salen en una sola tarjeta
function juntarFotos(items) {
  const clave = (m) => (m.grupo && !m.url && tipoDe(m).tipo === 'Imagen' ? [m.curso, m.asig || '', m.grupo].join('|') : '');
  const n = new Map(), vistos = new Set();
  for (const { m } of items) if (clave(m)) n.set(clave(m), (n.get(clave(m)) || 0) + 1);
  return items.flatMap((x) => {
    const k = clave(x.m);
    if (!k || n.get(k) < 3) return [x];
    if (vistos.has(k)) return [];
    vistos.add(k);
    return [{ ...x, fotos: n.get(k) }];
  });
}
const tarjetaFotos = (m, n) => `<li><a class="material" href="${esc(paginaDe(m))}" style="--m:${colorDe(m)}">${icoDe(m, '🖼️')}
    <span class="txt"><strong>${esc(m.grupo)}</strong><span class="frase">${n} imágenes</span><small>${esc(dondeDe(m))}${m.fecha ? ` · ${fmtFecha(m.fecha)}` : ''}</small></span>
    ${esNuevo(m) ? '<span class="etiqueta nuevo">¡Nuevo!</span>' : ''}<span class="flecha" aria-hidden="true">→</span></a></li>`;
function tarjeta(m, { conCurso = false, marcar = [], donde = '' } = {}) {
  const { tipo, icono } = tipoDe(m);
  let titulo = esc(m.titulo);
  for (const p of marcar) if (p) titulo = titulo.replace(new RegExp(`(${p.replace(/[\\\]^-]/g, '').split('').map((ch) => `[${ch}${ch.toUpperCase()}${{ a: 'áÁ', e: 'éÉ', i: 'íÍ', o: 'óÓ', u: 'úüÚÜ', n: 'ñÑ' }[ch] || ''}]`).join('')})`, 'g'), '<mark>$1</mark>');
  const id = esc(m.id);
  const ops = !Nube.isAdmin() ? '' : `<div class="mat-ops">
      ${dictamen(m)?.motivo && (esJefe() || m.autor === yo()?.id) && porMirar(m) ? `<p class="robot-motivo">🤖 ${apartado(m) ? 'El robot lo ha apartado' : 'El robot tiene dudas'}: ${esc(dictamen(m).motivo)}${esJefe() ? '' : apartado(m) ? ' Lo decidirá el profe principal.' : ''}</p>` : ''}
      ${esJefe() && !m.pendiente && porMirar(m) ? `<button class="boton mini aprobar" data-educativo="${id}" type="button">✅ Es educativo</button>` : ''}
      ${m.pendiente && esJefe() ? `<button class="boton mini aprobar" data-aprobar="${id}" type="button">✅ Aprobar</button><button class="boton mini peligro" data-rechazar="${id}" type="button">❌ Rechazar</button>` : ''}
      ${esArchivo(m) ? `<a class="boton mini" href="${esc(urlDe(m))}" download="${esc(m.ruta.split('/').pop())}" title="Descargar el archivo">⬇️ Descargar</a>` : ''}
      ${puede(m) ? `<button class="boton mini" data-editar="${id}" type="button" title="Cambiar nombre, carpeta o asignatura">✏️ Cambiar</button>` : ''}
      ${puedeMover(m) && m.asig ? `<button class="boton mini" data-mover="${id}" type="button" title="Pasarlo a otra carpeta">📂 Mover</button>` : ''}
      ${esJefe() ? partesDe(m).map((p) => `<button class="boton mini${p.abierta ? '' : ' aprobar'}" data-parte="${esc(p.id)}" type="button">${p.abierta ? `🙈 Ocultar ${esc(p.titulo)}` : `👁️ Publicar ${esc(p.titulo)}`}</button>`).join('') : ''}
      ${esJefe() && !m.pendiente ? `<button class="boton mini" data-destacar="${id}" type="button" title="Ponerlo el primero">${m.destacado ? '📌 Quitar' : '📌 Destacar'}</button>` : ''}
      ${puede(m) && m.ruta ? `<button class="boton mini" data-version="${id}" type="button" title="Cambiar el archivo por uno nuevo">🔄 Nueva versión</button>` : ''}
      ${puede(m) && !(m.pendiente && esJefe()) ? `<button class="boton mini peligro" data-borrar="${id}" type="button">🗑️ Borrar</button>` : ''}</div>`;
  const quien = Nube.isAdmin() && m.por ? ` · por ${esc(m.por)}` : '';
  const fav = esFav(m.id);
  return `<li><a class="material${m.destacado ? ' destacado' : ''}${m.pendiente || apartado(m) ? ' pendiente' : ''}" href="${esc(hrefDe(m))}" data-id="${esc(m.id)}" target="_blank" rel="noopener" style="--m:${colorDe(m)}">
    ${icoDe(m, icono)}
    <span class="txt"><strong>${titulo}</strong>${m.frase ? `<span class="frase">${esc(m.frase)}</span>` : ''}<small>${esc(tipo)}${conCurso ? ` · ${esc(donde || dondeDe(m))}` : ''}${m.fecha ? ` · ${fmtFecha(m.fecha)}` : ''}${quien}</small></span>
    ${m.pendiente ? '<span class="etiqueta espera">⏳ Por revisar</span>' : apartado(m) ? '<span class="etiqueta espera">🤖 Apartado</span>' : m.destacado ? '<span class="etiqueta pin">📌</span>' : esNuevo(m) ? '<span class="etiqueta nuevo">¡Nuevo!</span>' : ''}
    <span class="flecha" aria-hidden="true">→</span></a>
    <button class="fav${fav ? ' on' : ''}" type="button" data-fav="${esc(m.id)}" aria-pressed="${fav}" aria-label="Favorito: ${esc(m.titulo)}" title="Guardar en favoritos">★</button>${ops}</li>`;
}
function listaAgrupada(mats, marcar = []) {
  const dest = mats.filter((m) => m.destacado);
  const grupos = new Map();
  for (const m of [...mats].filter((x) => !x.destacado).sort((a, b) => ordenar(a.titulo, b.titulo))) { const g = m.grupo || ''; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(m); }
  return (dest.length ? `<h3 class="grupo">📌 Destacado</h3><ul class="materiales">${dest.map((m) => tarjeta(m, { marcar })).join('')}</ul>` : '') +
    [...grupos.keys()].sort((a, b) => (a !== '') - (b !== '') || ordenar(a, b)).map((g) =>
      `<div class="carpeta" data-carpeta="${esc(g)}">${g ? `<h3 class="grupo">📂 ${esc(g)}</h3>` : ''}<ul class="materiales">${grupos.get(g).map((m) => tarjeta(m, { marcar })).join('')}</ul></div>`).join('');
}
const vacio = (texto = 'Aquí todavía no hay nada.') => `<div class="vacio"><span>🪁</span><p>${esc(texto)}</p>${Nube.isAdmin() ? '<p class="pista">Sube algo con el recuadro de arriba.</p>' : ''}</div>`;
function migas(items) {
  document.getElementById('migas').innerHTML = items.map(([t, h]) => (h ? `<li><a href="${h}">${esc(t)}</a></li>` : `<li aria-current="page">${esc(t)}</li>`)).join('');
}
function marco({ titulo, color = '#ef476f', portada = false }) {
  document.title = titulo === COLE.titulo ? titulo : `${titulo} · ${COLE.titulo}`;
  document.body.classList.toggle('portada', portada);
  document.body.style.setProperty('--c', color);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
}
function animarEntrada(el = $app) {
  if (el === $app) { $app.classList.remove('entra'); void $app.offsetWidth; $app.classList.add('entra'); }
  el.querySelectorAll('.cursos > li, .asignaturas > li, .materiales > li, .avisos > li, .examenes > li, .infos > li').forEach((li, i) => li.style.setProperty('--i', Math.min(i, 14)));
}

// ---------- Tablón de avisos ----------
function tablon(cursoSlug) {
  const admin = esJefe(), puedo = puedeTablon() && (!cursoSlug || puedePublicarEn(cursoSlug));
  const lista = (admin ? AVISOS : AVISOS.filter((a) => avisosActivos().includes(a) || (Nube.isAdmin() && esMio(a)))).filter((a) => (cursoSlug ? a.curso === cursoSlug : true));
  if (!lista.length && !puedo) return '';
  const colores = ['#fff176', '#ffcc80', '#a5d6a7', '#90caf9', '#f48fb1', '#ce93d8'];
  return `<section class="tablon" aria-label="Avisos">
    <div class="tablon-cab"><h2 class="seccion">📌 Avisos${cursoSlug ? '' : ' del cole'}</h2>
    ${puedo ? `<button class="boton peque" type="button" data-aviso-nuevo="${esc(cursoSlug || '')}">➕ Nuevo aviso</button>` : ''}</div>
    ${lista.length ? `<ul class="avisos">${lista.map((a, i) => {
      const c = a.curso && curso(a.curso), caducado = a.hasta && a.hasta < hoy();
      return `<li class="aviso${caducado ? ' caducado' : ''}" style="--n:${colorOk(a.color, colores[i % colores.length])};--r:${[-1.5, 1, -0.5, 1.5][i % 4]}deg">
        <span class="chincheta" aria-hidden="true"></span>
        <p class="aviso-texto"><span class="aviso-emoji">${esc(a.emoji || '📣')}</span> ${enlazar(a.texto)}</p>
        <p class="aviso-pie">${c ? `Para ${esc(nombreCurso(c))}` : 'Para todo el cole'}${a.hasta ? ` · ${caducado ? 'caducó el' : 'hasta el'} ${fmtDia(a.hasta)}` : ''}</p>
        ${Nube.isAdmin() && !admin && a.por ? `<p class="aviso-pie">Por ${esc(a.por)}</p>` : ''}
        ${Nube.isAdmin() && esMio(a) ? `<div class="mat-ops"><button class="boton mini" data-aviso-editar="${esc(a.id)}" type="button">✏️ Cambiar</button><button class="boton mini peligro" data-aviso-borrar="${esc(a.id)}" type="button">🗑️ Quitar</button></div>` : ''}
      </li>`; }).join('')}</ul>` : '<p class="pista">No hay avisos. Los que pongas aquí los verán las familias en la portada.</p>'}
  </section>`;
}

// ---------- Exámenes ----------
const diasHasta = (f) => Math.round((new Date(f + 'T12:00') - new Date(hoy() + 'T12:00')) / 864e5);
function cuentaAtras(f) {
  const d = diasHasta(f);
  return d < 0 ? (d === -1 ? 'Fue ayer' : `Hace ${-d} días`) : d === 0 ? '¡Es hoy!' : d === 1 ? '¡Mañana!' : d < 7 ? `En ${d} días` : d < 14 ? 'En 1 semana' : `En ${Math.floor(d / 7)} semanas`;
}
const puedeExamen = (e) => esJefe() || (!!yo() && e.autor === yo().id && puedeEn(e.curso, e.asig));
const ordenExamen = (a, b) => a.fecha.localeCompare(b.fecha) || (a.curso || '').localeCompare(b.curso || '');
const examenesDe = (cs, as, pasados = false) => EXAMENES.filter((e) => (!cs || e.curso === cs) && (!as || e.asig === as) && (pasados ? e.fecha < hoy() : e.fecha >= hoy()));
function nombreExamen(e, conCurso = true) {
  const c = curso(e.curso), a = e.asig && asignatura(e.asig);
  return `Examen de ${a ? a.carpeta : 'clase'}${e.titulo ? `: ${e.titulo}` : ''}${conCurso && c ? ` (${c.comun ? c.nombre : c.nombre + ' Primaria'})` : ''}`;
}
function tarjetaExamen(e, { conCurso = true } = {}) {
  const c = curso(e.curso), a = e.asig && asignatura(e.asig), d = new Date(e.fecha + 'T12:00'), n = diasHasta(e.fecha);
  const id = esc(e.id);
  return `<li class="examen${n < 0 ? ' pasado' : n <= 2 ? ' pronto' : ''}" style="--a:${a?.color || c?.color || '#3b8fe6'}">
    <span class="ex-fecha" aria-hidden="true"><small>${d.toLocaleDateString('es-ES', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('es-ES', { month: 'short' })}</small></span>
    <span class="ex-texto">
      <strong>${a ? `${esc(a.icono)} ${esc(a.carpeta)}` : '📝 Examen'}</strong>
      ${e.titulo ? `<span class="ex-tema">${esc(e.titulo)}</span>` : ''}
      <small>${conCurso && c ? `<span class="ex-curso" style="--c:${c.color}">${esc(corto(c))}</span>` : ''}<span class="ex-cuenta">${cuentaAtras(e.fecha)}</span><span class="sr">, ${d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>${Nube.isAdmin() && e.por ? ` · por ${esc(e.por)}` : ''}</small>
      ${e.notas ? `<span class="ex-notas">${enlazar(e.notas)}</span>` : ''}
    </span>
    <span class="ex-ops">${n >= 0 ? `<button class="boton mini" type="button" data-ics="${id}" title="Añadir a mi calendario" aria-label="Añadir a mi calendario">📅</button>` : ''}
      ${puedeExamen(e) ? `<button class="boton mini" type="button" data-examen-editar="${id}" title="Cambiar" aria-label="Cambiar">✏️</button><button class="boton mini peligro" type="button" data-examen-borrar="${id}" title="Quitar" aria-label="Quitar">🗑️</button>` : ''}</span>
  </li>`;
}
function tablonExamenes(cs = '', as = '', { limite = 0 } = {}) {
  const profe = Nube.isAdmin();
  const l = examenesDe(cs, as).sort(ordenExamen);
  if (!l.length && !profe) return '';
  const vis = limite ? l.slice(0, limite) : l;
  return `<section class="tablon tablon-ex" aria-label="Próximos exámenes">
    <div class="tablon-cab"><h2 class="seccion">📅 Próximos exámenes</h2><div class="cab-ops">
      ${l.length ? `<button class="boton peque" type="button" data-ics-todos="${esc(cs)}|${esc(as)}" title="Descarga las fechas para el calendario del móvil o del ordenador">📲 Al calendario</button>` : ''}
      ${!cs ? '<a class="boton peque" href="#/examenes">🗓️ Ver todos</a>' : ''}
      ${profe && (as ? puedeEn(cs, as) : cs ? puedeCurso(cs) : tengoMaterias()) ? `<button class="boton peque principal" type="button" data-examen-nuevo="${esc(cs)}|${esc(as)}">➕ Nuevo examen</button>` : ''}</div></div>
    ${l.length ? `<ul class="examenes">${vis.map((e) => tarjetaExamen(e, { conCurso: !cs })).join('')}</ul>
      ${limite && l.length > limite ? `<p class="mas"><a href="#/examenes">Ver los ${l.length} exámenes →</a></p>` : ''}`
      : '<p class="pista">No hay exámenes apuntados. Los que pongas aquí los verán las familias.</p>'}
  </section>`;
}
// Archivo .ics: lo abre el calendario del móvil o del ordenador
function descargarCalendario(lista, nombre) {
  if (!lista.length) return toast('No hay exámenes que añadir.', true);
  const dia = (f) => f.replace(/-/g, '');
  const siguiente = (f) => { const x = new Date(f + 'T12:00'); x.setDate(x.getDate() + 1); return dia(x.toLocaleDateString('sv')); };
  const t = (v) => String(v).replace(/[\\;,]/g, (m) => '\\' + m).replace(/\r?\n/g, '\\n');
  const sello = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const eventos = lista.map((e) => ['BEGIN:VEVENT', `UID:${e.id}-${e.fecha}@${location.host || 'mi-cole'}`, `DTSTAMP:${sello}`,
    `DTSTART;VALUE=DATE:${dia(e.fecha)}`, `DTEND;VALUE=DATE:${siguiente(e.fecha)}`, `SUMMARY:${t('📝 ' + nombreExamen(e))}`,
    `DESCRIPTION:${t([e.notas, `${COLE.titulo}: ${Nube.config.base}#/${e.curso}${e.asig ? '/' + e.asig : ''}`].filter(Boolean).join('\n\n'))}`,
    'BEGIN:VALARM', 'TRIGGER:-PT6H', 'ACTION:DISPLAY', `DESCRIPTION:${t('Mañana: ' + nombreExamen(e))}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  const doblar = (linea) => { // líneas de máximo 75 bytes, como pide el estándar
    const te = new TextEncoder(), partes = []; let cur = '', n = 0;
    for (const ch of linea) { const b = te.encode(ch).length; if (n + b > 74) { partes.push(cur); cur = ' '; n = 1; } cur += ch; n += b; }
    return [...partes, cur].join('\r\n');
  };
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${t(COLE.titulo)}//ES`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...eventos, 'END:VCALENDAR'].join('\r\n').split('\r\n').map(doblar).join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar;charset=utf-8' }));
  a.download = `${nombre.replace(/[^\p{L}\p{N} .-]+/gu, '').trim() || 'examenes'}.ics`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(lista.length === 1 ? '📅 Ábrelo para añadirlo a tu calendario (te avisará el día antes).' : `📅 Ábrelo para añadir ${lista.length} exámenes a tu calendario (te avisará el día antes).`);
}
async function guardarExamenes(message, fn) {
  const r = await run(() => Nube.commit({ message, json: { 'examenes.json': { fn: (d) => ({ examenes: fn(d.examenes || []).sort(ordenExamen) }), vacio: { examenes: [] } } } }));
  EXAMENES = r['examenes.json'].examenes;
  vigilarPublicacion();
  ruta();
}
async function editarExamen(id, cs = '', as = '') {
  const e = EXAMENES.find((x) => x.id === id) || { curso: cs || pref.get('ultimo-curso-ex', ''), asig: as, fecha: '', titulo: '', notas: '' };
  if (id && !puedeExamen(e)) return;
  if (!id && !tengoMaterias()) return toast(SIN_MATERIA, true);
  const cursosEx = COLE.cursos.filter((c) => !c.comun && puedeCurso(c.slug));
  if (!id && cs && !puedeCurso(cs)) e.curso = cursosEx[0]?.slug || '';
  const opAsig = [['', '— Otra o varias —'], ...COLE.asignaturas.map((a) => [a.slug, `${a.icono} ${a.carpeta}`])];
  const r = await dialogo({
    title: id ? '✏️ Cambiar examen' : '📅 Nuevo examen',
    html: 'Lo verán las familias en la portada y en la página del curso, con una cuenta atrás. Desaparece solo cuando pasa la fecha.',
    fields: [
      { name: 'curso', label: 'Curso', type: 'select', value: e.curso || cursosEx[0]?.slug, options: (misMaterias() ? cursosEx : COLE.cursos).map((c) => [c.slug, nombreCurso(c)]) },
      { name: 'asig', label: 'Asignatura', type: 'select', value: e.asig || '', options: opAsig, optional: true },
      { name: 'fecha', label: 'Día del examen', type: 'date', value: e.fecha },
      { name: 'titulo', label: 'Qué entra', value: e.titulo, optional: true },
      { name: 'notas', label: 'Notas para las familias', type: 'textarea', value: e.notas, optional: true },
    ],
    ok: id ? 'Guardar' : 'Apuntar examen', ancho: true,
    validate: (v) => {
      if (!v.fecha) return 'Elige el día del examen.';
      if (!id && v.fecha < hoy()) return 'Esa fecha ya ha pasado.';
      const c = curso(v.curso);
      if (v.asig && c && !asignaturasDe(c).some((a) => a.slug === v.asig)) return `${asignatura(v.asig)?.carpeta || 'Esa asignatura'} no está en ${nombreCurso(c)}. Elige otra o «Otra o varias».`;
      if (!v.asig && !v.titulo) return 'Elige la asignatura o escribe qué entra.';
      if (!puedeEn(v.curso, v.asig)) return v.asig ? `${SIN_MATERIA}` : 'Elige una de tus asignaturas (no tienes «Otra o varias» de ese curso).';
      return (v.notas || '').length > 800 ? 'Las notas son demasiado largas (máximo 800 letras).' : '';
    },
  });
  if (!r) return;
  pref.set('ultimo-curso-ex', r.curso);
  const nuevo = { ...e, id: id || crypto.randomUUID().slice(0, 8), curso: r.curso, asig: r.asig, fecha: r.fecha, titulo: (r.titulo || '').slice(0, 140), notas: (r.notas || '').slice(0, 800),
    ...(id ? {} : { autor: yo().id, por: yo().nombre, creado: new Date().toISOString() }) };
  try {
    await guardarExamenes(`${id ? 'Cambia' : 'Apunta'} ${nombreExamen(nuevo)} el ${r.fecha}`, (l) => (id ? l.map((x) => (x.id === id ? nuevo : x)) : [...l, nuevo]));
    toast(id ? 'Examen cambiado.' : `📅 Apuntado: ${nombreExamen(nuevo)}, ${fmtDia(r.fecha)}.`);
  } catch (err) { toast(err.message, true); }
}
async function borrarExamen(id) {
  const e = EXAMENES.find((x) => x.id === id);
  if (!e || !puedeExamen(e)) return;
  if (!(await dialogo({ title: '¿Quitar este examen?', html: `<b>${esc(nombreExamen(e))}</b>, ${esc(fmtDia(e.fecha))}.`, ok: 'Quitar', danger: true }))) return;
  try {
    await guardarExamenes(`Quita ${nombreExamen(e)}`, (l) => l.filter((x) => x.id !== id));
    toast('Examen quitado.', false, { texto: '↩️ Deshacer', fn: () => guardarExamenes('Recupera un examen', (l) => [...l, e]).catch((err) => toast(err.message, true)) });
  } catch (err) { toast(err.message, true); }
}
function paginaExamenes() {
  marco({ titulo: 'Exámenes', color: '#3b8fe6' });
  migas([['📅 Exámenes']]);
  const filtro = curso(pref.get('filtro-ex', '')) ? pref.get('filtro-ex', '') : '';
  const cs = COLE.cursos.filter((c) => EXAMENES.some((e) => e.curso === c.slug));
  const prox = examenesDe(filtro).sort(ordenExamen), pasados = examenesDe(filtro, '', true).sort((a, b) => ordenExamen(b, a));
  const porMes = prox.reduce((o, e) => { const k = e.fecha.slice(0, 7); (o[k] = o[k] || []).push(e); return o; }, {});
  const mes = (k) => { const t = new Date(k + '-15T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
  $app.innerHTML = `<header class="cabecera" style="--c:#3b8fe6"><span class="emoji grande">📅</span>
      <div class="cab-texto"><p class="antetitulo">Calendario</p><h1>Exámenes</h1><p class="cuenta">${prox.length === 1 ? '1 próximo examen' : `${prox.length} próximos exámenes`}</p></div>
      ${botonCompartir()}</header>
    <div class="herramientas">
      ${cs.length > 1 ? `<div class="chips" role="group" aria-label="Curso"><button type="button" class="chip${filtro ? '' : ' on'}" data-filtro-ex="">Todos</button>${cs.map((c) => `<button type="button" class="chip${filtro === c.slug ? ' on' : ''}" data-filtro-ex="${c.slug}" style="--c:${c.color}">${esc(corto(c))}</button>`).join('')}</div>` : ''}
      <div class="cab-ops">${prox.length ? `<button class="boton peque" type="button" data-ics-todos="${esc(filtro)}|">📲 Todo al calendario</button>` : ''}
      ${Nube.isAdmin() && tengoMaterias() ? `<button class="boton peque principal" type="button" data-examen-nuevo="${esc(filtro)}|">➕ Nuevo examen</button>` : ''}</div>
    </div>
    ${prox.length ? Object.entries(porMes).map(([k, l]) => `<h2 class="seccion">${esc(mes(k))}</h2><ul class="examenes">${l.map((e) => tarjetaExamen(e, { conCurso: !filtro })).join('')}</ul>`).join('')
      : '<div class="vacio"><span>🏖️</span><p>No hay exámenes a la vista.</p></div>'}
    ${pasados.length ? `<details class="pasados"><summary>Exámenes que ya han pasado (${pasados.length})</summary><ul class="examenes">${pasados.map((e) => tarjetaExamen(e, { conCurso: !filtro })).join('')}</ul></details>` : ''}`;
  $app.querySelectorAll('[data-filtro-ex]').forEach((b) => (b.onclick = () => { pref.set('filtro-ex', b.dataset.filtroEx); paginaExamenes(); animarEntrada(); }));
}

// ---------- Información importante (fija; solo el profe principal la cambia) ----------
const COLORES_INFO = ['#3b8fe6', '#2ec27e', '#f7c531', '#ff9f43', '#f15bb5', '#9b5de5', '#ff6b6b', '#00b4d8'];
function tarjetaInfo(x, i, todos) {
  const c = x.curso && curso(x.curso), admin = esJefe(), mio = Nube.isAdmin() && esMio(x), largo = (x.texto || '').length > 260 || (x.texto || '').split('\n').length > 5;
  const id = esc(x.id), pos = todos.indexOf(x);
  return `<li class="info${largo ? ' larga' : ''}" style="--a:${colorOk(x.color, COLORES_INFO[i % COLORES_INFO.length])}">
    <h3><span class="info-emoji">${esc(x.emoji || 'ℹ️')}</span> ${esc(x.titulo)}</h3>
    ${c ? `<span class="ex-curso" style="--c:${c.color}">${esc(nombreCurso(c))}</span>` : ''}
    <div class="info-texto">${enlazar(x.texto || '').replace(/\n/g, '<br>')}</div>
    ${largo ? '<button class="leer-mas" type="button" data-leer-mas aria-expanded="false">Leer más ▾</button>' : ''}
    ${Nube.isAdmin() && x.por && !admin ? `<p class="pista">Por ${esc(x.por)}</p>` : ''}
    ${mio ? `<div class="mat-ops"><button class="boton mini" type="button" data-info-editar="${id}">✏️ Cambiar</button>
      ${admin && pos > 0 ? `<button class="boton mini" type="button" data-info-mover="${id}|-1" title="Subir" aria-label="Subir">⬆️</button>` : ''}
      ${admin && pos < todos.length - 1 ? `<button class="boton mini" type="button" data-info-mover="${id}|1" title="Bajar" aria-label="Bajar">⬇️</button>` : ''}
      <button class="boton mini peligro" type="button" data-info-borrar="${id}">🗑️ Quitar</button></div>` : ''}
  </li>`;
}
function tablonInfo(cs = '', { todo = false } = {}) {
  const admin = puedeTablon() && (todo || !cs || puedePublicarEn(cs));
  const l = INFO.filter((x) => todo || (cs ? x.curso === cs : !x.curso));
  const otras = !cs && !todo ? INFO.filter((x) => x.curso).length : 0;
  if (!l.length && !admin && !otras) return '';
  return `<section class="tablon tablon-info" aria-label="Información">
    <div class="tablon-cab"><h2 class="seccion">ℹ️ Información${cs ? ' del curso' : todo ? '' : ' importante'}</h2><div class="cab-ops">
      ${!cs && !todo && (otras || l.length) ? '<a class="boton peque" href="#/info">📖 Ver toda</a>' : ''}
      ${admin ? `<button class="boton peque principal" type="button" data-info-nuevo="${esc(cs)}">➕ Nueva información</button>` : ''}</div></div>
    ${l.length ? `<ul class="infos">${l.map((x, i) => tarjetaInfo(x, i, INFO)).join('')}</ul>`
      : admin ? '<p class="pista">Todavía no hay información. La que pongas aquí la verán las familias.</p>' : ''}
    ${otras && !l.length ? `<p class="pista">Hay información de cada curso en <a href="#/info">Información</a>.</p>` : ''}
  </section>`;
}
async function guardarInfo(message, fn) {
  const r = await run(() => Nube.commit({ message, json: { 'info.json': { fn: (d) => ({ info: fn(d.info || []) }), vacio: { info: [] } } } }));
  INFO = r['info.json'].info;
  vigilarPublicacion();
  ruta();
}
async function editarInfo(id, cs = '') {
  const x = INFO.find((y) => y.id === id) || { titulo: '', texto: '', emoji: 'ℹ️', curso: puedePublicarEn(cs) ? cs : (destinosTablon()[0]?.[0] ?? ''), color: '', nuevo: true };
  if (!puedeTablon() || (id && !esMio(x))) return toast(SIN_MATERIA, true);
  const r = await dialogo({
    title: id ? '✏️ Cambiar información' : 'ℹ️ Nueva información',
    html: 'Información que se queda hasta que la quites. Los enlaces que escribas se podrán pulsar. Para avisos con fecha usa el 📌 tablón de avisos.',
    fields: [
      { name: 'titulo', label: 'Título', value: x.titulo },
      { name: 'emoji', label: 'Dibujo', value: x.emoji, list: ['ℹ️', '🕘', '📞', '✉️', '🎒', '📋', '🍽️', '🚌', '🏫', '📚', '💻', '🧑‍⚕️', '🩳', '🔗', '⭐', '❤️'] },
      { name: 'texto', label: 'Texto', type: 'textarea', value: x.texto },
      { name: 'curso', label: 'Para', type: 'select', value: x.curso || '', options: destinosTablon(id ? x.curso || '' : null, 'Todo el cole (sale en la portada)') },
      { name: 'color', label: 'Color', type: 'color', value: x.color || COLORES_INFO[INFO.length % COLORES_INFO.length] },
    ],
    ok: id ? 'Guardar' : 'Publicar', ancho: true,
    validate: (v) => (!v.titulo ? 'Escribe un título.' : !v.texto ? 'Escribe el texto.' : v.texto.length > 3000 ? 'Es demasiado largo (máximo 3000 letras).' : ''),
  });
  if (!r) return;
  if (!puedePublicarEn(r.curso)) return toast(SIN_MATERIA, true);
  const { nuevo: _n, ...xx } = x;
  const nuevo = { ...xx, id: id || crypto.randomUUID().slice(0, 8), titulo: r.titulo.slice(0, 100), texto: r.texto, emoji: [...r.emoji].slice(0, 2).join('') || 'ℹ️', curso: r.curso, color: r.color, fecha: new Date().toISOString(), ...(id ? {} : { autor: yo().id, por: yo().nombre }) };
  try {
    await guardarInfo(`${id ? 'Cambia' : 'Añade'} la información «${nuevo.titulo}»`, (l) => (id ? l.map((y) => (y.id === id ? nuevo : y)) : [...l, nuevo]));
    toast(id ? 'Información cambiada.' : 'ℹ️ Información publicada.');
  } catch (err) { toast(err.message, true); }
}
async function moverInfo(id, d) {
  if (!esJefe()) return;
  try {
    await guardarInfo('Ordena la información', (l) => {
      const i = l.findIndex((y) => y.id === id), j = i + d;
      if (i < 0 || j < 0 || j >= l.length) return l;
      [l[i], l[j]] = [l[j], l[i]];
      return l;
    });
  } catch (err) { toast(err.message, true); }
}
async function borrarInfo(id) {
  const x = INFO.find((y) => y.id === id);
  if (x && !esMio(x)) return;
  if (!x || !(await dialogo({ title: '¿Quitar esta información?', html: `<b>${esc(x.titulo)}</b>`, ok: 'Quitar', danger: true }))) return;
  const pos = INFO.indexOf(x);
  try {
    await guardarInfo(`Quita la información «${x.titulo}»`, (l) => l.filter((y) => y.id !== id));
    toast('Información quitada.', false, { texto: '↩️ Deshacer', fn: () => guardarInfo('Recupera información', (l) => [...l.slice(0, pos), x, ...l.slice(pos)]).catch((err) => toast(err.message, true)) });
  } catch (err) { toast(err.message, true); }
}
function paginaInfo() {
  marco({ titulo: 'Información', color: '#2ec27e' });
  migas([['ℹ️ Información']]);
  const grupos = [['', 'Para todo el cole'], ...COLE.cursos.map((c) => [c.slug, nombreCurso(c)])].map(([cs, t]) => [cs, t, INFO.filter((x) => (x.curso || '') === cs)]).filter(([, , l]) => l.length);
  $app.innerHTML = `<header class="cabecera" style="--c:#2ec27e"><span class="emoji grande">ℹ️</span>
      <div class="cab-texto"><p class="antetitulo">Para familias y alumnos</p><h1>Información</h1><p class="cuenta">${INFO.length === 1 ? '1 apartado' : `${INFO.length} apartados`}</p></div>
      ${botonCompartir()}</header>
    ${esJefe() ? '<div class="herramientas"><div class="cab-ops"><button class="boton peque principal" type="button" data-info-nuevo="">➕ Nueva información</button></div></div>' : ''}
    ${grupos.length ? grupos.map(([, t, l]) => `<h2 class="seccion">${esc(t)}</h2><ul class="infos">${l.map((x, i) => tarjetaInfo(x, i, INFO)).join('')}</ul>`).join('')
      : '<div class="vacio"><span>📭</span><p>Todavía no hay información.</p></div>'}`;
}

// ---------- Páginas ----------
function saludo() {
  const h = new Date().getHours();
  const [ico, txt] = h < 6 ? ['🌙', '¡Buenas noches!'] : h < 14 ? ['☀️', '¡Buenos días!'] : h < 21 ? ['🌤️', '¡Buenas tardes!'] : ['🌙', '¡Buenas noches!'];
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return `${ico} ${txt} Hoy es ${fecha}.`;
}
function portada() {
  marco({ titulo: COLE.titulo, portada: true, color: '#3b8fe6' });
  migas([]);
  const cs = cursos();
  const logo = [...COLE.titulo].map((ch, i) => (ch === ' ' ? ' ' : `<span style="color:${COLE.cursos[i % COLE.cursos.length].color};--r:${(i % 2 ? 1 : -1) * (2 + (i % 3) * 2)}deg;--d:${i * 0.07}s">${esc(ch)}</span>`)).join('');
  const recientes = juntarFotos(sinRepetir(lista().filter((m) => !m.pendiente && !apartado(m)).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')))).slice(0, 8);
  const misFavs = porIds(favs()), vistos = porIds(pref.get('vistos', [])).slice(0, 4);
  const filtro = pref.get('filtro', '');
  $app.innerHTML = `
<header class="hero">
  ${dibujosFiesta() || `<svg class="garabato g1" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 5l12 30 33 3-25 21 8 33-28-18-28 18 8-33L5 38l33-3z" fill="#f7c531" stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round"/></svg>
  <svg class="garabato g2" viewBox="0 0 120 40" aria-hidden="true"><path d="M4 20c12-18 22 18 34 0s22 18 34 0 22 18 34 0" fill="none" stroke="#3b8fe6" stroke-width="7" stroke-linecap="round"/></svg>
  <svg class="garabato g3" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="#2ec27e" stroke="#1d1b2c" stroke-width="5"/><circle cx="50" cy="50" r="14" fill="#fffaf0" stroke="#1d1b2c" stroke-width="5"/></svg>
  <svg class="garabato g4" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L94 88H6z" fill="#f15bb5" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/></svg>
  <svg class="garabato g5" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4v52M4 30h52" stroke="#ff6b6b" stroke-width="9" stroke-linecap="round"/></svg>
  <svg class="garabato g6" viewBox="0 0 100 100" aria-hidden="true"><path d="M20 70c0-30 60-30 60 0" fill="none" stroke="#9b5de5" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="28" r="9" fill="#ff9f43" stroke="#1d1b2c" stroke-width="4"/></svg>`}
  <p class="saludo">${esc(saludo())}</p>
  ${tituloFiesta(`<h1 class="logo-grande">${gorroFiesta()}${logo}</h1>`)}
  <p class="subtitulo">${esc(COLE.subtitulo)}</p>
  ${lineaFiesta()}
  ${panelRetos()}
  <div class="buscador"><span aria-hidden="true">🔎</span><input id="buscar" type="search" aria-label="Buscar materiales" placeholder="Busca entre ${nMat(lista().length)}…" autocomplete="off"><kbd title="Pulsa / para buscar">/</kbd></div>
  <div class="chips" role="group" aria-label="Buscar solo en un curso">
    <button type="button" class="chip${filtro ? '' : ' on'}" data-filtro="">Todos</button>
    ${cs.map((c) => `<button type="button" class="chip${filtro === c.slug ? ' on' : ''}" data-filtro="${c.slug}" style="--c:${c.color}">${esc(corto(c))}</button>`).join('')}
  </div>
</header>
<section id="resultados" hidden aria-live="polite"><h2 class="seccion" id="res-titulo">Resultados</h2><ul class="materiales" id="lista"></ul><div class="vacio" id="nada" hidden><span>🤷</span><p>No hay nada que coincida.</p><p class="pista">Prueba con otra palabra o busca en todos los cursos.</p></div></section>
<div id="inicio">
${tablon('')}
${tablonExamenes('', '', { limite: 6 })}
${tablonInfo('')}
<h2 class="seccion">🎒 Elige tu curso</h2>
<ul class="cursos">
${cs.map((c, i) => { const n = de(c.slug).length, nuevos = de(c.slug).filter(esNuevo).length; return `<li><a href="#/${c.slug}" style="--c:${c.color};--r:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg" class="${c.comun ? 'comun' : ''}">
  <span class="numero">${esc(c.comun ? '★' : c.nombre)}</span>
  <span class="nombre">${esc(c.comun ? c.nombre : 'Primaria')}</span>
  <span class="ciclo">${esc(c.ciclo || '')}</span>
  ${nuevos ? `<span class="burbuja" title="${nuevos} nuevos">${nuevos} nuevo${nuevos > 1 ? 's' : ''}</span>` : ''}
  <span class="pegatina">${nMat(n)}</span></a></li>`; }).join('')}
</ul>
${arbolFiesta()}
${tarjetaInstalar()}
${misFavs.length ? `<h2 class="seccion">⭐ Tus favoritos</h2><ul class="materiales">${misFavs.map((m) => tarjeta(m, { conCurso: true })).join('')}</ul>` : ''}
${vistos.length ? `<h2 class="seccion">👀 Lo que has abierto hace poco</h2><ul class="materiales">${vistos.map((m) => tarjeta(m, { conCurso: true })).join('')}</ul>` : ''}
${recientes.length ? `<h2 class="seccion">✨ Lo último que se ha subido</h2><ul class="materiales">${recientes.map(({ m, donde, fotos }) => (fotos ? tarjetaFotos(m, fotos) : tarjeta(m, { conCurso: true, donde }))).join('')}</ul>` : ''}
</div>`;
  repartirFiguras(true);
  const q = document.getElementById('buscar');
  let filtroActual = filtro;
  const buscar = () => {
    const t = norm(q.value.trim());
    document.getElementById('resultados').hidden = !t;
    document.getElementById('inicio').hidden = !!t;
    if (!t) return;
    const palabras = t.split(/\s+/);
    const r = lista().filter((m) => {
      if (filtroActual && m.curso !== filtroActual) return false;
      const s = norm([m.titulo, m.frase, tipoDe(m).tipo, dondeDe(m), m.grupo].filter(Boolean).join(' '));
      return palabras.every((p) => s.includes(p));
    }).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
    const c = filtroActual && curso(filtroActual);
    document.getElementById('res-titulo').textContent = `${r.length === 1 ? '1 resultado' : `${r.length} resultados`}${c ? ` en ${nombreCurso(c)}` : ''}`;
    document.getElementById('lista').innerHTML = r.map((m) => tarjeta(m, { conCurso: true, marcar: palabras })).join('');
    document.getElementById('nada').hidden = r.length > 0;
    animarEntrada(document.getElementById('lista'));
  };
  q.addEventListener('input', buscar);
  q.addEventListener('focus', () => $app.querySelector('.hero')?.classList.add('buscando'), { once: true }); // en el móvil, los filtros salen al buscar
  $app.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => {
    filtroActual = b.dataset.filtro;
    pref.set('filtro', filtroActual);
    $app.querySelectorAll('[data-filtro]').forEach((x) => x.classList.toggle('on', x === b));
    q.placeholder = filtroActual ? `Busca en ${nombreCurso(curso(filtroActual))}…` : `Busca entre ${nMat(lista().length)}…`;
    if (q.value.trim()) buscar(); else q.focus();
  }));
  if (filtroActual && curso(filtroActual)) q.placeholder = `Busca en ${nombreCurso(curso(filtroActual))}…`;
}

function botonCompartir() { return '<button class="boton peque compartir" type="button" data-compartir-pagina>🔗 Compartir</button>'; }
// Recuerda el último curso abierto: la próxima vez la web se abre directamente en él (ver «inicio»)
const recordarCurso = (c) => { if (!c.comun && !Nube.isAdmin()) pref.set('mi-curso', c.slug); };
function paginaCurso(c) {
  recordarCurso(c);
  marco({ titulo: nombreCurso(c), color: c.color });
  migas([[nombreCurso(c)]]);
  const asigs = asignaturasDe(c);
  const sueltos = de(c.slug, '');
  $app.innerHTML = `<header class="cabecera curso" style="--c:${c.color}">
      <span class="numero">${esc(c.comun ? '★' : c.nombre)}</span>
      <div class="cab-texto"><p class="antetitulo">${esc(c.ciclo || 'Materiales')}</p><h1>${esc(nombreCurso(c))}</h1><p class="cuenta">${nMat(de(c.slug).length)}</p></div>
      <div class="cab-botones">${botonCompartir()}<a class="boton peque cambiar-curso" href="#/">🔀 Otro curso</a></div></header>
    ${lineaFiesta()}
    ${c.slug === '5-primaria' ? panelRetos() : ''}
    ${tablon(c.slug)}
    ${c.comun ? '' : tablonExamenes(c.slug)}
    ${tablonInfo(c.slug)}
    ${enlaceLibreta(c.slug)}
    ${enlacesRepaso(c.slug)}
    ${asigs.length ? `<h2 class="seccion">📚 Asignaturas</h2><ul class="asignaturas">${asigs.map((a, i) => { const ms = de(c.slug, a.slug), n = ms.length, nuevos = ms.filter(esNuevo).length; return `<li><a href="#/${c.slug}/${a.slug}" style="--a:${a.color};--r:${(i % 2 ? 1 : -1) * 0.8}deg" class="${n ? '' : 'sin'}">
      <span class="emoji">${esc(a.icono)}</span><strong>${esc(a.carpeta)}</strong><small>${n ? nMat(n) : 'vacía'}</small>${nuevos ? '<span class="punto" title="Hay cosas nuevas"></span>' : ''}</a></li>`; }).join('')}</ul>` : ''}
    ${c.comun ? subida(c, null) : ''}
    ${sueltos.length ? `<h2 class="seccion">${c.comun ? '🗂️ Materiales' : '🗂️ Otros materiales del curso'}</h2>${listaAgrupada(sueltos)}` : c.comun ? vacio() : ''}`;
  repartirFiguras();
  if (c.comun) activarSubida(c, null);
}

let ZIP_ASIG = null;
document.addEventListener('click', (e) => { if (e.target.closest('[data-zip-asig]') && ZIP_ASIG) ZIP_ASIG(); });
// ---------- Carpeta «Temas» ----------
// Está en todas las asignaturas, aunque no tenga nada. Es la carpeta (grupo) «Temas» de siempre; cada tema puede ir en
// una de dentro: «Temas › Tema 4». Desde el Mac vale igual con una carpeta llamada Temas dentro de la asignatura.
const TEMAS = 'Temas';
const enTemas = (m) => m.grupo === TEMAS || (m.grupo || '').startsWith(TEMAS + ' › ');
const carpetasDe = (c, a) => LISTA.filter((m) => m.carpeta && visible(m) && m.curso === c.slug && m.asig === a.slug);
const limpiaCarpeta = (n) => String(n || '').replace(/[›/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const entradaCarpeta = (cs, as, grupo) => ({ id: crypto.randomUUID().slice(0, 8), curso: cs, asig: as, grupo, titulo: grupo.slice(TEMAS.length + 3), carpeta: true, fecha: new Date().toISOString(), autor: yo().id, por: yo().nombre, ...(revisar() && !esJefe() ? { pendiente: true } : {}) });
function carpetaTemas(c, a, mats) {
  const temas = mats.filter(enTemas), dentro = new Map(carpetasDe(c, a).filter(enTemas).map((x) => [x.grupo.slice(TEMAS.length + 3), []]));
  for (const m of [...temas].sort((x, y) => ordenar(x.titulo, y.titulo))) { const g = m.grupo.slice(TEMAS.length + 3); if (!dentro.has(g)) dentro.set(g, []); dentro.get(g).push(m); }
  const nombres = [...dentro.keys()].sort((x, y) => (x !== '') - (y !== '') || ordenar(x, y));
  const puedo = Nube.isAdmin() && puedeEn(c.slug, a.slug);
  const caja = (g) => {
    const ms = dentro.get(g), grupo = `${TEMAS} › ${g}`;
    return `<div class="carpeta" data-carpeta="${esc(g ? grupo : TEMAS)}">${g ? `<h3 class="grupo">📂 ${esc(g)}${puedo ? `<span class="carpeta-ops"><button class="boton mini" type="button" data-carpeta-subir="${esc(g)}">📤 Subir aquí</button><button class="boton mini" type="button" data-carpeta-nombre="${esc(g)}" aria-label="Cambiar el nombre de ${esc(g)}">✏️ Nombre</button><button class="boton mini peligro" type="button" data-carpeta-quitar="${esc(g)}" aria-label="Quitar la carpeta ${esc(g)}">🗑️ Quitar</button></span>` : ''}</h3>` : ''}${ms.length ? `<ul class="materiales">${ms.map((m) => tarjeta(m)).join('')}</ul>` : '<p class="pista carpeta-vacia">Todavía está vacía.</p>'}</div>`;
  };
  return `<section class="temas" id="temas" data-carpeta="${TEMAS}" style="--c:${a.color}" aria-label="Temas de ${esc(a.carpeta)}">
    <h2><span aria-hidden="true">📚</span> Temas <small>${temas.length ? nMat(temas.length) : nombres.length ? '' : 'vacía'}</small></h2>
    ${nombres.map(caja).join('') || `<p class="pista">${puedo ? 'Reúne aquí los temas de la asignatura. La clase los verá en esta carpeta.' : 'Todavía no hay temas subidos.'}</p>`}
    ${puedo ? `<div class="temas-subir"><button class="boton principal" type="button" data-carpeta-nueva>📁 Nueva carpeta</button>
      <button class="boton" type="button" data-sube-tema="archivos">📤 Subir temas</button><button class="boton" type="button" data-sube-tema="enlace">🔗 Enlace</button>
      ${mats.length ? '<button class="boton" type="button" data-mover-varios>📂 Mover archivos</button>' : ''}
      <input type="file" id="tema-archivos" multiple hidden><p class="pista">También puedes arrastrar: un material de una carpeta a otra, o archivos del ordenador encima de la carpeta donde los quieras.</p>
      <div class="progreso" hidden><p class="progreso-texto"></p><div class="barra-p"><div></div></div></div></div>` : ''}</section>`;
}
const enCarpeta = (c, a, grupo) => (m) => m.curso === c.slug && (m.asig || '') === a.slug && (m.grupo === grupo || (m.grupo || '').startsWith(grupo + ' › '));
async function pedirCarpeta(c, a, titulo, valor = '') {
  const r = await dialogo({ title: titulo, ok: valor ? 'Guardar' : 'Crear', fields: [{ name: 'n', label: 'Nombre de la carpeta', value: valor, placeholder: 'Por ejemplo: Tema 5 - El sistema solar' }],
    validate: (v) => { const n = limpiaCarpeta(v.n); return !n ? 'Escribe un nombre.' : n !== valor && gruposDe(c, a).some((g) => norm(g) === norm(`${TEMAS} › ${n}`)) && norm(n) !== norm(valor) ? 'Ya hay una carpeta con ese nombre.' : ''; } });
  return r ? limpiaCarpeta(r.n) : '';
}
async function guardarCarpetas(mensaje, fn, aviso) { try { await guardarLista(mensaje, fn); toast(aviso); } catch (e) { toast(e.message, true); } }
async function nuevaCarpeta(c, a) {
  const n = await pedirCarpeta(c, a, '📁 Nueva carpeta de tema');
  if (n) await guardarCarpetas(`${a.carpeta} (${nombreCurso(c)}): carpeta «${n}»`, (l) => [...l, entradaCarpeta(c.slug, a.slug, `${TEMAS} › ${n}`)], `Carpeta «${n}» creada.`);
}
async function renombrarCarpeta(c, a, g) {
  const n = await pedirCarpeta(c, a, '✏️ Nombre de la carpeta', g), de1 = `${TEMAS} › ${g}`, a1 = `${TEMAS} › ${n}`;
  if (!n || n === g) return;
  const dentro = enCarpeta(c, a, de1);
  await guardarCarpetas(`Cambia la carpeta «${g}» por «${n}»`, (l) => l.map((m) => (dentro(m) && puedeMover(m) ? { ...m, grupo: (a1 + m.grupo.slice(de1.length)).slice(0, 80), ...(m.carpeta && m.grupo === de1 ? { titulo: n } : {}) } : m)), `Ahora se llama «${n}».`);
}
async function quitarCarpeta(c, a, g) {
  const grupo = `${TEMAS} › ${g}`, dentro = enCarpeta(c, a, grupo), n = MATS().filter(dentro).length;
  const r = await dialogo({ title: `🗑️ Quitar la carpeta «${g}»`, html: n ? `No se borra ningún archivo: ${n === 1 ? 'el que hay dentro se queda' : `los ${n} que hay dentro se quedan`} en «Temas».` : 'Está vacía.', ok: 'Quitar', danger: true });
  if (r) await guardarCarpetas(`Quita la carpeta «${g}»`, (l) => l.filter((m) => !(m.carpeta && dentro(m) && puedeMover(m))).map((m) => (dentro(m) && puedeMover(m) ? { ...m, grupo: TEMAS } : m)), 'Carpeta quitada.');
}
// Mover: solo cambia la carpeta que se ve; el archivo no se toca, así que los enlaces compartidos siguen valiendo
async function moverA(c, a, ids, grupo) {
  const mov = new Set(LISTA.filter((m) => ids.includes(m.id) && !m.carpeta && puedeMover(m) && (m.grupo || '') !== grupo).map((m) => m.id));
  if (!mov.size) { toast(LISTA.some((m) => ids.includes(m.id) && !puedeMover(m)) ? SIN_MATERIA : 'Ya está en esa carpeta.'); return; }
  const uno = mov.size === 1 && LISTA.find((m) => mov.has(m.id)), que = uno ? `«${uno.titulo}»` : `${mov.size} materiales`, donde = grupo ? `«${grupo}»` : 'fuera de las carpetas';
  await guardarCarpetas(`Mueve ${que} a ${donde}`, (l) => {
    const antes = new Set(l.filter((m) => mov.has(m.id) && (m.grupo || '').startsWith(TEMAS + ' › ')).map((m) => m.grupo));
    const r = l.map((m) => (mov.has(m.id) ? { ...m, grupo } : m));
    const mismo = (m, g) => m.curso === c.slug && m.asig === a.slug && m.grupo === g;
    for (const g of [...antes, grupo]) if (g.startsWith(TEMAS + ' › ') && !r.some((m) => mismo(m, g))) r.push(entradaCarpeta(c.slug, a.slug, g)); // una carpeta de tema no desaparece al vaciarla
    return r;
  }, `${uno ? que + ' está' : que + ' están'} en ${donde}.`.replace('en fuera', 'fuera'));
}
async function mover(c, a, m = null) {
  const mios = de(c.slug, a.slug).filter(puedeMover).sort((x, y) => ordenar(x.grupo || '', y.grupo || '') || ordenar(x.titulo, y.titulo));
  const otros = gruposDe(c, a).filter((g) => !m || g !== m.grupo);
  const r = await dialogo({ title: m ? `📂 Mover «${m.titulo}»` : '📂 Mover archivos', ok: 'Mover', ancho: !m,
    fields: [
      ...(m ? [] : [{ name: 'ids', label: '¿Cuáles?', type: 'checks', options: mios.map((x) => [x.id, `${x.titulo}${x.grupo ? ` (${x.grupo})` : ''}`]) }]),
      { name: 'a', label: '¿A qué carpeta?', type: 'select', options: [...otros.map((g) => [g, g === TEMAS ? 'Temas (sin carpeta de tema)' : g]), ['+', '➕ Una carpeta nueva de tema'], ...(m && !m.grupo ? [] : [['', 'Fuera de las carpetas']])] },
      { name: 'n', label: 'Nombre, si es nueva', optional: true, placeholder: 'Por ejemplo: Tema 5' },
    ],
    validate: (v) => (!m && !v.ids.length ? 'Marca al menos uno.' : v.a === '+' && !limpiaCarpeta(v.n) ? 'Escribe el nombre de la carpeta nueva.' : '') });
  if (r) await moverA(c, a, m ? [m.id] : r.ids, r.a === '+' ? `${TEMAS} › ${limpiaCarpeta(r.n)}` : r.a);
}
// Arrastrar un material, o archivos del ordenador, encima de una carpeta
const ES_MAT = 'text/x-material', llevaMat = (e) => [...(e.dataTransfer?.types || [])].includes(ES_MAT);
function activarCarpetas(root, c, a) {
  if (!Nube.isAdmin() || !puedeEn(c.slug, a.slug)) return;
  root.querySelectorAll('a.material').forEach((x) => x.addEventListener('dragstart', (e) => { const m = LISTA.find((y) => y.id === x.dataset.id); if (m && puedeMover(m)) e.dataTransfer.setData(ES_MAT, m.id); }));
  [...(root.matches('[data-carpeta]') ? [root] : []), ...root.querySelectorAll('[data-carpeta]')].forEach((z) => {
    z.addEventListener('dragover', (e) => { if (!llevaMat(e) && z === root) return; e.preventDefault(); e.stopPropagation(); document.querySelectorAll('[data-carpeta].encima').forEach((o) => o !== z && o.classList.remove('encima')); z.classList.add('encima'); });
    z.addEventListener('dragleave', (e) => { if (!z.contains(e.relatedTarget)) z.classList.remove('encima'); });
    z.addEventListener('drop', async (e) => {
      if (!llevaMat(e) && z === root) return; // archivos sueltos en la caja grande: lo hace soltarArchivos
      e.preventDefault(); e.stopPropagation(); z.classList.remove('encima');
      if (llevaMat(e)) return moverA(c, a, [e.dataTransfer.getData(ES_MAT)], z.dataset.carpeta);
      const items = await archivosSoltados(e);
      if (items.length) subir(c, a, items, document.getElementById('temas'), z.dataset.carpeta); else toast('No había archivos que subir.', true);
    });
  });
}
function activarTemas(c, a) {
  const $t = document.getElementById('temas'), $arch = document.getElementById('tema-archivos');
  if (!$arch) return;
  let grupo = TEMAS;
  const elegir = (g) => { grupo = g; $arch.click(); };
  $t.querySelector('[data-carpeta-nueva]').onclick = () => nuevaCarpeta(c, a);
  $t.querySelector('[data-sube-tema=archivos]').onclick = () => elegir(TEMAS);
  $t.querySelector('[data-sube-tema=enlace]').onclick = () => anadirEnlace(c, a, TEMAS);
  const $v = $t.querySelector('[data-mover-varios]'); if ($v) $v.onclick = () => mover(c, a);
  $t.querySelectorAll('[data-carpeta-subir]').forEach((b) => (b.onclick = () => elegir(`${TEMAS} › ${b.dataset.carpetaSubir}`)));
  $t.querySelectorAll('[data-carpeta-nombre]').forEach((b) => (b.onclick = () => renombrarCarpeta(c, a, b.dataset.carpetaNombre)));
  $t.querySelectorAll('[data-carpeta-quitar]').forEach((b) => (b.onclick = () => quitarCarpeta(c, a, b.dataset.carpetaQuitar)));
  $arch.onchange = () => { const items = [...$arch.files].map((f) => ({ file: f, path: f.name })); $arch.value = ''; if (items.length) subir(c, a, items, $t, grupo); };
  activarCarpetas($t, c, a);
  soltarArchivos($t, (items) => subir(c, a, items, $t, TEMAS));
}
function paginaAsignatura(c, a) {
  recordarCurso(c);
  marco({ titulo: `${a.carpeta} · ${nombreCurso(c)}`, color: a.color });
  migas([[nombreCurso(c), `#/${c.slug}`], [a.carpeta]]);
  const mats = de(c.slug, a.slug);
  const tipos = [...new Set(mats.map((m) => tipoDe(m).tipo))].sort(ordenar);
  const orden = pref.get('orden', 'carpetas');
  $app.innerHTML = `<header class="cabecera asig" style="--c:${a.color}"><span class="emoji grande">${esc(a.icono)}</span>
      <div class="cab-texto"><p class="antetitulo">${esc(nombreCurso(c))}</p><h1>${esc(a.carpeta)}</h1><p class="cuenta">${nMat(mats.length)}</p></div>
      ${botonCompartir()}</header>
    ${tablonExamenes(c.slug, a.slug)}
    ${enlacesRepaso(c.slug, a.slug)}
    ${carpetaTemas(c, a, mats)}
    ${subida(c, a)}
    ${mats.length > 3 ? `<div class="herramientas">
      <div class="buscador mini"><span aria-hidden="true">🔎</span><input id="filtrar" type="search" placeholder="Buscar en ${esc(a.carpeta)}…" aria-label="Buscar en esta asignatura" autocomplete="off"></div>
      ${tipos.length > 1 ? `<div class="chips" role="group" aria-label="Tipo"><button type="button" class="chip on" data-tipo="">Todo</button>${tipos.map((t) => `<button type="button" class="chip" data-tipo="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      <label class="orden">Ordenar <select id="orden"><option value="carpetas"${orden === 'carpetas' ? ' selected' : ''}>Por carpetas</option><option value="recientes"${orden === 'recientes' ? ' selected' : ''}>Lo más nuevo</option><option value="az"${orden === 'az' ? ' selected' : ''}>De la A a la Z</option></select></label>
    </div>` : ''}
    <div id="lista-asig"></div>`;
  let tipo = '', ultimos = mats;
  ZIP_ASIG = () => descargarZip(`${a.carpeta} - ${nombreCurso(c)}`, ultimos.filter(esArchivo).map(archivoZip));
  const pintar = () => {
    const t = norm(document.getElementById('filtrar')?.value.trim() || '');
    const ord = document.getElementById('orden')?.value || 'carpetas';
    const r = mats.filter((m) => (!tipo || tipoDe(m).tipo === tipo) && (!t || t.split(/\s+/).every((p) => norm(`${m.titulo} ${m.frase || ''} ${m.grupo || ''}`).includes(p))));
    const $l = document.getElementById('lista-asig');
    ultimos = r;
    const entero = !tipo && !t, resto = entero ? r.filter((m) => !enTemas(m)) : r; // al buscar o filtrar se mira en todo
    document.getElementById('temas').hidden = !entero;
    const nZip = r.filter(esArchivo).length;
    const zip = Nube.isAdmin() && nZip > 1 ? `<p class="acciones izq zip-linea"><button class="boton peque" type="button" data-zip-asig>⬇️ Descargar ${nZip === mats.filter(esArchivo).length ? 'todo' : `estos ${nZip}`} en un .zip</button></p>` : '';
    if (!mats.length) $l.innerHTML = Nube.isAdmin() ? vacio() : '';
    else if (!r.length) $l.innerHTML = '<div class="vacio"><span>🤷</span><p>No hay nada que coincida.</p></div>';
    else if (!resto.length) $l.innerHTML = zip;
    else if (ord === 'carpetas') $l.innerHTML = zip + listaAgrupada(resto, t ? t.split(/\s+/) : []);
    else $l.innerHTML = `${zip}<ul class="materiales">${[...resto].sort(ord === 'az' ? (x, y) => ordenar(x.titulo, y.titulo) : (x, y) => (y.fecha || '').localeCompare(x.fecha || '')).map((m) => tarjeta(m, { marcar: t ? t.split(/\s+/) : [] })).join('')}</ul>`;
    activarCarpetas($l, c, a);
    animarEntrada($l);
  };
  document.getElementById('filtrar')?.addEventListener('input', pintar);
  document.getElementById('orden')?.addEventListener('change', (e) => { pref.set('orden', e.target.value); pintar(); });
  $app.querySelectorAll('[data-tipo]').forEach((b) => (b.onclick = () => { tipo = b.dataset.tipo; $app.querySelectorAll('[data-tipo]').forEach((x) => x.classList.toggle('on', x === b)); pintar(); }));
  pintar();
  activarTemas(c, a);
  activarSubida(c, a);
}

// ---------- Para repasar el examen ----------
// Los temas están en cole.json → repasos: [{ id, curso, asig, titulo, pasos: [{ titulo, ids: [id de cada material] }] }]
// Lo que cada niño marca como hecho solo se guarda en su dispositivo.
const repasos = () => (Array.isArray(COLE.repasos) ? COLE.repasos : []);
const pasosRepaso = (r) => r.pasos.map((p) => ({ titulo: p.titulo, mats: porIds(p.ids) })).filter((p) => p.mats.length);
const hechosRepaso = (r) => { const h = pref.get('repaso-' + r.id, []), todos = pasosRepaso(r).flatMap((p) => p.mats.map((m) => m.id)); return { h: h.filter((x) => todos.includes(x)), n: todos.length }; };
const enlacesRepaso = (cs, as) => repasos().filter((r) => r.curso === cs && (!as || r.asig === as) && pasosRepaso(r).length).map((r) => {
  const a = asignatura(r.asig), { h, n } = hechosRepaso(r);
  return `<a class="repaso-enlace" href="#/repaso/${esc(r.id)}" style="--c:${a?.color || '#3b8fe6'}"><span class="emoji" aria-hidden="true">🎯</span><span><strong>Para repasar el examen</strong><small>${esc(as ? r.titulo : `${a?.carpeta || ''} · ${r.titulo}`)}</small></span><b>${h.length} de ${n}</b></a>`;
}).join('');
function paginaRepaso(r) {
  const c = curso(r.curso), a = asignatura(r.asig), pasos = pasosRepaso(r);
  marco({ titulo: `Repaso · ${r.titulo}`, color: a.color });
  migas([[nombreCurso(c), `#/${c.slug}`], [a.carpeta, `#/${c.slug}/${a.slug}`], ['Repaso']]);
  const item = (m) => { const si = hechosRepaso(r).h.includes(m.id); return tarjeta(m).replace(/<\/li>$/, `<button class="boton mini hecho${si ? ' on' : ''}" type="button" data-hecho="${esc(m.id)}" aria-pressed="${si}" aria-label="Hecho: ${esc(m.titulo)}">${si ? '✅ Hecho' : '⬜ Marcar como hecho'}</button></li>`); };
  $app.innerHTML = `<header class="cabecera asig" style="--c:${a.color}"><span class="emoji grande">🎯</span>
      <div class="cab-texto"><p class="antetitulo">Para repasar el examen · ${esc(a.carpeta)}</p><h1>${esc(r.titulo)}</h1><p class="cuenta" id="repaso-cuenta"></p></div>${botonCompartir()}</header>
    <div class="repaso-barra" aria-hidden="true"><i id="repaso-barra"></i></div>
    ${pasos.map((p, i) => `<h2 class="seccion"><span class="paso-n">${i + 1}</span> ${esc(p.titulo)}</h2><ul class="materiales">${p.mats.map(item).join('')}</ul>`).join('')}`;
  const contar = () => { const { h, n } = hechosRepaso(r); document.getElementById('repaso-cuenta').textContent = `${h.length} de ${n} hechos`; document.getElementById('repaso-barra').style.width = `${(100 * h.length) / n}%`; return h.length === n; };
  contar();
  $app.querySelectorAll('[data-hecho]').forEach((b) => (b.onclick = () => {
    const l = hechosRepaso(r).h, si = !l.includes(b.dataset.hecho);
    pref.set('repaso-' + r.id, si ? [...l, b.dataset.hecho] : l.filter((x) => x !== b.dataset.hecho));
    b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); b.textContent = si ? '✅ Hecho' : '⬜ Marcar como hecho';
    if (contar() && si) { confeti(); toast('🎉 ¡Repaso terminado!'); mirarLogros(2500); }
  }));
}

function noEncontrado() {
  marco({ titulo: 'No encontrado' });
  migas([['No encontrado']]);
  $app.innerHTML = '<div class="vacio grande"><span>🧭</span><p>Esta página no existe (o el material se ha quitado).</p><p><a class="boton principal" href="#/">🏠 Volver a la portada</a></p></div>';
}

// ---------- Guardado de los juegos ----------
// Los juegos se abren aislados y no pueden usar localStorage. almacen.js les da uno propio: recibe lo guardado en el
// nombre del marco y avisa aquí de los cambios. Cada juego solo ve lo suyo, y solo se guarda en este dispositivo.
const MARCA_JUEGO = 'mi-cole-juego:', MAX_JUEGO = 300000;
// Partes de un juego que el profe publica cuando quiere: cole.json → partes: [{ id, material, titulo, abierta }]
const partesDe = (m) => (Array.isArray(COLE.partes) ? COLE.partes : []).filter((p) => p.material === m.id);
const parteAbierta = (id) => (COLE.partes || []).some((p) => p.id === id && p.abierta);
const nombreMarco = (m) => MARCA_JUEGO + JSON.stringify({ ...pref.get('juego-' + m.id, {}), ...(partesDe(m).length ? { 'mi-cole-abiertas': partesDe(m).filter((p) => p.abierta).map((p) => p.id).join(','), 'mi-cole-profe': Nube.isAdmin() ? '1' : '' } : {}) });
window.addEventListener('message', (e) => {
  const marco = document.querySelector('#visor-cuerpo iframe[data-juego]');
  if (!marco || e.source !== marco.contentWindow || e.data?.miColeJuego !== 1) return;
  const datos = e.data.datos;
  if (!datos || typeof datos !== 'object' || !Object.values(datos).every((v) => typeof v === 'string') || JSON.stringify(datos).length > MAX_JUEGO) return;
  pref.set('juego-' + marco.dataset.juego, datos);
});

// Permiso de Cesium: el mapa de Asturias va aislado y Cesium solo acepta su token si viene de esta web.
// La web hace por él esa única consulta (siempre a api.cesium.com y sin datos de la sesión) y le pasa la respuesta.
window.addEventListener('message', async (e) => {
  const marco = document.querySelector('#visor-cuerpo iframe[data-juego]');
  const { miColeCesium: n, id, token } = e.data || {};
  if (!marco || e.source !== marco.contentWindow || typeof n !== 'string' || !Number.isInteger(id) || typeof token !== 'string') return;
  let datos = null;
  try {
    const r = await fetch(`https://api.cesium.com/v1/assets/${id}/endpoint?access_token=${encodeURIComponent(token)}`, { credentials: 'omit' });
    if (r.ok) datos = await r.json();
  } catch { /* sin conexión */ }
  e.source.postMessage({ miColeCesium: n, datos }, '*');
});

// ---------- Visor: abrir materiales sin salir de la web ----------
const $visor = document.getElementById('visor');
let visorDesde = null;   // página desde la que se abrió (para volver con «atrás»)
let visorActual = null;
const OFFICE = ['pptx', 'ppt', 'docx', 'doc', 'xlsx', 'xls'];
const TEXTO = ['txt', 'md', 'csv'];
const tactil = () => matchMedia('(pointer: coarse)').matches;
function abrirVisor(m) {
  visorActual = m;
  anotarVisto(m.id);
  const { tipo, icono } = tipoDe(m), url = urlDe(m), ext = extDe(m);
  document.getElementById('visor-ico').textContent = icono;
  document.getElementById('visor-titulo').textContent = m.titulo;
  document.getElementById('visor-sub').textContent = `${tipo} · ${dondeDe(m)}${m.grupo ? ` · ${m.grupo}` : ''}`;
  $visor.style.setProperty('--m', colorDe(m));
  const $desc = document.getElementById('visor-descargar'), $abrir = document.getElementById('visor-abrir');
  $abrir.href = url; $abrir.hidden = esActivo(m); // las webs y juegos subidos solo se abren aislados en el visor
  $desc.hidden = !m.ruta || m.ruta.endsWith('/');
  if (m.ruta) $desc.href = url, $desc.setAttribute('download', m.ruta.split('/').pop());
  const fav = document.getElementById('visor-fav');
  fav.classList.toggle('on', esFav(m.id)); fav.setAttribute('aria-pressed', esFav(m.id)); fav.dataset.fav = m.id;
  // Anterior / siguiente dentro de la misma asignatura
  const hermanos = enOrden(de(m.curso, m.asig || ''));
  const i = hermanos.findIndex((x) => x.id === m.id);
  const ant = hermanos[i - 1], sig = hermanos[i + 1];
  document.getElementById('visor-ant').disabled = !ant;
  document.getElementById('visor-sig').disabled = !sig;
  document.getElementById('visor-ant').onclick = () => ant && location.replace('#/ver/' + ant.id);
  document.getElementById('visor-sig').onclick = () => sig && location.replace('#/ver/' + sig.id);
  document.getElementById('visor-pos').textContent = hermanos.length > 1 ? `${i + 1} de ${hermanos.length}` : '';
  document.getElementById('visor-pantalla').hidden = !document.fullscreenEnabled;
  // Contenido
  const $c = document.getElementById('visor-cuerpo');
  const tarjetaAbrir = (texto, extra = '') => `<div class="visor-aviso"><span class="visor-grande">${icono}</span><p><b>${esc(m.titulo)}</b></p><p class="pista">${texto}</p>
    <p class="acciones">${esActivo(m) ? '' : `<a class="boton principal" href="${esc(url)}" target="_blank" rel="noopener">↗ Abrir</a>`}${m.ruta && !m.ruta.endsWith('/') ? `<a class="boton" href="${esc(url)}" download>⬇️ Descargar</a>` : ''}</p>${extra}</div>`;
  const yt = m.url && youtube(m.url);
  if (yt) $c.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" title="${esc(m.titulo)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  else if (m.url) $c.innerHTML = tarjetaAbrir(`Es un enlace a otra web: <span class="enlace-url">${esc(m.url)}</span>`);
  else if (tipo === 'PDF') $c.innerHTML = tactil() ? tarjetaAbrir('En tablets y móviles los PDF se ven mejor en su propia ventana.') : '<div class="visor-texto"><p class="pista">Cargando…</p></div>';
  else if (tipo === 'Imagen' && ext !== 'heic') $c.innerHTML = `<div class="visor-img"><img src="${esc(url)}" alt="${esc(m.titulo)}"></div>`;
  else if (tipo === 'Vídeo') $c.innerHTML = `<video src="${esc(url)}" controls playsinline preload="metadata"></video>`;
  else if (tipo === 'Audio') $c.innerHTML = `<div class="visor-aviso"><span class="visor-grande bailar">🎵</span><p><b>${esc(m.titulo)}</b></p><audio src="${esc(url)}" controls preload="metadata"></audio></div>`;
  else if (tipo === 'Juego') $c.innerHTML = `<iframe src="${esc(url)}" name="${esc(nombreMarco(m))}" data-juego="${esc(m.id)}" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-pointer-lock allow-downloads" title="${esc(m.titulo)}" allow="fullscreen; autoplay"></iframe>`; // aislado: sin acceso a la sesión
  else if (OFFICE.includes(ext) && !/^(localhost|127\.)/.test(location.hostname)) $c.innerHTML = `<iframe src="https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}" title="${esc(m.titulo)}"></iframe>`;
  else if (TEXTO.includes(ext)) {
    $c.innerHTML = '<div class="visor-texto"><p class="pista">Cargando…</p></div>';
    fetch(url).then((r) => r.text()).then((t) => { if (visorActual === m) $c.firstElementChild.innerHTML = `<pre>${esc(t.slice(0, 200000))}</pre>`; }).catch(() => {});
  } else $c.innerHTML = tarjetaAbrir(tipo === 'Comprimido' ? 'Es un archivo comprimido: descárgalo y ábrelo en el ordenador.' : 'Este tipo de archivo no se puede ver aquí. Descárgalo para abrirlo.');
  // Un PDF se enseña solo si de verdad lo es: una página web disfrazada de PDF podría leer la sesión del profe
  if (tipo === 'PDF' && !tactil()) verPdf(url).then((u) => {
    if (visorActual !== m) return URL.revokeObjectURL(u);
    if (visorPdf) URL.revokeObjectURL(visorPdf);
    visorPdf = u; $c.innerHTML = `<iframe src="${u}#view=FitH" title="${esc(m.titulo)}"></iframe>`;
  }).catch(() => { if (visorActual === m) $c.innerHTML = '<div class="visor-aviso"><span class="visor-grande">📄</span><p class="pista">No se ha podido abrir este PDF. Revisa la conexión y vuelve a intentarlo.</p></div>'; });
  const img = $c.querySelector('.visor-img');
  if (img) img.onclick = () => img.classList.toggle('zoom');
  if (!$visor.open) $visor.showModal();
  document.body.classList.add('con-visor');
  document.getElementById('visor-cerrar').focus();
}
let visorPdf = '';
async function verPdf(url) {
  const r = await fetch(url);
  const b = r.ok && !r.redirected ? new Uint8Array(await r.arrayBuffer()) : [];
  if (!new TextDecoder('latin1').decode(b.slice(0, 1024)).includes('%PDF-')) throw new Error('No es un PDF');
  return URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
}
function cerrarVisorSolo() {
  if (visorPdf) { URL.revokeObjectURL(visorPdf); visorPdf = ''; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if ($visor.open) $visor.close();
  document.getElementById('visor-cuerpo').innerHTML = '';
  document.body.classList.remove('con-visor');
  visorActual = null;
}
function cerrarVisor() {
  const m = visorActual;
  if (visorDesde !== null) history.back();
  else location.replace(m ? paginaDe(m) : '#/');
}
$visor.addEventListener('cancel', (e) => { e.preventDefault(); cerrarVisor(); });
document.getElementById('visor-cerrar').onclick = cerrarVisor;
document.getElementById('visor-compartir').onclick = () => visorActual && compartir(`${Nube.config.base}#/ver/${visorActual.id}`, visorActual.titulo);
document.getElementById('visor-pantalla').onclick = () => document.getElementById('visor-cuerpo').requestFullscreen?.().catch(() => {});
$visor.addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea,select')) return;
  if (e.key === 'ArrowLeft') document.getElementById('visor-ant').click();
  if (e.key === 'ArrowRight') document.getElementById('visor-sig').click();
});

// ---------- Compartir (enlace + QR para proyectar en clase) ----------
async function compartir(url, titulo) {
  let qr = '';
  try { qr = QR.svg(url); } catch { /* enlace demasiado largo */ }
  const p = dialogo({
    title: '🔗 Compartir',
    html: `<span class="compartir-titulo">${esc(titulo)}</span>
      ${qr ? `<span class="qr">${qr}</span><span class="pista">Proyecta este código en clase: se abre con la cámara de una tablet o un móvil.</span>` : ''}
      <span class="enlace-copiar"><input id="enlace" readonly value="${esc(url)}" aria-label="Enlace"><button class="boton" type="button" id="copiar">📋 Copiar</button></span>
      ${navigator.share ? '<button class="boton" type="button" id="compartir-nativo">📤 Enviar por WhatsApp, correo…</button>' : ''}`,
    ok: 'Cerrar', sinCancelar: true,
  });
  document.getElementById('copiar').onclick = async () => {
    try { await navigator.clipboard.writeText(url); } catch { const i = document.getElementById('enlace'); i.select(); document.execCommand('copy'); }
    toast('📋 Enlace copiado. Ya puedes pegarlo donde quieras.');
  };
  const n = document.getElementById('compartir-nativo');
  if (n) n.onclick = () => navigator.share({ title: titulo, url }).catch(() => {});
  await p;
}

// ---------- Subir (solo profe) ----------
const gruposDe = (c, a) => [...new Set([...(a ? [TEMAS, ...carpetasDe(c, a).map((m) => m.grupo)] : []), ...de(c.slug, a ? a.slug : '').map((m) => m.grupo)].filter(Boolean))].sort(ordenar);
function subida(c, a) {
  if (!Nube.isAdmin()) return '';
  if (!puedeEn(c.slug, a?.slug)) return `<p class="sin-permiso">🔒 ${a ? `<b>${esc(a.carpeta)}</b> de ${esc(nombreCurso(c))}` : 'Esta sección'} no es una de tus materias, así que aquí no puedes subir ni cambiar nada. Si la necesitas, pídesela al profe principal.</p>`;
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
        <button class="boton" type="button" data-abrir="enlace">🔗 Añadir enlace o vídeo de YouTube</button>
      </div>
      ${cajaClaude(c, a)}
      <input type="file" data-elegir="archivos" multiple hidden>
      <input type="file" data-elegir="carpeta" webkitdirectory hidden>
      <div class="progreso" hidden><p class="progreso-texto"></p><div class="barra-p"><div></div></div></div>
    </div>
  </section>`;
}
// ---------- Claude: enlace directo para crear materiales y subirlos aquí (con los permisos de cada profe) ----------
// Claude no escribe en la web: lo que crea se sube desde aquí, con la firma del profe y solo en sus materias.
const cajaClaude = (c, a) => `<div class="claude-caja">
    <p class="claude-tit"><span class="claude-logo" aria-hidden="true">✳️</span> <b>Crear con Claude</b> y subirlo aquí</p>
    <div class="claude-fila"><input id="claude-pide" placeholder="¿Qué quieres crear? Ej.: ficha de fracciones con 10 ejercicios" autocomplete="off" aria-label="Qué quieres crear con Claude">
      <button class="boton principal" type="button" data-claude-abrir>✳️ Abrir Claude</button></div>
    <p class="pista">Se abre Claude con el curso y ${a ? 'el área' : 'la sección'} ya puestos. Cuando te lo dé, <b>descárgalo y arrástralo aquí</b>, o <button class="boton mini" type="button" data-claude-pegar>📋 pega su texto</button>. Se sube a ${a ? `<b>${esc(a.carpeta)}</b> de ${esc(nombreCurso(c))}` : `<b>${esc(nombreCurso(c))}</b>`}, con tu nombre.</p></div>`;
function abrirClaude(c, a, pide) {
  const area = a ? a.carpeta : 'varias áreas';
  const q = [`Soy maestro/a de Educación Primaria en un colegio de Asturias (España, LOMLOE). Curso: ${nombreCurso(c)}. Área: ${area}.`,
    pide ? `Quiero que me prepares: ${pide}.` : 'Quiero que me ayudes a preparar un material para clase.',
    'Hazlo en español de España, adaptado a la edad, con instrucciones claras y listo para imprimir o usar en clase (si tiene respuestas, ponlas al final en un apartado para el profe).',
    'Dámelo como documento descargable (por ejemplo, un artefacto en Word, PDF o una página HTML si es un juego o actividad interactiva).',
    'No incluyas datos personales de alumnos.'].join('\n\n');
  const w = window.open(`https://claude.ai/new?q=${encodeURIComponent(q)}`, '_blank', 'noopener');
  if (!w) toast('El navegador ha bloqueado la ventana. Permite las ventanas emergentes de esta web.', true);
}
async function pegarDeClaude(c, a, root) {
  const v = await dialogo({ title: '📋 Pegar lo que te ha dado Claude', ancho: true,
    html: `<p class="pista">En Claude, pulsa «Copiar» en su respuesta y pégala aquí. Se convierte en un documento listo para ver e imprimir y se sube a ${esc(a ? `${a.carpeta} de ${nombreCurso(c)}` : nombreCurso(c))}.</p>`,
    fields: [{ name: 'titulo', label: 'Título del material', value: '', placeholder: 'Ficha de fracciones' }, { name: 'texto', label: 'Texto de Claude', type: 'textarea', value: '' }],
    ok: '📤 Subir', validate: (x) => (!x.texto.trim() ? 'Pega el texto de Claude.' : '') });
  if (!v) return;
  const titulo = (v.titulo || v.texto.match(/^#{1,3}\s+(.+)$/m)?.[1] || 'Material de Claude').replace(/[*_`#]/g, '').trim().slice(0, 80);
  const cuerpo = typeof iaHtml === 'function' ? iaHtml(v.texto) : `<p>${esc(v.texto).replace(/\n/g, '<br>')}</p>`;
  const html = docCompleto(titulo, `${cabDoc(esc([nombreCurso(c), a?.carpeta].filter(Boolean).join(' · ')))}${/^\s*#/.test(v.texto) ? '' : `<h1>${esc(titulo)}</h1>`}${cuerpo}`, { css: 'table{width:100%}' });
  const nombre = `${titulo.replace(/[\\/:*?"<>|]/g, '-')}.html`;
  await subir(c, a, [{ file: new File([html], nombre, { type: 'text/html' }), path: nombre }], root);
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
async function archivosSoltados(e) {
  const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), sueltos = [...e.dataTransfer.files];
  if (!entries.length) return sueltos.map((f) => ({ file: f, path: f.name }));
  const items = [];
  for (const en of entries) items.push(...await leerEntrada(en, ''));
  return items;
}
function soltarArchivos($drop, alSoltar) {
  $drop.addEventListener('dragover', (e) => { if (llevaMat(e)) return; e.preventDefault(); $drop.classList.add('encima'); });
  $drop.addEventListener('dragleave', (e) => { if (!$drop.contains(e.relatedTarget)) $drop.classList.remove('encima'); });
  $drop.addEventListener('drop', async (e) => {
    if (llevaMat(e)) return;
    e.preventDefault();
    $drop.classList.remove('encima');
    const items = await archivosSoltados(e);
    if (items.length) alSoltar(items); else toast('No había archivos que subir.', true);
  });
}
function activarSubida(c, a) {
  const root = $app.querySelector('.subir');
  if (!root) return;
  const $drop = root.querySelector('.drop');
  const $arch = root.querySelector('[data-elegir=archivos]'), $carp = root.querySelector('[data-elegir=carpeta]');
  root.querySelector('[data-abrir=archivos]').onclick = () => $arch.click();
  root.querySelector('[data-abrir=carpeta]').onclick = () => $carp.click();
  root.querySelector('[data-abrir=enlace]').onclick = () => anadirEnlace(c, a, root.querySelector('#grupo').value.trim());
  root.querySelector('[data-claude-abrir]').onclick = () => abrirClaude(c, a, root.querySelector('#claude-pide').value.trim());
  root.querySelector('#claude-pide').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); abrirClaude(c, a, e.target.value.trim()); } };
  root.querySelector('[data-claude-pegar]').onclick = () => pegarDeClaude(c, a, root);
  const elegir = (input) => input.addEventListener('change', () => {
    const items = [...input.files].map((f) => ({ file: f, path: f.webkitRelativePath || f.name }));
    input.value = '';
    if (items.length) subir(c, a, items, root);
  });
  elegir($arch); elegir($carp);
  soltarArchivos($drop, (items) => subir(c, a, items, root));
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
const esOculto = (path) => path.split('/').some((s) => s.startsWith('.') || s.startsWith('_'));
async function subir(c, a, items, root, grupo = root.querySelector('#grupo').value.trim()) {
  const ocultos = items.filter((i) => esOculto(i.path));
  items = items.filter((i) => !ocultos.includes(i));
  if (!items.length) { toast('Esos archivos empiezan por «_» o «.», así que no se publican (son borradores o soluciones).', true); return; }
  const mats = agrupar(items);
  const conAutor = { autor: yo().id, por: yo().nombre, ...(revisar() && !esJefe() ? { pendiente: true } : {}) };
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
      const ajeno = LISTA.find((x) => x.ruta === ruta && !puede(x));
      if (ajeno) throw new Error(`Ya hay un material de otro profe en ese sitio con el mismo nombre («${ajeno.titulo}»). Cambia el nombre del archivo o súbelo a otra carpeta.`);
      nuevos.push({ curso: c.slug, asig: a ? a.slug : '', grupo: g, titulo: m.titulo, ruta, fecha: ahora, tam: leidos.reduce((n, f) => n + f.bytes.length, 0), ...conAutor });
    }
    const quitar = nuevos.filter((n) => n.ruta.endsWith('/')).map((n) => n.ruta); // al reemplazar un juego, fuera lo viejo
    const lista = await run(() => Nube.commit({
      files, remove: quitar,
      message: `${a ? a.carpeta : 'Para todos'} (${nombreCurso(c)}): ${nuevos.length === 1 ? `sube «${nuevos[0].titulo}»` : `sube ${nuevos.length} materiales`}`,
      onProgress: (n, t) => { $t.textContent = `Subiendo ${n} de ${t}…`; $bar.style.width = `${Math.round((n / t) * 100)}%`; },
      listaFn: (l) => {
        for (const n of nuevos) {
          const i = l.findIndex((m) => m.ruta === n.ruta);
          if (i >= 0) l[i] = { ...l[i], fecha: n.fecha, tam: n.tam, ...(n.pendiente ? { pendiente: true } : {}) };
          else l.push({ id: crypto.randomUUID().slice(0, 8), ...n });
        }
        return l;
      },
    }));
    LISTA = lista;
    toast(`¡Subido! ${nuevos.length === 1 ? `«${nuevos[0].titulo}»` : `${nuevos.length} materiales`}${ocultos.length ? ` (${ocultos.length} con «_» no se han subido)` : ''}.${conAutor.pendiente ? ' Lo verán todos cuando lo apruebe el profe principal.' : ''}`);
    confeti();
    vigilarPublicacion();
    ruta();
  } catch (e) {
    toast(e.message, true);
    root.querySelectorAll('button').forEach((b) => (b.disabled = false));
    $p.hidden = true;
  }
}
async function anadirEnlace(c, a, grupo) {
  const r = await dialogo({
    title: '🔗 Añadir enlace',
    html: 'Un vídeo de YouTube (se verá dentro de la web), una web educativa, un documento de Google Drive…',
    fields: [
      { name: 'url', label: 'Dirección (enlace)', type: 'url', placeholder: 'https://…' },
      { name: 'titulo', label: 'Nombre que se ve', placeholder: 'Por ejemplo: Canción de las tablas' },
      { name: 'grupo', label: 'Carpeta', value: grupo, optional: true, list: gruposDe(c, a) },
    ],
    ok: 'Añadir',
    validate: (v) => (!/^https?:\/\/[^\s]+\.[^\s]+/.test(v.url) ? 'Pega una dirección que empiece por https://' : !v.titulo ? 'Ponle un nombre.' : ''),
  });
  if (!r) return;
  try {
    LISTA = await run(() => Nube.commit({
      message: `${a ? a.carpeta : 'Para todos'} (${nombreCurso(c)}): añade el enlace «${r.titulo}»`,
      listaFn: (l) => [...l, { id: crypto.randomUUID().slice(0, 8), curso: c.slug, asig: a ? a.slug : '', grupo: r.grupo.slice(0, 80), titulo: r.titulo.slice(0, 120), url: r.url, fecha: new Date().toISOString(), autor: yo().id, por: yo().nombre, ...(revisar() && !esJefe() ? { pendiente: true } : {}) }],
    }));
    toast(`¡Añadido! «${r.titulo}»${revisar() && !esJefe() ? '. Lo verán todos cuando lo apruebe el profe principal.' : ''}`);
    confeti();
    vigilarPublicacion();
    ruta();
  } catch (e) { toast(e.message, true); }
}

// ---------- Cambiar, destacar, nueva versión y borrar (solo profe) ----------
async function guardarLista(message, listaFn, extra = {}) {
  LISTA = await run(() => Nube.commit({ message, listaFn, ...extra }));
  vigilarPublicacion();
  ruta();
}
async function editar(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !puede(m)) return;
  const c = curso(m.curso);
  const opciones = (c.comun ? [['', 'Para todos los cursos']] : [...asignaturasDe(c).map((a) => [a.slug, a.carpeta]), ['', 'Otros materiales del curso']]).filter(([s]) => puedeEn(c.slug, s));
  const r = await dialogo({
    title: 'Cambiar material',
    fields: [
      { name: 'titulo', label: 'Nombre que se ve', value: m.titulo },
      { name: 'frase', label: 'Frase corta (de qué va)', value: m.frase || '', optional: true },
      { name: 'grupo', label: 'Carpeta', value: m.grupo || '', optional: true, list: gruposDe(c, m.asig && asignatura(m.asig)) },
      { name: 'asig', label: c.comun ? 'Sección' : 'Asignatura', type: 'select', value: m.asig || '', options: opciones },
      ...(m.url ? [{ name: 'url', label: 'Dirección (enlace)', type: 'url', value: m.url }] : []),
    ],
    ok: 'Guardar', validate: (v) => (!v.titulo ? 'El nombre no puede quedar vacío.' : m.url && !/^https?:\/\//.test(v.url) ? 'El enlace tiene que empezar por https://' : ''),
  });
  if (!r) return;
  try {
    const nuevaUrl = m.url && r.url !== m.url && revisar() && !esJefe();
    await guardarLista(`Cambia «${m.titulo}»`, (l) => l.map((x) => (x.id === id ? { ...x, titulo: r.titulo.slice(0, 120), frase: r.frase.slice(0, 100) || undefined, grupo: r.grupo.slice(0, 80), asig: r.asig, ...(m.url ? { url: r.url } : {}), ...(nuevaUrl ? { pendiente: true } : {}) } : x)));
    toast('Cambiado.');
  } catch (e) { toast(e.message, true); }
}
async function destacar(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !esJefe()) return;
  try {
    await guardarLista(`${m.destacado ? 'Deja de destacar' : 'Destaca'} «${m.titulo}»`, (l) => l.map((x) => (x.id === id ? { ...x, destacado: !m.destacado || undefined } : x)));
    toast(m.destacado ? 'Ya no está destacado.' : '📌 Destacado: sale el primero en su asignatura.');
  } catch (e) { toast(e.message, true); }
}
function nuevaVersion(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !m.ruta || !puede(m)) return;
  const app = m.ruta.endsWith('/');
  const input = document.createElement('input');
  input.type = 'file';
  if (app) input.webkitdirectory = true;
  input.onchange = async () => {
    let items = [...input.files].map((f) => ({ file: f, path: f.webkitRelativePath || f.name })).filter((i) => !esOculto(i.path));
    if (!items.length) return;
    try {
      let files, remove, ruta = m.ruta;
      if (app) {
        const raiz = items[0].path.split('/')[0];
        if (!items.some((i) => i.path === `${raiz}/index.html`)) { toast('Esa carpeta no tiene index.html.', true); return; }
        const leidos = await Nube.read(items.map((i) => ({ file: i.file, path: i.path.slice(raiz.length + 1) })));
        files = leidos.map((f) => ({ path: m.ruta + f.path, bytes: f.bytes }));
        remove = [m.ruta];
      } else {
        const [f] = await Nube.read([{ file: items[0].file, path: items[0].file.name }]);
        ruta = m.ruta.replace(/[^/]+$/, f.path);
        files = [{ path: ruta, bytes: f.bytes }];
        remove = ruta === m.ruta ? [] : [m.ruta];
      }
      toast('Subiendo la nueva versión…');
      await guardarLista(`Nueva versión de «${m.titulo}»`, (l) => l.map((x) => (x.id === id ? { ...x, ruta, fecha: new Date().toISOString(), tam: files.reduce((n, f) => n + f.bytes.length, 0), ...(revisar() && !esJefe() ? { pendiente: true } : {}) } : x)), { files, remove });
      toast('🔄 Nueva versión subida.');
    } catch (e) { toast(e.message, true); }
  };
  input.click();
}
async function borrar(id, rechazo = false) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !puede(m)) return;
  const r = await dialogo(rechazo
    ? { title: '¿Rechazar este material?', html: `<b>${esc(m.titulo)}</b>${m.por ? `, de ${esc(m.por)},` : ''} se borrará y no se publicará.`, ok: 'Rechazar', danger: true }
    : { title: '¿Borrar este material?', html: `Se quitará <b>${esc(m.titulo)}</b> de la web. Justo después podrás pulsar <b>Deshacer</b> si te equivocas.`, ok: 'Borrar', danger: true });
  if (!r) return;
  try {
    const guardado = m.ruta ? await Nube.entradas(m.ruta) : [];
    await guardarLista(`${rechazo ? 'Rechaza' : 'Borra'} «${m.titulo}»`, (l) => l.filter((x) => x.id !== id), { remove: m.ruta ? [m.ruta] : [] });
    toast(`Borrado «${m.titulo}».`, false, {
      texto: '↩️ Deshacer',
      fn: async () => {
        try {
          await guardarLista(`Recupera «${m.titulo}»`, (l) => (l.some((x) => x.id === id) ? l : [...l, m]), { files: guardado });
          toast('Recuperado.');
        } catch (e) { toast(e.message, true); }
      },
    });
  } catch (e) { toast(e.message, true); }
}

async function aprobar(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !esJefe()) return;
  try {
    await guardarLista(`Aprueba «${m.titulo}»${m.por ? ` de ${m.por}` : ''}`, (l) => l.map((x) => (x.id === id ? { ...x, pendiente: undefined, fecha: new Date().toISOString() } : x)));
    toast(`✅ Aprobado: «${m.titulo}» ya lo ve todo el mundo.`);
  } catch (e) { toast(e.message, true); }
}

// Apartado del robot revisor en Ajustes: si está en marcha, cuánto ha mirado y lo último que ha decidido
function panelRobot() {
  const vistos = MATS().map((m) => ({ m, v: dictamen(m) })).filter((x) => x.v).sort((a, b) => String(b.v.fecha).localeCompare(String(a.v.fecha)));
  const n = (r) => vistos.filter((x) => x.v.r === r).length, faltan = MATS().length - vistos.length, conIA = ['sí', 'propia'].includes(REVISION.ia);
  const dice = { ok: '✅ Educativo', duda: '🤔 Tiene dudas', no: '⛔ Apartado' };
  return `<section class="panel panel-robot">
      <h2>🤖 Robot revisor <span class="robot-estado${conIA ? '' : ' medio'}">${conIA ? '● En marcha, con inteligencia artificial' : '● Solo detecta lo muy claro'}</span></h2>
      <p class="pista">${conIA ? 'Trabaja solo. Cuando alguien sube algo, lo lee en unos minutos y, si no es educativo, deja de verse y te avisa con la 🔔.' : 'La última vez no pudo usar su inteligencia artificial. Lo vuelve a intentar cada día.'}</p>
      <div class="cifras">
        <div><b>${vistos.length}</b><span>revisados</span></div><div><b>${n('ok')}</b><span>educativos</span></div><div><b>${n('duda')}</b><span>con dudas</span></div><div><b>${n('no')}</b><span>apartados</span></div>${faltan ? `<div><b>${faltan}</b><span>por leer</span></div>` : ''}
      </div>
      ${vistos.length ? `<details><summary>Ver lo que ha revisado</summary><ul class="robot-lista">${vistos.map(({ m, v }) => `<li><a href="${esc(hrefDe(m))}" data-id="${esc(m.id)}">${esc(m.titulo)}</a><span>${dice[v.r]}${v.por === 'jefe' ? ' (lo has decidido tú)' : ''} · ${fmtFecha(v.fecha)}</span></li>`).join('')}</ul></details>` : ''}
    </section>`;
}
// El profe principal tiene la última palabra sobre el robot revisor: no lo vuelve a mirar hasta que cambie el archivo
async function esEducativo(id) {
  const m = LISTA.find((x) => x.id === id);
  if (!m || !esJefe()) return;
  try {
    const d = await run(() => Nube.commit({ message: `Aprueba «${m.titulo}» (robot revisor)`, json: { 'revision.json': { vacio: { items: {} }, fn: (v) => ({ ...v, items: { ...(v.items || {}), [id]: { clave: claveRevision(m), r: 'ok', por: 'jefe', fecha: new Date().toISOString() } } }) } } }));
    REVISION = d['revision.json'];
    vigilarPublicacion(); pintarBarraProfe(); ruta();
    toast(`✅ «${m.titulo}» se queda en la web.`);
  } catch (e) { toast(e.message, true); }
}

// ---------- Avisos (el profe principal, todos; cada profe, los suyos en sus cursos) ----------
async function guardarAvisos(message, fn) {
  const r = await run(() => Nube.commit({ message, json: { 'avisos.json': { fn: (d) => ({ avisos: fn(d.avisos || []) }), vacio: { avisos: [] } } } }));
  AVISOS = r['avisos.json'].avisos;
  vigilarPublicacion();
  ruta();
}
async function editarAviso(id, cursoSlug = '') {
  const a = AVISOS.find((x) => x.id === id) || { texto: '', emoji: '📣', curso: puedePublicarEn(cursoSlug) ? cursoSlug : (destinosTablon()[0]?.[0] ?? ''), hasta: '' };
  if (!puedeTablon() || (id && !esMio(a))) return toast(SIN_MATERIA, true);
  const r = await dialogo({
    title: id ? 'Cambiar aviso' : '📌 Nuevo aviso',
    html: 'Sale en la portada (y en la página del curso, si es para un curso). Los enlaces que escribas se podrán pulsar.',
    fields: [
      { name: 'texto', label: 'Aviso', type: 'textarea', value: a.texto },
      { name: 'emoji', label: 'Dibujo', value: a.emoji, list: ['📣', '📅', '🎉', '🚌', '📝', '⚠️', '🍎', '🎭', '⚽', '📚', '🎄', '🌞', '🧪', '🎨'] },
      { name: 'curso', label: 'Para', type: 'select', value: a.curso || '', options: destinosTablon(id ? a.curso || '' : null) },
      { name: 'hasta', label: 'Quitarlo solo después del día', type: 'date', value: a.hasta || '', optional: true, help: 'Si lo dejas vacío, se queda hasta que lo quites.' },
    ],
    ok: id ? 'Guardar' : 'Publicar aviso', ancho: true,
    validate: (v) => (!v.texto ? 'Escribe el aviso.' : v.texto.length > 600 ? 'Es demasiado largo (máximo 600 letras).' : ''),
  });
  if (!r) return;
  if (!puedePublicarEn(r.curso)) return toast(SIN_MATERIA, true);
  const nuevo = { ...a, id: id || crypto.randomUUID().slice(0, 8), texto: r.texto, emoji: [...r.emoji].slice(0, 2).join('') || '📣', curso: r.curso, hasta: r.hasta, fecha: a.fecha || new Date().toISOString(), ...(id ? {} : { autor: yo().id, por: yo().nombre }) };
  try {
    await guardarAvisos(id ? 'Cambia un aviso' : 'Nuevo aviso', (l) => (id ? l.map((x) => (x.id === id ? nuevo : x)) : [nuevo, ...l]));
    toast(id ? 'Aviso cambiado.' : '📌 Aviso publicado.');
  } catch (e) { toast(e.message, true); }
}
async function borrarAviso(id) {
  const a = AVISOS.find((x) => x.id === id);
  if (a && !esMio(a)) return;
  if (!a || !(await dialogo({ title: '¿Quitar este aviso?', html: esc(a.texto), ok: 'Quitar', danger: true }))) return;
  try {
    await guardarAvisos('Quita un aviso', (l) => l.filter((x) => x.id !== id));
    toast('Aviso quitado.', false, { texto: '↩️ Deshacer', fn: () => guardarAvisos('Recupera un aviso', (l) => [a, ...l]).catch((e) => toast(e.message, true)) });
  } catch (e) { toast(e.message, true); }
}

// ---------- Ajustes de la web (solo profe) ----------
async function guardarCole(message, fn) {
  const r = await run(() => Nube.commit({ message, json: { 'cole.json': { fn, vacio: COLE } } }));
  COLE = r['cole.json'];
  vigilarPublicacion();
  aplicarCole();
  ruta();
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-parte]');
  if (!b || !esJefe()) return;
  const p = (COLE.partes || []).find((x) => x.id === b.dataset.parte), abrir = p && !p.abierta;
  if (!p) return;
  const r = await dialogo({ title: abrir ? `👁️ Publicar ${p.titulo}` : `🙈 Ocultar ${p.titulo}`, html: abrir ? 'La clase la verá en un par de minutos.' : 'Dejará de salirle a la clase. Lo que hayan hecho no se borra.', ok: abrir ? 'Publicar' : 'Ocultar' });
  if (!r) return;
  try { await guardarCole(`${abrir ? 'Publica' : 'Oculta'} ${p.titulo}`, (cj) => ({ ...cj, partes: (cj.partes || []).map((x) => (x.id === p.id ? { ...x, abierta: abrir } : x)) })); toast(abrir ? 'Publicada. La clase la verá en un par de minutos.' : 'Oculta para la clase.'); }
  catch (err) { toast(err.message, true); }
});
const EMOJIS = ['🔢', '📖', '🌍', '🔬', '🎨', '🎵', '⚽', '🇬🇧', '🇫🇷', '🧠', '💻', '🌱', '🏛️', '🤝', '🗺️', '🧪', '📐', '✏️', '🎭', '🙏', '🧩', '🍎'];
async function editarAsignatura(s) {
  const a = s ? asignatura(s) : { carpeta: '', icono: '📘', color: '#3b8fe6' };
  const todos = COLE.cursos.map((c, i) => [String(i + 1), c.nombre]);
  const r = await dialogo({
    title: s ? `Cambiar ${a.carpeta}` : '📚 Nueva asignatura',
    fields: [
      { name: 'carpeta', label: 'Nombre', value: a.carpeta, placeholder: 'Por ejemplo: Robótica' },
      { name: 'icono', label: 'Dibujo', value: a.icono, list: EMOJIS },
      { name: 'color', label: 'Color', type: 'color', value: a.color },
      { name: 'cursos', label: 'Cursos en los que sale', type: 'checks', options: todos, value: (a.cursos || COLE.cursos.map((_, i) => i + 1)).map(String) },
    ],
    ok: 'Guardar', ancho: true,
    validate: (v) => (!v.carpeta ? 'Ponle un nombre.' : !v.cursos.length ? 'Marca al menos un curso.' : !s && COLE.asignaturas.some((x) => norm(x.carpeta) === norm(v.carpeta)) ? 'Ya hay una asignatura con ese nombre.' : ''),
  });
  if (!r) return;
  const datos = { carpeta: r.carpeta.slice(0, 60), icono: [...r.icono].slice(0, 2).join('') || '📘', color: r.color, ...(r.cursos.length === COLE.cursos.length ? { cursos: undefined } : { cursos: r.cursos.map(Number) }) };
  try {
    await guardarCole(s ? `Cambia la asignatura ${a.carpeta}` : `Nueva asignatura: ${datos.carpeta}`, (cj) => {
      if (s) cj.asignaturas = cj.asignaturas.map((x) => (x.slug === s ? { ...x, ...datos } : x));
      else {
        let sl = slug(datos.carpeta);
        while (cj.asignaturas.some((x) => x.slug === sl)) sl += '-2';
        cj.asignaturas.push({ slug: sl, ...datos });
      }
      cj.asignaturas = cj.asignaturas.map((x) => JSON.parse(JSON.stringify(x)));
      return cj;
    });
    toast('Asignatura guardada.');
  } catch (e) { toast(e.message, true); }
}
async function borrarAsignatura(s) {
  const a = asignatura(s), n = MATS().filter((m) => m.asig === s).length;
  if (n) { toast(`«${a.carpeta}» tiene ${nMat(n)}. Bórralos o muévelos a otra asignatura antes.`, true); return; }
  if (!(await dialogo({ title: `¿Quitar ${a.carpeta}?`, html: 'Dejará de salir en todos los cursos.', ok: 'Quitar', danger: true }))) return;
  try { await guardarCole(`Quita la asignatura ${a.carpeta}`, (cj) => ({ ...cj, asignaturas: cj.asignaturas.filter((x) => x.slug !== s) })); toast('Asignatura quitada.'); }
  catch (e) { toast(e.message, true); }
}
async function moverAsignatura(s, d) {
  const i = COLE.asignaturas.findIndex((x) => x.slug === s), j = i + d;
  if (j < 0 || j >= COLE.asignaturas.length) return;
  try {
    await guardarCole('Cambia el orden de las asignaturas', (cj) => {
      const k = cj.asignaturas.findIndex((x) => x.slug === s), l = k + d;
      if (k >= 0 && l >= 0 && l < cj.asignaturas.length) [cj.asignaturas[k], cj.asignaturas[l]] = [cj.asignaturas[l], cj.asignaturas[k]];
      return cj;
    });
  } catch (e) { toast(e.message, true); }
}
async function editarCurso(s) {
  const c = curso(s);
  const r = await dialogo({
    title: `Cambiar ${nombreCurso(c)}`,
    fields: [{ name: 'ciclo', label: 'Texto pequeño', value: c.ciclo || '', optional: true, placeholder: 'Por ejemplo: Tercer ciclo' }, { name: 'color', label: 'Color', type: 'color', value: c.color }],
    ok: 'Guardar',
  });
  if (!r) return;
  try { await guardarCole(`Cambia ${nombreCurso(c)}`, (cj) => ({ ...cj, cursos: cj.cursos.map((x) => (x.slug === s ? { ...x, ciclo: r.ciclo.slice(0, 40), color: r.color } : x)) })); toast('Curso guardado.'); }
  catch (e) { toast(e.message, true); }
}
async function editarNombre() {
  const r = await dialogo({
    title: '🏷️ Nombre de la web',
    fields: [{ name: 'titulo', label: 'Título grande', value: COLE.titulo }, { name: 'subtitulo', label: 'Frase de debajo', value: COLE.subtitulo, optional: true }],
    ok: 'Guardar', validate: (v) => (!v.titulo ? 'Pon un título.' : v.titulo.length > 24 ? 'Mejor un título corto (máximo 24 letras).' : ''),
  });
  if (!r) return;
  try { await guardarCole('Cambia el nombre de la web', (cj) => ({ ...cj, titulo: r.titulo, subtitulo: r.subtitulo.slice(0, 120) })); toast('Nombre guardado.'); }
  catch (e) { toast(e.message, true); }
}
function paginaAjustes() {
  if (!esJefe()) { noEncontrado(); return; }
  marco({ titulo: 'Ajustes', color: '#f7c531' });
  migas([['Ajustes']]);
  const peso = LISTA.reduce((n, m) => n + (m.tam || 0), 0);
  const cuentaTipos = MATS().reduce((o, m) => ((o[tipoDe(m).tipo] = (o[tipoDe(m).tipo] || 0) + 1), o), {});
  $app.innerHTML = `<header class="cabecera" style="--c:#f7c531"><span class="emoji grande">⚙️</span>
      <div class="cab-texto"><p class="antetitulo">Modo profe</p><h1>Ajustes de la web</h1><p class="cuenta">Solo los ves tú</p></div></header>
    <section class="panel">
      <h2>📊 Resumen</h2>
      <div class="cifras">
        <div><b>${MATS().length}</b><span>materiales</span></div>
        <div><b>${MATS().filter(esNuevo).length}</b><span>nuevos (2 semanas)</span></div>
        <div><b>${avisosActivos().length}</b><span>avisos activos</span></div>
        <div><b>${(peso / 1048576).toFixed(1)} MB</b><span>de archivos</span></div>
      </div>
      <p class="pista">${Object.entries(cuentaTipos).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${esc(t)}: ${n}`).join(' · ') || 'Todavía no hay materiales.'}</p>
      <div class="barras">${cursos().map((c) => { const n = de(c.slug).length; return `<a href="#/${c.slug}" class="barra-curso" style="--c:${c.color};--p:${LISTA.length ? (n / LISTA.length) * 100 : 0}%"><span>${esc(corto(c))}</span><i></i><b>${n}</b></a>`; }).join('')}</div>
    </section>
    ${(() => { const pend = MATS().filter(porMirar); return pend.length ? `<section class="panel por-revisar">
      <h2>🔔 Por revisar (${pend.length})</h2>
      <p class="pista">Lo que pone «🤖 Apartado» o «⏳ Por revisar» no lo ve nadie más hasta que lo apruebes. Si el robot solo tiene dudas, se ve mientras lo miras.</p>
      <ul class="materiales">${pend.map((m) => tarjeta(m, { conCurso: true })).join('')}</ul>
    </section>` : ''; })()}
    ${panelRobot()}
    <section class="panel">
      <h2>👩‍🏫 Profes</h2>
      <p class="pista">Cada profe entra con su nombre y su contraseña. Tú (👑) tienes la última palabra: puedes cambiar o borrar cualquier cosa; ellos, solo lo suyo.</p>
      <ul class="filas" id="lista-profes"><li class="pista">Cargando…</li></ul>
      <div class="acciones izq">
        <button class="boton principal" type="button" id="aj-profe">➕ Añadir profe</button>
        <button class="boton" type="button" id="aj-revisar" aria-pressed="${revisar()}">${revisar() ? '✅ Reviso lo que suben antes de publicarlo' : '⬜ Lo que suben se publica sin revisar'}</button>
      </div>
    </section>
    <section class="panel">
      <h2>🕓 Últimos cambios</h2>
      <p class="pista">🔒 Quién hizo cada cambio solo lo ves tú, aquí. En GitHub ya no aparecen los nombres de los profes.</p>
      <ul class="historial" id="historial"><li class="pista">Cargando…</li></ul>
      <p><a class="boton peque" href="https://github.com/${esc(Nube.config.owner)}/${esc(Nube.config.repo)}/commits/${esc(Nube.config.branch)}" target="_blank" rel="noopener">Ver todo el historial en GitHub ↗</a></p>
    </section>
    <section class="panel">
      <h2>🏷️ Nombre de la web</h2>
      <p><b>${esc(COLE.titulo)}</b> — ${esc(COLE.subtitulo)}</p>
      <button class="boton" type="button" id="aj-nombre">✏️ Cambiar</button>
    </section>
    <section class="panel">${tablon('').replace('class="seccion"', 'class="sin-seccion"') || ''}</section>
    <section class="panel">
      <h2>📚 Asignaturas</h2>
      <p class="pista">El orden de esta lista es el orden en que salen en cada curso.</p>
      <ul class="filas">${COLE.asignaturas.map((a, i) => `<li style="--a:${a.color}">
        <span class="emoji peque">${esc(a.icono)}</span>
        <span class="fila-txt"><b>${esc(a.carpeta)}</b><small>${a.cursos ? a.cursos.map((n) => COLE.cursos[n - 1]?.nombre).filter(Boolean).join(', ') : 'Todos los cursos'} · ${nMat(LISTA.filter((m) => m.asig === a.slug).length)}</small></span>
        <span class="fila-ops">
          <button class="boton mini" type="button" data-asig-mover="${a.slug}" data-d="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>⬆️</button>
          <button class="boton mini" type="button" data-asig-mover="${a.slug}" data-d="1" aria-label="Bajar" ${i === COLE.asignaturas.length - 1 ? 'disabled' : ''}>⬇️</button>
          <button class="boton mini" type="button" data-asig-editar="${a.slug}">✏️ Cambiar</button>
          <button class="boton mini peligro" type="button" data-asig-borrar="${a.slug}">🗑️</button>
        </span></li>`).join('')}</ul>
      <button class="boton principal" type="button" id="aj-asig">➕ Nueva asignatura</button>
    </section>
    <section class="panel">
      <h2>🎨 Cursos</h2>
      <ul class="filas">${COLE.cursos.map((c) => `<li style="--a:${c.color}">
        <span class="emoji peque" style="background:${c.color}">${esc(c.nombre)}</span>
        <span class="fila-txt"><b>${esc(nombreCurso(c))}</b><small>${esc(c.ciclo || '')}</small></span>
        <span class="fila-ops"><button class="boton mini" type="button" data-curso-editar="${c.slug}">✏️ Cambiar</button></span></li>`).join('')}</ul>
    </section>
    <section class="panel">
      <h2>💡 Trucos</h2>
      <ul class="trucos">
        <li>Lo que empiece por <code>_</code> (exámenes, soluciones) <b>nunca</b> se sube.</li>
        <li>Para un vídeo grande, súbelo a YouTube y añádelo con <b>🔗 Añadir enlace</b>: se verá dentro de la web.</li>
        <li>Con <b>📌 Destacar</b> un material sale el primero de su asignatura.</li>
        <li>Con <b>🔗 Compartir</b> sale un código QR para proyectarlo en clase.</li>
        <li>Todo se guarda en GitHub: si borras algo sin querer, pulsa <b>Deshacer</b> en el aviso de abajo.</li>
      </ul>
    </section>`;
  document.getElementById('aj-nombre').onclick = editarNombre;
  pintarProfes();
  Promise.all([Nube.historial(), Nube.profes().catch(() => [])]).then(([h, profes]) => {
    const $h = document.getElementById('historial');
    if (!$h) return;
    // El nombre sale de la firma de cada cambio (en GitHub ya no se escribe); los cambios antiguos aún lo llevan en el mensaje
    const nombre = (id) => (id === 'mac' ? '💻 Mac' : profes.find((p) => p.id === id)?.nombre || '');
    $h.innerHTML = h.slice(0, 25).map((c) => {
      const por = c.mensaje.match(/\(por ([^)]+)\)$/), quien = nombre(c.quien) || por?.[1] || '';
      return `<li><a href="${esc(c.url)}" target="_blank" rel="noopener"><span>${esc(por ? c.mensaje.slice(0, por.index).trim() : c.mensaje)}</span>${quien ? `<b>${esc(quien)}</b>` : ''}<small>${c.fecha ? new Date(c.fecha).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</small></a></li>`;
    }).join('') || '<li class="pista">Todavía no hay cambios.</li>';
  }).catch(() => { const $h = document.getElementById('historial'); if ($h) $h.innerHTML = '<li class="pista">No se ha podido cargar el historial.</li>'; });
  document.getElementById('aj-asig').onclick = () => editarAsignatura(null);
}

// ---------- Profes (solo el profe principal) ----------
async function pintarProfes() {
  const $l = document.getElementById('lista-profes');
  if (!$l) return;
  let profes = [];
  try { profes = await Nube.profes(); } catch { $l.innerHTML = '<li class="pista">No se ha podido cargar la lista.</li>'; return; }
  const cuenta = (id) => MATS().filter((m) => m.autor === id).length;
  $l.innerHTML = profes.map((p) => `<li style="--a:${p.rol === 'jefe' ? '#f7c531' : '#3b8fe6'}">
      <span class="emoji peque">${p.rol === 'jefe' ? '👑' : '🧑‍🏫'}</span>
      <span class="fila-txt"><b>${esc(p.nombre)}${p.id === yo().id ? ' (tú)' : ''}</b><small>${p.rol === 'jefe' ? 'Profe principal: lo controla todo' : textoMaterias(p.id)} · ${nMat(cuenta(p.id))} · ${p.firma ? '🔏 Firma lista' : '⏳ Su firma se creará cuando vuelva a entrar'}</small></span>
      <span class="fila-ops">${p.firma ? `<button class="boton mini" type="button" data-profe-llave="${esc(p.id)}" data-nombre="${esc(p.nombre)}">🔑 Cambiar llave</button>` : ''}${p.rol === 'jefe' ? '' : `<button class="boton mini" type="button" data-profe-materias="${esc(p.id)}" data-nombre="${esc(p.nombre)}">🎯 Materias</button><button class="boton mini peligro" type="button" data-profe-quitar="${esc(p.id)}" data-nombre="${esc(p.nombre)}">🚫 Quitar</button>`}</span></li>`).join('');
}
function textoMaterias(id) {
  const p = COLE.permisos?.[id];
  if (!p) return '⚠️ Puede cambiar todas las materias';
  if (!p.length) return 'No puede cambiar ninguna materia';
  const porAsig = {};
  for (const k of p) { const [cs, as] = k.split('/'); (porAsig[as] = porAsig[as] || []).push(curso(cs)); }
  return 'Solo: ' + Object.entries(porAsig).map(([as, cs]) => `${as ? asignatura(as)?.carpeta || as : 'otros'} (${cs.filter(Boolean).map(corto).join(', ')})`).join(' · ');
}
// El profe principal marca en qué cursos y asignaturas puede subir y cambiar cosas cada profe.
// Es una tabla: una fila por asignatura y una columna por curso.
async function elegirMaterias(id, nombre, nuevo = false) {
  const p = COLE.permisos?.[id] || [];
  const cs = COLE.cursos.filter((c) => !c.comun);
  const filas = [...COLE.asignaturas.filter((a) => cs.some((c) => asignaturasDe(c).some((x) => x.slug === a.slug))).map((a) => ({ slug: a.slug, texto: `${a.icono} ${a.carpeta}` })), { slug: '', texto: '🗂️ Otros materiales del curso' }];
  const casilla = (cs, as, etiqueta) => `<input type="checkbox" value="${esc(cs)}/${esc(as)}" aria-label="${esc(etiqueta)}"${p.includes(`${cs}/${as}`) ? ' checked' : ''}>`;
  const algunas = !!COLE.permisos?.[id] || nuevo;
  let elegidas = [], modo = 'todas';
  const r = await dialogo({
    title: `🎯 Materias de ${nombre}`,
    html: `<div class="campo"><label for="mat-modo">¿Qué puede cambiar ${esc(nombre)}?</label>
      <select id="mat-modo"><option value="algunas"${algunas ? ' selected' : ''}>Solo lo que marque en la tabla</option><option value="todas"${algunas ? '' : ' selected'}>Todo, en todos los cursos</option></select></div>
      <div class="mat-caja" id="mat-caja"${algunas ? '' : ' data-off'}>
      <p class="pista">Marca dónde puede <b>subir, cambiar y borrar</b> materiales y apuntar exámenes. En lo demás solo podrá mirar. Pulsa el nombre de una asignatura o de un curso para marcarlo entero.</p>
      <div class="mat-scroll"><table class="mat-tabla" id="mat-tabla"><thead><tr><th><button type="button" class="chip mini" data-mat-ninguna>✖ Nada</button></th>
        ${cs.map((c) => `<th><button type="button" class="chip mini" data-mat-col="${esc(c.slug)}" title="Marcar todo ${esc(nombreCurso(c))}">${esc(c.nombre)}</button></th>`).join('')}</tr></thead>
        <tbody>${filas.map((f) => `<tr><th><button type="button" class="mat-fila" data-mat-fila="${esc(f.slug)}" title="Marcar en todos los cursos">${esc(f.texto)}</button></th>
          ${cs.map((c) => `<td>${!f.slug || asignaturasDe(c).some((a) => a.slug === f.slug) ? casilla(c.slug, f.slug, `${f.texto} de ${nombreCurso(c)}`) : '<span class="mat-no" title="No hay esta asignatura en ese curso">–</span>'}</td>`).join('')}</tr>`).join('')}
        <tr class="mat-comun"><th>★ Para todos los cursos</th><td colspan="${cs.length}">${casilla(TODOS.slug, '', 'Materiales para todos los cursos')} <small>materiales comunes</small></td></tr></tbody></table></div></div>`,
    ok: 'Guardar', ancho: true,
    validate: () => {
      modo = document.getElementById('mat-modo').value;
      elegidas = [...document.querySelectorAll('#mat-tabla input:checked')].map((x) => x.value);
      return modo === 'algunas' && !elegidas.length ? 'Marca al menos una casilla (o elige «Todo, en todos los cursos»).' : '';
    },
  });
  if (!r) return;
  const lista = modo === 'todas' ? undefined : elegidas;
  try {
    await guardarCole(`Materias de ${nombre}`, (cj) => { const permisos = { ...(cj.permisos || {}) }; if (lista) permisos[id] = lista; else delete permisos[id]; return { ...cj, permisos }; });
    toast(lista ? `🎯 Guardado: ${nombre} solo podrá cambiar ${lista.length === 1 ? '1 materia' : `${lista.length} materias`}.` : `${nombre} puede cambiar todo.`);
    pintarProfes();
  } catch (e) { toast(e.message, true); }
}
document.addEventListener('click', (e) => {
  const $t = document.getElementById('mat-tabla');
  const b = $t && e.target.closest('[data-mat-fila],[data-mat-col],[data-mat-ninguna]');
  if (!b) return;
  const todas = [...$t.querySelectorAll('input[type=checkbox]')];
  const grupo = b.dataset.matFila !== undefined ? todas.filter((x) => x.value.endsWith(`/${b.dataset.matFila}`) && !x.value.startsWith(`${TODOS.slug}/`))
    : b.dataset.matCol !== undefined ? todas.filter((x) => x.value.startsWith(`${b.dataset.matCol}/`)) : todas;
  const marcar = b.dataset.matNinguna === undefined && !grupo.every((x) => x.checked);
  grupo.forEach((x) => { x.checked = marcar; });
  document.getElementById('mat-modo').value = 'algunas';
  document.getElementById('mat-caja').removeAttribute('data-off');
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'mat-modo') document.getElementById('mat-caja').toggleAttribute('data-off', e.target.value === 'todas');
  else if (e.target.closest?.('#mat-tabla')) { document.getElementById('mat-modo').value = 'algunas'; document.getElementById('mat-caja').removeAttribute('data-off'); }
});
async function anadirProfe() {
  const r = await dialogo({
    title: '➕ Añadir profe',
    html: `Cada profe necesita <b>su propia llave</b>, que creas tú en GitHub. Así, si un día lo quitas, pierde el acceso al momento.
      <ol class="pasos"><li>Escribe su nombre aquí abajo.</li>
      <li>Pulsa <a href="#" id="crear-llave-profe">🔑 Crear su llave en GitHub</a>. En <b>Repository access</b> elige <b>Only select repositories</b> y marca <b>${esc(Nube.config.repo)}</b> y <b>${esc(Nube.config.sala)}</b> (la sala de profes). Baja, pulsa <b>Generate token</b> y copia la llave con el botón de copiar.</li>
      <li>Pégala aquí e inventa una contraseña para ese profe (podrá cambiarla después con 🔑).</li></ol>`,
    fields: [
      { name: 'nombre', label: 'Nombre del profe', placeholder: 'Por ejemplo: Ana' },
      { name: 'password', label: 'Contraseña para ese profe (mínimo 10 caracteres)', type: 'text', placeholder: 'Por ejemplo: girasol-azul-2027' },
      { name: 'llave', label: 'Su llave de GitHub', type: 'password', placeholder: 'github_pat_…' },
    ],
    ok: 'Añadir profe', ancho: true,
    validate: (v) => (!v.nombre ? 'Escribe el nombre.' : v.password.length < 10 ? 'La contraseña tiene que tener al menos 10 caracteres.' : !v.llave ? 'Pega su llave de GitHub.' : ''),
  });
  // (el enlace se prepara al abrir la ventana: ver abajo)
  if (!r) return;
  try {
    toast('Comprobando la llave…');
    const nuevoId = await run(() => Nube.addProfe(r));
    vigilarPublicacion();
    pintarProfes();
    await dialogo({
      title: `✅ ${r.nombre} ya puede entrar`,
      html: `Pásale esto a ${esc(r.nombre)}:<span class="enlace-copiar"><input id="datos-profe" readonly value="${esc(`Web: ${Nube.config.base} → 🔐 Soy el profe → elige «${r.nombre}» → contraseña: ${r.password}`)}"><button class="boton" type="button" id="copiar-profe">📋 Copiar</button></span>
        <small>Cuando entre, puede cambiar su contraseña con el botón 🔑. La web tardará 1–2 minutos en reconocerlo.</small>`,
      ok: 'Elegir sus materias', sinCancelar: true,
    });
    await elegirMaterias(nuevoId, r.nombre, true);
  } catch (e) { toast(e.message, true); }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('#crear-llave-profe');
  if (!a) return;
  e.preventDefault();
  const nombre = document.querySelector('#dlg-fields [name=nombre]')?.value.trim() || 'profe';
  const u = new URL('https://github.com/settings/personal-access-tokens/new');
  u.search = new URLSearchParams({ name: `${COLE.titulo} - ${nombre} - ${new Date().toLocaleDateString('sv')}`, description: `Llave de ${nombre} para subir materiales a la web del cole`, target_name: Nube.config.owner, expires_in: '366', contents: 'write' });
  open(u.href, '_blank', 'noopener');
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest('#copiar-profe')) return;
  const v = document.getElementById('datos-profe').value;
  try { await navigator.clipboard.writeText(v); } catch { document.getElementById('datos-profe').select(); document.execCommand('copy'); }
  toast('📋 Copiado. Pégaselo por WhatsApp o correo.');
});
async function quitarProfe(id, nombre) {
  const r = await dialogo({
    title: `¿Quitar a ${nombre}?`,
    html: `Ya no podrá entrar con su contraseña. Lo que subió se queda en la web (puedes borrarlo tú).<br><br><b>Importante:</b> después, borra también su llave en GitHub para que no pueda usarla nunca más.`,
    ok: 'Quitar', danger: true,
  });
  if (!r) return;
  try {
    await run(() => Nube.quitarProfe(id));
    vigilarPublicacion();
    pintarProfes();
    await dialogo({
      title: 'Último paso: borra su llave',
      html: `Abre <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">tus llaves de GitHub ↗</a>, busca la de <b>${esc(nombre)}</b> y pulsa <b>Delete</b>. Desde ese momento ya no puede cambiar nada.`,
      ok: 'Hecho', sinCancelar: true,
    });
  } catch (e) { toast(e.message, true); }
}
async function cambiarRevision() {
  const nuevo = !revisar();
  try {
    await guardarCole(nuevo ? 'Activa la revisión de lo que suben los profes' : 'Desactiva la revisión de lo que suben los profes', (cj) => ({ ...cj, revisar: nuevo }));
    toast(nuevo ? '✅ Lo que suban los profes esperará a que lo apruebes.' : 'Lo que suban los profes se publicará directamente.');
  } catch (e) { toast(e.message, true); }
}

// ---------- Clics ----------
document.addEventListener('click', (e) => {
  const t = e.target;
  const q = (sel) => t.closest(sel);
  let b;
  if ((b = q('[data-fav]'))) { e.preventDefault(); alternarFav(b.dataset.fav); return; }
  if ((b = q('a.material[data-id]')) && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    visorDesde = location.hash;
    location.hash = '#/ver/' + b.dataset.id;
    return;
  }
  if ((b = q('[data-editar]'))) editar(b.dataset.editar);
  else if ((b = q('[data-mover]'))) { const m = LISTA.find((x) => x.id === b.dataset.mover); if (m) mover(curso(m.curso), asignatura(m.asig), m); }
  else if ((b = q('[data-borrar]'))) borrar(b.dataset.borrar);
  else if ((b = q('[data-rechazar]'))) borrar(b.dataset.rechazar, true);
  else if ((b = q('[data-aprobar]'))) aprobar(b.dataset.aprobar);
  else if ((b = q('[data-educativo]'))) esEducativo(b.dataset.educativo);
  else if ((b = q('[data-profe-llave]'))) cambiarLlave(b.dataset.profeLlave, b.dataset.nombre);
  else if ((b = q('[data-profe-quitar]'))) quitarProfe(b.dataset.profeQuitar, b.dataset.nombre);
  else if ((b = q('[data-profe-materias]'))) elegirMaterias(b.dataset.profeMaterias, b.dataset.nombre);
  else if (q('#aj-profe')) anadirProfe();
  else if (q('#aj-revisar')) cambiarRevision();
  else if ((b = q('[data-destacar]'))) destacar(b.dataset.destacar);
  else if ((b = q('[data-version]'))) nuevaVersion(b.dataset.version);
  else if ((b = q('[data-aviso-nuevo]'))) editarAviso(null, b.dataset.avisoNuevo);
  else if ((b = q('[data-examen-nuevo]'))) { const [cs, as] = b.dataset.examenNuevo.split('|'); editarExamen(null, cs, as); }
  else if ((b = q('[data-examen-editar]'))) editarExamen(b.dataset.examenEditar);
  else if ((b = q('[data-examen-borrar]'))) borrarExamen(b.dataset.examenBorrar);
  else if ((b = q('[data-ics]'))) { const e = EXAMENES.find((x) => x.id === b.dataset.ics); if (e) descargarCalendario([e], nombreExamen(e)); }
  else if ((b = q('[data-ics-todos]'))) {
    const [cs, as] = b.dataset.icsTodos.split('|'), c = cs && curso(cs), a = as && asignatura(as);
    descargarCalendario(examenesDe(cs, as).sort(ordenExamen), ['Exámenes', a && a.carpeta, c && nombreCurso(c)].filter(Boolean).join(' - '));
  }
  else if ((b = q('[data-info-nuevo]'))) editarInfo(null, b.dataset.infoNuevo);
  else if ((b = q('[data-info-editar]'))) editarInfo(b.dataset.infoEditar);
  else if ((b = q('[data-info-borrar]'))) borrarInfo(b.dataset.infoBorrar);
  else if ((b = q('[data-info-mover]'))) { const [id, d] = b.dataset.infoMover.split('|'); moverInfo(id, +d); }
  else if ((b = q('[data-leer-mas]'))) { const li = b.closest('.info'); const abierto = li.classList.toggle('abierta'); b.setAttribute('aria-expanded', abierto); b.textContent = abierto ? 'Leer menos ▴' : 'Leer más ▾'; }
  else if ((b = q('[data-aviso-editar]'))) editarAviso(b.dataset.avisoEditar);
  else if ((b = q('[data-aviso-borrar]'))) borrarAviso(b.dataset.avisoBorrar);
  else if ((b = q('[data-asig-editar]'))) editarAsignatura(b.dataset.asigEditar);
  else if ((b = q('[data-asig-borrar]'))) borrarAsignatura(b.dataset.asigBorrar);
  else if ((b = q('[data-asig-mover]'))) moverAsignatura(b.dataset.asigMover, Number(b.dataset.d));
  else if ((b = q('[data-curso-editar]'))) editarCurso(b.dataset.cursoEditar);
  else if (q('[data-compartir-pagina]')) compartir(Nube.config.base + location.hash, document.title);
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.closest('input,textarea,select') && !document.querySelector('dialog[open]')) {
    const i = document.getElementById('buscar') || document.getElementById('filtrar');
    if (i) { e.preventDefault(); i.focus(); }
  }
});

// ---------- Preferencias: modo noche, letra grande, instalar ----------
function aplicarPrefs() {
  const tema = pref.get('tema', 'auto');
  document.documentElement.dataset.tema = tema === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'dia') : tema;
  document.documentElement.classList.toggle('letra-grande', pref.get('letra', false));
  const bt = document.getElementById('p-tema'), bl = document.getElementById('p-letra');
  if (bt) bt.innerHTML = document.documentElement.dataset.tema === 'noche' ? '☀️ Modo día' : '🌙 Modo noche';
  if (bl) { bl.setAttribute('aria-pressed', pref.get('letra', false)); bl.innerHTML = pref.get('letra', false) ? '🔡 Letra normal' : '🔠 Letra grande'; }
}
let instalar = null;
function pintarPie() {
  document.getElementById('pie').innerHTML = `<div class="prefs">
      <button class="boton peque" type="button" id="p-tema"></button>
      <button class="boton peque" type="button" id="p-letra"></button>
      ${fiestaDe() ? `<button class="boton peque" type="button" id="p-decorado" aria-pressed="${pref.get('decorado', true)}">${pref.get('decorado', true) ? '🎈 Quitar decoración' : `🎈 Decorar: ${esc(fiestaDe().nombre)}`}</button>` : ''}
      <button class="boton peque" type="button" id="p-dibujos">🖼️ Mis dibujos</button>
      <button class="boton peque" type="button" id="p-instalar" hidden>📲 Instalar la app</button>
    </div>
    <p>Hecho con 💛 para clase · ${esc(COLE.subtitulo)}</p>
    ${Nube.isAdmin() ? '' : '<p><button class="entrar-profe" type="button" id="p-entrar">🔐 Soy el profe</button></p>'}`;
  document.getElementById('p-dibujos').onclick = () => editarDibujos();
  const pd = document.getElementById('p-decorado');
  if (pd) pd.onclick = () => { pref.set('decorado', !pref.get('decorado', true)); aplicarFiesta(); pintarPie(); ruta(); };
  const pe = document.getElementById('p-entrar');
  if (pe) pe.onclick = () => entrar();
  document.getElementById('p-tema').onclick = () => { pref.set('tema', document.documentElement.dataset.tema === 'noche' ? 'dia' : 'noche'); aplicarPrefs(); };
  document.getElementById('p-letra').onclick = () => { pref.set('letra', !pref.get('letra', false)); aplicarPrefs(); };
  const bi = document.getElementById('p-instalar');
  bi.hidden = yaInstalada();
  bi.onclick = instalarApp;
  aplicarPrefs();
}
// Instalar la web como app (sin tiendas): Chrome/Edge/Android la instalan con un toque; en iPhone, iPad y Safari se explica cómo.
const yaInstalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function dispositivo() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return 'safari';
  return 'otro';
}
async function instalarApp() {
  if (instalar) {
    instalar.prompt();
    const r = await instalar.userChoice.catch(() => null);
    instalar = null;
    if (r?.outcome === 'accepted') { pref.set('instalarVisto', true); document.querySelectorAll('.instalar-tarjeta').forEach((x) => x.remove()); }
    return;
  }
  const pasos = {
    ios: ['Abre esta página en <b>Safari</b> (la brújula azul).', 'Toca el botón <b>Compartir</b> <span class="icono-compartir" aria-hidden="true">⬆️</span> (abajo en el iPhone, arriba en el iPad).', 'Baja y elige <b>«Añadir a pantalla de inicio»</b>.', 'Pulsa <b>«Añadir»</b>. Aparecerá el icono de «Mi cole» junto a tus apps.'],
    android: ['Abre esta página en <b>Chrome</b>.', 'Toca el menú <b>⋮</b> (arriba a la derecha).', 'Elige <b>«Instalar app»</b> o <b>«Añadir a pantalla de inicio»</b>.', 'Confirma con <b>«Instalar»</b>.'],
    safari: ['En la barra de menús de Safari, abre <b>Archivo</b>.', 'Elige <b>«Añadir al Dock…»</b>.', 'Pulsa <b>«Añadir»</b>. «Mi cole» quedará en el Dock y en Aplicaciones.'],
    firefox: ['Firefox no instala páginas como apps en el ordenador.', 'Abre esta página en <b>Chrome</b> o <b>Edge</b> y pulsa de nuevo «📲 Instalar la app».', 'También puedes guardarla en marcadores con <b>Ctrl+D</b> (o <b>⌘D</b> en Mac).'],
    otro: ['Busca en la barra de direcciones el icono de <b>instalar</b> (una pantalla con una flecha), o abre el menú del navegador.', 'Elige <b>«Instalar Mi cole»</b> o <b>«Instalar app»</b>.', 'Si no aparece, abre la página en <b>Chrome</b> o <b>Edge</b>.'],
  }[dispositivo()];
  await dialogo({
    title: '📲 Instala «Mi cole» como app',
    html: `<p>Tendrás su icono en la pantalla, se abrirá a pantalla completa y podrás ver lo que ya hayas abierto aunque no haya Internet. Es gratis y no ocupa casi nada.</p>
      <ol class="pasos-instalar">${pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
      <p class="pista">Las novedades del cole llegan solas: no hace falta actualizar nada.</p>`,
    ok: 'Entendido', sinCancelar: true,
  });
  pref.set('instalarVisto', true);
  document.querySelectorAll('.instalar-tarjeta').forEach((x) => x.remove());
}
// En el móvil, una tarjeta en la portada lo recuerda hasta que la cierren o instalen.
const tarjetaInstalar = () => (yaInstalada() || pref.get('instalarVisto', false) || !['ios', 'android'].includes(dispositivo())) ? '' : `
<div class="instalar-tarjeta" role="note"><span aria-hidden="true">📲</span><p><b>Ten «Mi cole» como app en tu móvil.</b> Con su icono en la pantalla, sin tiendas y gratis.</p>
  <button type="button" class="boton principal peque" data-instalar>Cómo se hace</button><button type="button" class="cerrar-tarjeta" data-instalar-no aria-label="No mostrar más">✕</button></div>`;
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-instalar]')) instalarApp();
  else if (e.target.closest('[data-instalar-no]')) { pref.set('instalarVisto', true); e.target.closest('.instalar-tarjeta').remove(); }
});
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; });
window.addEventListener('appinstalled', () => { pref.set('instalarVisto', true); document.querySelectorAll('.instalar-tarjeta, #p-instalar').forEach((x) => (x.id ? (x.hidden = true) : x.remove())); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarPrefs);
aplicarPrefs();

// Volver arriba y aviso sin conexión
const $arriba = document.getElementById('arriba');
$arriba.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
addEventListener('scroll', () => $arriba.classList.toggle('ver', scrollY > 700), { passive: true });
function conexion() { document.getElementById('sin-red').hidden = navigator.onLine; }
addEventListener('online', conexion); addEventListener('offline', conexion);

// ---------- Rutas ----------
let paginaPintada = null;
function ruta(forzar = true) {
  const partes = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (partes[0] === 'archivo') { // alguien ha abierto una página de archivos/ por su dirección: se enseña en el visor, aislada
    const r = (partes[1] || '').replace(/\/index\.html$/, '/');
    const m = lista().find((x) => x.ruta && (x.ruta === partes[1] || x.ruta === r)) || lista().find((x) => x.ruta?.endsWith('/') && r.startsWith(x.ruta));
    if (m) return location.replace('#/ver/' + m.id);
  }
  if (partes[0] === 'ver') {
    const m = lista().find((x) => x.id === partes[1]);
    if (!m) { cerrarVisorSolo(); noEncontrado(); paginaPintada = null; return; }
    if (!paginaPintada || forzar) pintarPagina(paginaDe(m).slice(2).split('/'), forzar);
    abrirVisor(m);
    return;
  }
  if ($visor.open) cerrarVisorSolo();
  visorDesde = null;
  pintarPagina(partes, forzar);
}
function pintarPagina([cs, as], forzar) {
  const clave = [cs, as].filter(Boolean).join('/');
  if (!forzar && paginaPintada === clave) return;
  if (Nube.isAdmin()) pintarBarraProfe();
  const zona = typeof ZONA_PAGINAS !== 'undefined' && typeof salirAula !== 'undefined'; // solo si ha entrado un profe
  if (zona && cs !== 'pizarra') salirPizarra();
  if (zona && cs !== 'aula') salirAula();
  const c = cs && curso(cs);
  const a = c && as && asignaturasDe(c).find((x) => x.slug === as);
  if (cs === 'ajustes') paginaAjustes();
  else if (cs === 'examenes' && !as) paginaExamenes();
  else if (zona && cs === 'sala' && !as) paginaSala();
  else if (zona && cs === 'pizarra') paginaPizarra(as);
  else if (zona && ZONA_PAGINAS[cs] && (!as || ZONA_CON_ID.includes(cs))) ZONA_PAGINAS[cs](as);
  else if (cs === 'info' && !as) paginaInfo();
  else if (cs === 'libreta' && !as) paginaLibreta();
  else if (cs === 'retos') paginaRetos(as);
  else if (cs === 'clase') paginaClase(as);
  else if (cs === 'fiestas' && !as && Nube.isAdmin()) paginaFiestas();
  else if (cs === 'deseos' && typeof paginaDeseos !== 'undefined' && (hayBuzon() || Nube.isAdmin())) paginaDeseos(as);
  else if (cs === 'deseos' && Nube.isAdmin()) { // fuera de Navidad, las cartas siguen ahí para los profes
    const aqui = location.hash;
    $app.innerHTML = '<p class="pista">⏳ Abriendo el buzón…</p>';
    cargarNavidad().then(() => { if (location.hash === aqui) { if (typeof paginaDeseos !== 'undefined') paginaDeseos(as); else toast('No se ha podido abrir el buzón. Revisa la conexión y recarga la página.', true); } });
  }
  else if (cs === 'deseos') { marco({ titulo: 'El buzón de los deseos', color: '#e03131' }); migas([['El buzón de los deseos']]); $app.innerHTML = '<div class="vacio"><span>📪</span><p>El buzón de los deseos se abre el 1 de diciembre y se cierra el 7 de enero.</p></div>'; }
  else if (cs === 'repaso' && repasos().some((r) => r.id === as)) paginaRepaso(repasos().find((r) => r.id === as));
  else if (a) paginaAsignatura(c, a);
  else if (c && !as) paginaCurso(c);
  else if (!cs) portada();
  else noEncontrado();
  if (paginaPintada !== clave) window.scrollTo(0, 0);
  paginaPintada = clave;
  animarEntrada();
  esconderPanda(!cs ? 'portada' : a ? 'asignatura' : c && !as ? 'curso' : '');
  if (!cs && typeof nvVigilarLuz !== 'undefined') nvVigilarLuz();
  mirarLogros();
}
window.addEventListener('hashchange', () => ruta(false));

function aplicarCole() {
  document.querySelector('.logo').textContent = '🎒 ' + COLE.titulo;
  document.querySelector('.arcoiris').innerHTML = COLE.cursos.map((c) => `<i style="background:${c.color}"></i>`).join('');
  try { aplicarFiesta(); } catch (e) { console.error(e); } // el decorado nunca puede impedir que se vea la web
  pintarPie();
}

// Si algo falla al arrancar (por ejemplo, archivos viejos guardados en el navegador), se descarga todo de nuevo una vez
async function repararWeb(error) {
  console.error(error);
  let ya = true;
  try { ya = Date.now() - +(sessionStorage.getItem('cole-reparada') || 0) < 60000; sessionStorage.setItem('cole-reparada', Date.now()); } catch { /* modo privado */ }
  if (!ya) {
    const archivos = [...document.querySelectorAll('script[src], link[rel=stylesheet][href^="cole"]')].map((x) => x.src || x.href).filter((u) => u.startsWith(location.origin));
    await Promise.race([Promise.all([location.href.split('#')[0], ...archivos].map((u) => fetch(u, { cache: 'reload' }).catch(() => {}))), new Promise((r) => setTimeout(r, 8000))]);
    location.reload();
    return;
  }
  $app.innerHTML = '<div class="vacio"><span>🛠️</span><p>La web no se ha cargado bien.</p><p><button class="boton principal" type="button" id="recargar">🔄 Volver a intentarlo</button></p></div>';
  document.getElementById('recargar').onclick = () => { try { sessionStorage.removeItem('cole-reparada'); } catch { /* nada */ } location.reload(); };
}

(async function inicio() {
  if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
  conexion();
  try {
    COLE = await Nube.publico('cole.json');
    const [mt, rv] = await Promise.all([Nube.publico('materiales.json'), Nube.publico('revision.json').catch(() => null)]);
    LISTA = mt.materiales || []; REVISION = rv || { items: {} };
  } catch {
    $app.innerHTML = '<div class="vacio"><span>📡</span><p>No se ha podido cargar la web. Revisa la conexión y recarga la página.</p></div>';
    return;
  }
  const [av, ex, inf] = await Promise.all(['avisos.json', 'examenes.json', 'info.json'].map((f) => Nube.publico(f).catch(() => ({}))));
  AVISOS = av.avisos || []; EXAMENES = ex.examenes || []; INFO = inf.info || [];
  try { await prepararFiesta(); await prepararDibujos(); } catch (e) { console.error(e); }
  aplicarCole();
  pintarBarraProfe();
  if (Nube.isAdmin()) {
    if (/^#?\/?$/.test(location.hash)) ruta(); // se ve ya lo publicado mientras llega lo último de GitHub
    const zona = cargarZona().catch((e) => toast(e.message, true)); // a la vez que los datos
    try { await cargarFresco(); aplicarCole(); }
    catch (e) { if (e.status === 401) { Nube.logout(); pintarBarraProfe(); pintarPie(); } }
    await zona;
  } else if (!location.hash) {
    // Al abrir la web, directo a tu curso. «Mi cole» y «Otro curso» llevan siempre a la portada (#/)
    const mio = COLE.cursos.find((c) => c.slug === pref.get('mi-curso', ''));
    if (mio) history.replaceState(null, '', `#/${mio.slug}`);
  }
  ruta();
  if (typeof nvEscenaDelDia !== 'undefined' && !location.hash.startsWith('#/ver')) nvEscenaDelDia();
  if (typeof epEscenaDelDia !== 'undefined' && !location.hash.startsWith('#/ver')) epEscenaDelDia();
  if (typeof nvCartaBuho !== 'undefined') nvCartaBuho({ forzar: /[?&]carta\b/.test(location.search) });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const habia = !!navigator.serviceWorker.controller;
    // El único ayudante de la web es sw.js: si una página subida hubiera dejado otro, se quita
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => { if (r.scope !== Nube.config.base) r.unregister(); })).catch(() => {});
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // La web no se recarga sola: al volver a la pestaña se mira si hay una versión nueva
      const mirar = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', mirar);
      setInterval(mirar, 10 * 60 * 1000);
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (habia) toast('✨ Hay una versión nueva de la web.', false, { texto: '🔄 Recargar', fn: () => location.reload() });
    });
  }
})().catch(repararWeb);
