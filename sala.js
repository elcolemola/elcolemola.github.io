// sala.js — Sala de profes: documentos PRIVADOS (en el repositorio privado «sala-de-profes»).
// Solo la ven los profes que han entrado. Cada profe cambia lo suyo; el profe principal, todo.
// Desde aquí se puede publicar un documento en la web pública.
let SALA = null;            // documentos de la sala (índice)
let salaPintada = 0;        // para no pintar una respuesta vieja si se ha cambiado de página
const salaFiltro = { ver: 'todo', texto: '', orden: 'recientes' };

const MIME = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg',
  txt: 'text/plain;charset=utf-8', md: 'text/plain;charset=utf-8', csv: 'text/plain;charset=utf-8', html: 'text/html;charset=utf-8', htm: 'text/html;charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
const MAX_SALA = 25 * 1024 * 1024;
const extDoc = (d) => (d.archivo || '').includes('.') ? d.archivo.split('.').pop().toLowerCase() : '';
const tipoDoc = (d) => (d.pizarra ? { tipo: 'Pizarra', icono: '🖍️' } : tipoDe({ ruta: d.archivo || 'x' }));
const puedeDoc = (d) => esJefe() || (!!yo() && d.autor === yo().id);
const fmtTam = (n = 0) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const limpiarNombre = (n) => String(n).normalize('NFC').replace(/[\\/:*?"<>|#%\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) || 'documento';
const esPrivado = (nombre) => /^[_.]/.test(nombre);
const carpetasSala = () => [...new Set((SALA || []).map((d) => d.carpeta).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const ahoraISO = () => new Date().toISOString();

// ---------- Página ----------
async function paginaSala() {
  if (!Nube.isAdmin()) { noEncontrado(); return; }
  const turno = ++salaPintada;
  marco({ titulo: 'Sala de profes', color: '#9b5de5' });
  migas([['🗄️ Sala de profes']]);
  $app.innerHTML = `<header class="cabecera" style="--c:#9b5de5"><span class="emoji grande">🗄️</span>
      <div class="cab-texto"><p class="antetitulo">🔒 Solo la ven los profes</p><h1>Sala de profes</h1><p class="cuenta" id="sala-cuenta">Abriendo…</p></div>
      <a class="boton peque" href="#/pizarra">🖍️ Pizarra</a></header>
    <div id="sala-cuerpo"><div class="vacio"><span class="girar">⏳</span><p>Abriendo la sala…</p></div></div>`;
  let estado;
  try { estado = await run(() => Nube.sala.estado()); }
  catch (e) { if (turno === salaPintada) salaError(e.message); return; }
  if (turno !== salaPintada) return;
  if (estado !== 'ok') { pintarSinAcceso(estado); return; }
  try { SALA = await run(() => Nube.sala.indice()); }
  catch (e) { if (turno === salaPintada) salaError(e.message); return; }
  if (turno === salaPintada) pintarSala();
}
function salaError(msg) {
  document.getElementById('sala-cuenta').textContent = '';
  document.getElementById('sala-cuerpo').innerHTML = `<div class="vacio"><span>📡</span><p>${esc(msg)}</p><p><button class="boton principal" type="button" data-sala-reintentar>🔄 Volver a intentarlo</button></p></div>`;
}
function pintarSinAcceso(estado) {
  const C = Nube.config;
  document.getElementById('sala-cuenta').textContent = '';
  const crear = `https://github.com/organizations/${encodeURIComponent(C.owner)}/repositories/new?name=${encodeURIComponent(C.sala)}&visibility=private&description=${encodeURIComponent('Documentos y pizarras privados de los profes')}`;
  document.getElementById('sala-cuerpo').innerHTML = esJefe()
    ? `<section class="panel guia">
        <h2>🔑 Falta abrir la sala</h2>
        <p>Los documentos de la sala se guardan en un sitio <b>privado</b> de GitHub, distinto de la web, para que no los vea nadie más. ${estado === 'sin-permiso' ? 'Tu llave puede verlo, pero no guardar en él.' : 'Tu llave todavía no tiene acceso a ese sitio.'}</p>
        <ol class="pasos">
          <li>Si aún no existe, <a href="${esc(crear)}" target="_blank" rel="noopener">crea el repositorio privado <b>${esc(C.sala)}</b> ↗</a>: comprueba que está marcado <b>Private</b> y pulsa <b>Create repository</b>.</li>
          <li>Abre <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">tus llaves de GitHub ↗</a>, entra en la tuya y pulsa <b>Edit</b>.</li>
          <li>En <b>Repository access</b>, añade <b>${esc(C.sala)}</b> (junto a la web) y comprueba que <b>Contents</b> está en <b>Read and write</b>. Guarda.</li>
          <li>Haz lo mismo con la llave de cada profe (las creaste tú).</li>
        </ol>
        <p><button class="boton principal" type="button" data-sala-reintentar>🔄 Ya está, volver a probar</button></p>
      </section>`
    : `<div class="vacio"><span>🔒</span><p>Tu llave todavía no tiene acceso a la sala de profes.</p><p class="pista">Pide al profe principal que añada la sala a tu llave en GitHub. Después, vuelve a entrar.</p>
        <p><button class="boton principal" type="button" data-sala-reintentar>🔄 Volver a probar</button></p></div>`;
}

function tarjetaDoc(d) {
  const { tipo, icono } = tipoDoc(d), id = esc(d.id), mio = puedeDoc(d), ext = extDoc(d);
  const editableTexto = !d.pizarra && TEXTO.includes(ext);
  return `<li class="doc" style="--a:${d.pizarra ? '#2ec27e' : colorTipo(tipo)}">
    <button class="doc-abrir" type="button" data-doc-abrir="${id}" title="Abrir">
      <span class="doc-ico" aria-hidden="true">${icono}</span>
      <span class="doc-texto"><b>${esc(d.nombre)}</b>
        <small>${esc(tipo)}${d.pizarra ? ` · ${d.paginas || 1} ${d.paginas > 1 ? 'páginas' : 'página'}` : ` · ${fmtTam(d.tam)}`}${d.carpeta ? ` · 📁 ${esc(d.carpeta)}` : ''} · ${esc(d.por || '¿?')} · ${fmtFecha(d.fecha)}</small>
        ${d.nota ? `<span class="doc-nota">${esc(d.nota)}</span>` : ''}</span>
    </button>
    <span class="doc-marcas">${d.publicado ? '<span class="marca web" title="Hay una copia publicada en la web">🌐 En la web</span>' : ''}${esPrivado(d.archivo || '') ? '<span class="marca" title="Empieza por «_»: no se puede publicar">🙈 Solo profes</span>' : ''}</span>
    <div class="mat-ops">
      ${d.pizarra ? `<a class="boton mini" href="#/pizarra/${id}">🖍️ ${mio ? 'Seguir' : 'Abrir'}</a>` : ''}
      <button class="boton mini" type="button" data-doc-bajar="${id}">⬇️ Descargar</button>
      ${mio && editableTexto ? `<button class="boton mini" type="button" data-doc-texto="${id}">📝 Editar</button>` : ''}
      ${mio ? `<button class="boton mini" type="button" data-doc-cambiar="${id}">✏️ Cambiar</button>` : ''}
      ${mio && !d.pizarra ? `<button class="boton mini" type="button" data-doc-version="${id}">🔄 Nueva versión</button>` : ''}
      ${mio ? `<button class="boton mini publicar" type="button" data-doc-publicar="${id}">🌐 Publicar</button>` : ''}
      ${mio ? `<button class="boton mini peligro" type="button" data-doc-borrar="${id}">🗑️ Borrar</button>` : ''}
    </div>
  </li>`;
}
const colorTipo = (t) => ({ PDF: '#ff6b6b', Imagen: '#f7c531', Presentación: '#ff9f43', Documento: '#3b8fe6', 'Hoja de cálculo': '#2ec27e', Vídeo: '#9b5de5', Audio: '#f15bb5' }[t] || '#8d99ae');

function pintarSala() {
  const docs = SALA || [], carpetas = carpetasSala(), f = salaFiltro;
  if (f.ver.startsWith('c:') && !carpetas.includes(f.ver.slice(2))) f.ver = 'todo';
  document.getElementById('sala-cuenta').textContent = docs.length === 1 ? '1 documento' : `${docs.length} documentos`;
  const chip = (v, t) => `<button type="button" class="chip${f.ver === v ? ' on' : ''}" data-sala-ver="${esc(v)}">${t}</button>`;
  document.getElementById('sala-cuerpo').innerHTML = `
    <section class="subir sala-subir" aria-label="Guardar documentos">
      <div class="drop">
        <p class="drop-titulo">📥 Guarda documentos en la sala</p>
        <p class="pista">Arrástralos aquí. Se quedan guardados solo para los profes, también los que empiezan por «_» (exámenes, soluciones…).</p>
        <div class="campo-linea">
          <label for="sala-carpeta">En la carpeta <span class="opc">(opcional)</span></label>
          <input id="sala-carpeta" list="sala-carpetas" autocomplete="off" value="${esc(f.ver.startsWith('c:') ? f.ver.slice(2) : '')}">
          <datalist id="sala-carpetas">${carpetas.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
        </div>
        <div class="acciones">
          <button class="boton principal" type="button" id="sala-elegir">📄 Elegir archivos</button>
          <button class="boton" type="button" id="sala-nota">📝 Nota nueva</button>
          <a class="boton" href="#/pizarra">🖍️ Pizarra nueva</a>
        </div>
        <input type="file" id="sala-archivos" multiple hidden>
        <div class="progreso" hidden><p class="progreso-texto"></p><div class="barra-p"><div></div></div></div>
      </div>
    </section>
    ${docs.length ? `<div class="herramientas">
      <div class="buscador mini"><span aria-hidden="true">🔎</span><input id="sala-buscar" type="search" placeholder="Buscar en la sala…" aria-label="Buscar en la sala" autocomplete="off" value="${esc(f.texto)}"></div>
      <div class="chips" role="group" aria-label="Qué ver">${chip('todo', 'Todo')}${chip('mios', 'Lo mío')}${docs.some((d) => d.pizarra) ? chip('pizarras', '🖍️ Pizarras') : ''}${carpetas.map((c) => chip('c:' + c, '📁 ' + esc(c))).join('')}</div>
      <label class="orden">Ordenar <select id="sala-orden"><option value="recientes"${f.orden === 'recientes' ? ' selected' : ''}>Lo más nuevo</option><option value="az"${f.orden === 'az' ? ' selected' : ''}>De la A a la Z</option><option value="carpetas"${f.orden === 'carpetas' ? ' selected' : ''}>Por carpetas</option></select></label>
    </div>` : ''}
    <div id="sala-lista"></div>`;
  pintarListaSala();
  activarSala();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-sala-reintentar]')) paginaSala(); });
let salaVisibles = [];
// Todos los profes pueden descargar cualquier documento de la sala (uno a uno o varios en un .zip)
function zipSala() {
  const items = salaVisibles.flatMap((d) => {
    const dir = d.carpeta ? `${d.carpeta}/` : '';
    if (d.pizarra) return Array.from({ length: d.paginas || 1 }, (_, i) => ({ nombre: `${dir}${limpiarNombre(d.nombre)}${d.paginas > 1 ? ` - ${i + 1}` : ''}.png`, obtener: () => Nube.sala.archivo(`pizarras/${d.id}/pagina-${i + 1}.png`) }));
    return [{ nombre: `${dir}${d.archivo}`, obtener: () => Nube.sala.archivo(d.ruta) }];
  });
  const f = salaFiltro.ver;
  descargarZip(`Sala de profes${f.startsWith('c:') ? ` - ${f.slice(2)}` : f === 'mios' ? ' - mis documentos' : f === 'pizarras' ? ' - pizarras' : ''}`, items);
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-sala-zip]')) zipSala(); });
function pintarListaSala() {
  const $l = document.getElementById('sala-lista');
  if (!$l) return;
  const f = salaFiltro, palabras = norm(f.texto.trim()).split(/\s+/).filter(Boolean);
  let docs = (SALA || []).filter((d) => (f.ver === 'mios' ? d.autor === yo()?.id : f.ver === 'pizarras' ? d.pizarra : f.ver.startsWith('c:') ? d.carpeta === f.ver.slice(2) : true)
    && palabras.every((p) => norm(`${d.nombre} ${d.carpeta || ''} ${d.nota || ''} ${d.por || ''}`).includes(p)));
  docs = docs.sort(f.orden === 'az' ? (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }) : (a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  if (!SALA.length) { $l.innerHTML = '<div class="vacio"><span>🗄️</span><p>La sala está vacía.</p></div>'; return; }
  if (!docs.length) { $l.innerHTML = '<div class="vacio"><span>🤷</span><p>No hay nada que coincida.</p></div>'; return; }
  salaVisibles = docs;
  const zip = docs.length > 1 ? `<p class="acciones izq zip-linea"><button class="boton peque" type="button" data-sala-zip>⬇️ Descargar ${docs.length === SALA.length ? 'todo' : `estos ${docs.length}`} en un .zip</button></p>` : '';
  if (f.orden === 'carpetas') {
    const grupos = docs.reduce((o, d) => ((o[d.carpeta || ''] = o[d.carpeta || ''] || []).push(d), o), {});
    $l.innerHTML = zip + Object.keys(grupos).sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b, 'es'))).map((k) => `<h2 class="seccion">${k ? '📁 ' + esc(k) : '🗂️ Sin carpeta'}</h2><ul class="docs">${grupos[k].map(tarjetaDoc).join('')}</ul>`).join('');
  } else $l.innerHTML = `${zip}<ul class="docs">${docs.map(tarjetaDoc).join('')}</ul>`;
  animarEntrada($l);
}
function activarSala() {
  const $in = document.getElementById('sala-archivos');
  document.getElementById('sala-elegir').onclick = () => $in.click();
  $in.onchange = () => { const fs = [...$in.files]; $in.value = ''; if (fs.length) guardarArchivosSala(fs); };
  document.getElementById('sala-nota').onclick = () => editarTextoSala(null);
  const $drop = document.querySelector('.sala-subir .drop');
  ['dragenter', 'dragover'].forEach((t) => $drop.addEventListener(t, (e) => { e.preventDefault(); $drop.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach((t) => $drop.addEventListener(t, () => $drop.classList.remove('encima')));
  $drop.addEventListener('drop', (e) => { e.preventDefault(); const fs = [...e.dataTransfer.files].filter((x) => x.size || x.type); if (fs.length) guardarArchivosSala(fs); });
  const $b = document.getElementById('sala-buscar');
  if ($b) $b.oninput = () => { salaFiltro.texto = $b.value; pintarListaSala(); };
  const $o = document.getElementById('sala-orden');
  if ($o) $o.onchange = () => { salaFiltro.orden = $o.value; pintarListaSala(); };
  document.querySelectorAll('[data-sala-ver]').forEach((b) => (b.onclick = () => {
    salaFiltro.ver = b.dataset.salaVer;
    document.querySelectorAll('[data-sala-ver]').forEach((x) => x.classList.toggle('on', x === b));
    const $c = document.getElementById('sala-carpeta');
    if ($c) $c.value = salaFiltro.ver.startsWith('c:') ? salaFiltro.ver.slice(2) : '';
    pintarListaSala();
  }));
}

// ---------- Guardar ----------
async function cambiarSala(message, fn, opciones = {}) {
  SALA = await run(() => Nube.sala.guardar({ message, fn, ...opciones }));
  if (location.hash.startsWith('#/sala')) pintarSala();
  return SALA;
}
async function guardarArchivosSala(archivos) {
  const grandes = archivos.filter((f) => f.size > MAX_SALA);
  if (grandes.length) return toast(`«${grandes[0].name}» pesa más de 25 MB. Hazlo más pequeño para guardarlo.`, true);
  const carpeta = (document.getElementById('sala-carpeta')?.value || '').trim().slice(0, 60);
  const $p = document.querySelector('.sala-subir .progreso'), $t = $p?.querySelector('.progreso-texto'), $bar = $p?.querySelector('.barra-p > div');
  if ($p) { $p.hidden = false; $t.textContent = 'Preparando…'; $bar.style.width = '0'; }
  document.querySelectorAll('.sala-subir button').forEach((b) => (b.disabled = true));
  try {
    const nuevos = [], files = [];
    for (const f of archivos) {
      const id = crypto.randomUUID().slice(0, 8), archivo = limpiarNombre(f.name), ruta = `docs/${id}/${archivo}`;
      files.push({ path: ruta, bytes: new Uint8Array(await f.arrayBuffer()) });
      nuevos.push({ id, nombre: archivo, archivo, ruta, carpeta, tam: f.size, autor: yo().id, por: yo().nombre, creado: ahoraISO(), fecha: ahoraISO() });
    }
    await cambiarSala(nuevos.length === 1 ? `Guarda «${nuevos[0].nombre}»` : `Guarda ${nuevos.length} documentos`, (l) => [...l, ...nuevos], {
      files, onProgress: (n, t) => { if ($t) { $t.textContent = `Guardando ${n} de ${t}…`; $bar.style.width = `${Math.round((n / t) * 100)}%`; } },
    });
    toast(nuevos.length === 1 ? `🗄️ Guardado «${nuevos[0].nombre}» en la sala.` : `🗄️ Guardados ${nuevos.length} documentos en la sala.`);
  } catch (e) {
    toast(e.message, true);
    if ($p) $p.hidden = true;
    document.querySelectorAll('.sala-subir button').forEach((b) => (b.disabled = false));
  }
}

// ---------- Abrir / descargar ----------
async function bytesDoc(d, ruta = d.ruta) {
  toast('Abriendo…');
  return run(() => Nube.sala.archivo(ruta));
}
const blobDoc = (bytes, nombre) => new Blob([bytes], { type: MIME[(nombre.split('.').pop() || '').toLowerCase()] || 'application/octet-stream' });
function bajarBlob(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function descargarDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d) return;
  try {
    if (d.pizarra) {
      for (let i = 1; i <= (d.paginas || 1); i++) bajarBlob(blobDoc(await bytesDoc(d, `pizarras/${d.id}/pagina-${i}.png`), 'x.png'), `${limpiarNombre(d.nombre)}${d.paginas > 1 ? ` - ${i}` : ''}.png`);
    } else bajarBlob(blobDoc(await bytesDoc(d), d.archivo), d.archivo);
  } catch (e) { toast(e.message, true); }
}
// Ventana para ver un documento privado (sin salir de la web)
const $vista = (() => {
  const dlg = document.createElement('dialog');
  dlg.className = 'visor vista-sala';
  dlg.innerHTML = `<div class="visor-barra"><div class="visor-info"><span class="visor-ico" id="vista-ico"></span><div><p class="visor-titulo" id="vista-titulo"></p><p class="visor-sub" id="vista-sub"></p></div></div>
    <div class="visor-botones"><button class="boton peque" type="button" id="vista-bajar">⬇️<span class="et"> Descargar</span></button>
    <button class="boton peque cerrar" type="button" id="vista-cerrar" aria-label="Cerrar">✕</button></div></div>
    <div class="visor-cuerpo" id="vista-cuerpo"></div>`;
  document.body.append(dlg);
  const cerrar = () => { dlg.close(); const u = dlg.dataset.url; if (u) URL.revokeObjectURL(u); dlg.dataset.url = ''; document.getElementById('vista-cuerpo').innerHTML = ''; document.body.classList.remove('con-visor'); };
  dlg.querySelector('#vista-cerrar').onclick = cerrar;
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  return dlg;
})();
async function abrirDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d) return;
  if (d.pizarra) { location.hash = `#/pizarra/${d.id}`; return; }
  const { tipo, icono } = tipoDoc(d), ext = extDoc(d);
  let bytes;
  try { bytes = await bytesDoc(d); } catch (e) { toast(e.message, true); return; }
  const blob = blobDoc(bytes, d.archivo), url = URL.createObjectURL(blob);
  $vista.dataset.url = url;
  document.getElementById('vista-ico').textContent = icono;
  document.getElementById('vista-titulo').textContent = d.nombre;
  document.getElementById('vista-sub').textContent = `🔒 Sala de profes · ${tipo} · ${fmtTam(d.tam)}${d.carpeta ? ` · ${d.carpeta}` : ''}`;
  document.getElementById('vista-bajar').onclick = () => bajarBlob(blob, d.archivo);
  const $c = document.getElementById('vista-cuerpo');
  const tarjeta = (txt) => `<div class="visor-aviso"><span class="visor-grande">${icono}</span><p><b>${esc(d.nombre)}</b></p><p class="pista">${txt}</p>
    <p class="acciones"><button class="boton principal" type="button" id="vista-bajar2">⬇️ Descargar</button>${tipo === 'PDF' ? `<a class="boton" href="${url}" target="_blank" rel="noopener">↗ Abrir</a>` : ''}</p></div>`;
  if (tipo === 'PDF') $c.innerHTML = tactil() ? tarjeta('En tablets y móviles los PDF se ven mejor en su propia ventana.') : `<iframe src="${url}#view=FitH" title="${esc(d.nombre)}"></iframe>`;
  else if (tipo === 'Imagen' && ext !== 'heic') $c.innerHTML = `<div class="visor-img"><img src="${url}" alt="${esc(d.nombre)}"></div>`;
  else if (tipo === 'Vídeo') $c.innerHTML = `<video src="${url}" controls playsinline></video>`;
  else if (tipo === 'Audio') $c.innerHTML = `<div class="visor-aviso"><span class="visor-grande bailar">🎵</span><p><b>${esc(d.nombre)}</b></p><audio src="${url}" controls></audio></div>`;
  else if (tipo === 'Juego') $c.innerHTML = `<iframe src="${url}" sandbox="allow-scripts allow-forms allow-popups" title="${esc(d.nombre)}"></iframe>`; // sin acceso a la sesión del profe
  else if (TEXTO.includes(ext)) $c.innerHTML = `<div class="visor-texto"><pre>${esc(new TextDecoder().decode(bytes).slice(0, 300000))}</pre></div>`;
  else $c.innerHTML = tarjeta(OFFICE.includes(ext) ? 'Los documentos de Word, Excel y PowerPoint de la sala no se pueden ver aquí porque son privados. Descárgalo para abrirlo.' : 'Este tipo de archivo no se puede ver aquí. Descárgalo para abrirlo.');
  document.getElementById('vista-bajar2')?.addEventListener('click', () => bajarBlob(blob, d.archivo));
  const img = $c.querySelector('.visor-img');
  if (img) img.onclick = () => img.classList.toggle('zoom');
  $vista.style.setProperty('--m', colorTipo(tipo));
  if (!$vista.open) $vista.showModal();
  document.body.classList.add('con-visor');
}

// ---------- Cambiar ----------
async function cambiarDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d || !puedeDoc(d)) return;
  const ext = d.pizarra ? '' : extDoc(d);
  const r = await dialogo({
    title: '✏️ Cambiar documento',
    fields: [
      { name: 'nombre', label: d.pizarra ? 'Nombre' : 'Nombre del archivo', value: d.nombre },
      { name: 'carpeta', label: 'Carpeta', value: d.carpeta || '', optional: true, list: carpetasSala() },
      { name: 'nota', label: 'Nota para los profes', type: 'textarea', value: d.nota || '', optional: true },
    ],
    ok: 'Guardar', ancho: true,
    validate: (v) => (!v.nombre.trim() ? 'Escribe un nombre.' : ''),
  });
  if (!r) return;
  let nombre = limpiarNombre(r.nombre);
  if (ext && !nombre.toLowerCase().endsWith('.' + ext)) nombre += '.' + ext; // que no pierda la extensión
  const cambios = { nombre, carpeta: r.carpeta.trim().slice(0, 60), nota: (r.nota || '').slice(0, 500), fecha: ahoraISO() };
  try {
    if (!d.pizarra && nombre !== d.archivo) {
      // Renombrar el archivo: el mismo contenido en la ruta nueva
      const [e] = await run(() => Nube.entradas(d.ruta, Nube.sala.nombre));
      if (!e) throw new Error('No se encuentra el archivo en la sala. Recarga la página.');
      const ruta = `docs/${d.id}/${nombre}`;
      await cambiarSala(`Cambia «${d.nombre}» a «${nombre}»`, (l) => l.map((x) => (x.id === id ? { ...x, ...cambios, archivo: nombre, ruta } : x)), { files: [{ path: ruta, sha: e.sha }], remove: [d.ruta] });
    } else await cambiarSala(`Cambia «${d.nombre}»`, (l) => l.map((x) => (x.id === id ? { ...x, ...cambios } : x)));
    toast('Cambiado.');
  } catch (e) { toast(e.message, true); }
}
function nuevaVersionDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d || !puedeDoc(d) || d.pizarra) return;
  const $in = Object.assign(document.createElement('input'), { type: 'file' });
  $in.onchange = async () => {
    const f = $in.files[0];
    if (!f) return;
    if (f.size > MAX_SALA) return toast(`«${f.name}» pesa más de 25 MB.`, true);
    const archivo = limpiarNombre(f.name), ruta = `docs/${d.id}/${archivo}`;
    try {
      await cambiarSala(`Nueva versión de «${d.nombre}»`, (l) => l.map((x) => (x.id === id ? { ...x, nombre: x.nombre === x.archivo ? archivo : x.nombre, archivo, ruta, tam: f.size, fecha: ahoraISO() } : x)),
        { files: [{ path: ruta, bytes: new Uint8Array(await f.arrayBuffer()) }], remove: ruta === d.ruta ? [] : [d.ruta] });
      toast('🔄 Versión nueva guardada. La anterior queda en el historial de GitHub.');
    } catch (e) { toast(e.message, true); }
  };
  $in.click();
}
// Notas de texto: crear o editar
async function editarTextoSala(id) {
  const d = id && SALA?.find((x) => x.id === id);
  if (id && (!d || !puedeDoc(d))) return;
  let texto = '';
  if (d) { try { texto = new TextDecoder().decode(await bytesDoc(d)); } catch (e) { toast(e.message, true); return; } }
  const r = await dialogo({
    title: d ? `📝 ${d.nombre}` : '📝 Nota nueva',
    fields: [
      ...(d ? [] : [{ name: 'nombre', label: 'Nombre' }, { name: 'carpeta', label: 'Carpeta', optional: true, value: document.getElementById('sala-carpeta')?.value || '', list: carpetasSala() }]),
      { name: 'texto', label: 'Texto', type: 'textarea', value: texto, optional: true },
    ],
    ok: 'Guardar', ancho: true,
    validate: (v) => (!d && !v.nombre.trim() ? 'Ponle un nombre.' : (v.texto || '').length > 500000 ? 'Es demasiado largo.' : ''),
  });
  if (!r) return;
  const bytes = new TextEncoder().encode(r.texto || '');
  try {
    if (d) {
      await cambiarSala(`Edita «${d.nombre}»`, (l) => l.map((x) => (x.id === id ? { ...x, tam: bytes.length, fecha: ahoraISO() } : x)), { files: [{ path: d.ruta, bytes }] });
    } else {
      const nid = crypto.randomUUID().slice(0, 8);
      let archivo = limpiarNombre(r.nombre);
      if (!/\.(txt|md)$/i.test(archivo)) archivo += '.txt';
      const ruta = `docs/${nid}/${archivo}`;
      await cambiarSala(`Nota nueva «${archivo}»`, (l) => [...l, { id: nid, nombre: archivo, archivo, ruta, carpeta: (r.carpeta || '').trim().slice(0, 60), tam: bytes.length, autor: yo().id, por: yo().nombre, creado: ahoraISO(), fecha: ahoraISO() }], { files: [{ path: ruta, bytes }] });
    }
    toast('📝 Guardado.');
  } catch (e) { toast(e.message, true); }
}
async function borrarDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d || !puedeDoc(d)) return;
  if (!(await dialogo({ title: '¿Borrar de la sala?', html: `Se borrará <b>${esc(d.nombre)}</b>. Justo después podrás pulsar <b>Deshacer</b>.${d.publicado ? '<br><small>La copia publicada en la web no se borra.</small>' : ''}`, ok: 'Borrar', danger: true }))) return;
  const dir = d.pizarra ? `pizarras/${d.id}/` : `docs/${d.id}/`;
  try {
    const guardados = await run(() => Nube.entradas(dir, Nube.sala.nombre));
    await cambiarSala(`Borra «${d.nombre}»`, (l) => l.filter((x) => x.id !== id), { remove: [dir] });
    toast('Borrado.', false, { texto: '↩️ Deshacer', fn: () => cambiarSala(`Recupera «${d.nombre}»`, (l) => [...l, d], { files: guardados }).then(() => toast('Recuperado.')).catch((e) => toast(e.message, true)) });
  } catch (e) { toast(e.message, true); }
}

// ---------- Publicar en la web ----------
async function publicarDoc(id) {
  const d = SALA?.find((x) => x.id === id);
  if (!d || !puedeDoc(d)) return;
  if (!tengoMaterias()) return toast(SIN_MATERIA, true);
  if (esPrivado(d.archivo || '') || esPrivado(d.nombre)) return toast('Este documento empieza por «_», así que es solo para profes (exámenes, soluciones…) y no se publica. Si de verdad quieres publicarlo, cámbiale antes el nombre.', true);
  const conAsig = COLE.asignaturas.map((a) => [a.slug, `${a.icono} ${a.carpeta}`]);
  const r = await dialogo({
    title: '🌐 Publicar en la web',
    html: `Se pondrá una <b>copia</b> de <b>${esc(d.nombre)}</b> en la web, donde la verá todo el mundo. El original sigue en la sala.${revisar() && !esJefe() ? '<br><small>El profe principal la revisará antes de que se vea.</small>' : ''}`,
    fields: [
      { name: 'titulo', label: 'Nombre que se verá', value: d.pizarra ? d.nombre : sinExt(d.nombre) },
      { name: 'curso', label: 'Curso', type: 'select', value: pref.get('ultimo-curso-pub', COLE.cursos[0]?.slug), options: cursos().filter((c) => puedeCurso(c.slug)).map((c) => [c.slug, nombreCurso(c)]) },
      { name: 'asig', label: 'Asignatura', type: 'select', value: '', options: [['', '— Otros materiales del curso —'], ...conAsig], optional: true },
      { name: 'grupo', label: 'Dentro de la carpeta', optional: true, value: d.carpeta || '' },
    ],
    ok: 'Publicar', ancho: true,
    validate: (v) => {
      if (!v.titulo.trim()) return 'Escribe el nombre.';
      const c = curso(v.curso);
      if (v.asig && c && !c.comun && !asignaturasDe(c).some((a) => a.slug === v.asig)) return `${asignatura(v.asig)?.carpeta || 'Esa asignatura'} no está en ${nombreCurso(c)}.`;
      if (!puedeEn(v.curso, v.asig)) return SIN_MATERIA;
      return '';
    },
  });
  if (!r) return;
  pref.set('ultimo-curso-pub', r.curso);
  const c = curso(r.curso), a = r.asig && asignatura(r.asig), grupo = r.grupo.trim().slice(0, 80);
  const dir = [`archivos/${c.slug}/${a ? a.slug : 'general'}`, ...grupo.split(/\s*›\s*/).filter(Boolean).map(slug)].join('/');
  const extra = { autor: yo().id, por: yo().nombre, ...(revisar() && !esJefe() ? { pendiente: true } : {}) };
  try {
    const paginas = d.pizarra ? d.paginas || 1 : 1;
    const files = [], nuevos = [];
    for (let i = 1; i <= paginas; i++) {
      const origen = d.pizarra ? `pizarras/${d.id}/pagina-${i}.png` : d.ruta;
      const nombreArch = d.pizarra ? `${slug(r.titulo)}${paginas > 1 ? `-${i}` : ''}.png` : d.archivo;
      const ruta = `${dir}/${nombreArch}`;
      const ajeno = LISTA.find((x) => x.ruta === ruta && !puede(x));
      if (ajeno) throw new Error(`En ese sitio ya hay un material de otro profe con el mismo nombre («${ajeno.titulo}»). Elige otra carpeta.`);
      files.push({ path: ruta, bytes: await bytesDoc(d, origen) });
      nuevos.push({ curso: c.slug, asig: a ? a.slug : '', grupo, titulo: `${r.titulo.trim().slice(0, 120)}${paginas > 1 ? ` (${i})` : ''}`, ruta, fecha: ahoraISO(), tam: files.at(-1).bytes.length, ...extra });
    }
    toast('Publicando…');
    const ids = [];
    LISTA = await run(() => Nube.commit({
      files, message: `${a ? a.carpeta : 'Otros'} (${nombreCurso(c)}): publica «${r.titulo}» desde la sala de profes`,
      listaFn: (l) => {
        for (const n of nuevos) {
          const i = l.findIndex((m) => m.ruta === n.ruta);
          if (i >= 0) { l[i] = { ...l[i], ...n, id: l[i].id }; ids.push(l[i].id); }
          else { const nid = crypto.randomUUID().slice(0, 8); l.push({ id: nid, ...n }); ids.push(nid); }
        }
        return l;
      },
    }));
    vigilarPublicacion();
    await cambiarSala(`Marca «${d.nombre}» como publicado`, (l) => l.map((x) => (x.id === id ? { ...x, publicado: { ids, curso: c.slug, asig: a ? a.slug : '', fecha: ahoraISO() } } : x)));
    toast(extra.pendiente ? '🌐 Enviado. Se verá en la web cuando lo apruebe el profe principal.' : `🌐 ¡Publicado en ${a ? a.carpeta : nombreCurso(c)}!`, false, { texto: 'Ver', fn: () => { location.hash = `#/ver/${ids[0]}`; } });
    confeti();
  } catch (e) { toast(e.message, true); }
}

// ---------- Clics de la sala ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-doc-abrir],[data-doc-bajar],[data-doc-texto],[data-doc-cambiar],[data-doc-version],[data-doc-publicar],[data-doc-borrar]');
  if (!b) return;
  const ds = b.dataset;
  if (ds.docAbrir) abrirDoc(ds.docAbrir);
  else if (ds.docBajar) descargarDoc(ds.docBajar);
  else if (ds.docTexto) editarTextoSala(ds.docTexto);
  else if (ds.docCambiar) cambiarDoc(ds.docCambiar);
  else if (ds.docVersion) nuevaVersionDoc(ds.docVersion);
  else if (ds.docPublicar) publicarDoc(ds.docPublicar);
  else if (ds.docBorrar) borrarDoc(ds.docBorrar);
});
