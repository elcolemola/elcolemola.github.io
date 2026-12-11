// profe.js — Zona del profe: portada de herramientas, utilidades comunes, agenda, tablón de profes y reservas.
// Todo es solo para profes. Lo que se guarda va a la sala de profes (repositorio PRIVADO), nunca a la web pública.
let zpTurno = 0;          // para no pintar una respuesta vieja si se ha cambiado de página
let zpEstado = null;      // estado de la sala (se pregunta una vez)

// ---------- Utilidades comunes ----------
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const FRANJAS_DEF = [['09:00', '09:45'], ['09:45', '10:30'], ['10:30', '11:15'], ['11:15', '11:45', true], ['11:45', '12:30'], ['12:30', '13:15'], ['13:15', '14:00']]
  .map(([ini, fin, recreo]) => ({ ini, fin, ...(recreo ? { recreo: true } : {}) }));
const nuevoId = () => crypto.randomUUID().slice(0, 8);
const puedeZP = (x) => esJefe() || (!!yo() && x.autor === yo().id);
const firma = () => ({ autor: yo().id, por: yo().nombre });
const fechaISO = (d) => d.toLocaleDateString('sv');
function lunesDe(d = new Date()) { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return fechaISO(x); }
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return fechaISO(d); };
const fmtCorto = (iso) => new Date(iso + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const textoSemana = (l) => `Semana del ${fmtCorto(l)} al ${fmtCorto(sumarDias(l, 4))}`;
const opCursos = (vacio) => [...(vacio ? [['', vacio]] : []), ...COLE.cursos.map((c) => [c.slug, nombreCurso(c)])];
const opAsigs = (vacio) => [...(vacio ? [['', vacio]] : []), ...COLE.asignaturas.map((a) => [a.slug, `${a.icono} ${a.carpeta}`])];
const nomCurso = (s) => { const c = s && curso(s); return c ? nombreCurso(c) : ''; };
const nomAsig = (s) => (s && asignatura(s)?.carpeta) || '';
const hace = (t) => {
  const m = Math.round((Date.now() - new Date(t)) / 60000);
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : fmtFecha(t);
};
const cuandoDia = (iso) => (iso === hoy() ? 'Hoy' : iso === sumarDias(hoy(), 1) ? 'Mañana' : new Date(iso + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
const barajar = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const azar = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// ---------- Portada de la zona del profe ----------
const ZONA = [
  ['📚 Preparar clases', [
    ['agenda', '🗓️', 'Mi agenda', 'Tu horario y qué das en cada clase. Solo en este dispositivo', '#3b8fe6'],
    ['programaciones', '📘', 'Programaciones', 'Situaciones de aprendizaje con el currículo de Asturias', '#118ab2'],
    ['actividades', '🧩', 'Banco de actividades', 'Actividades que compartís los profes', '#06a77d']]],
  ['🖨️ Crear materiales', [
    ['claude', '✳️', 'Crear con Claude', 'Abre Claude y sube lo que crea a tus materias', '#d97757'],
    ['ia', '✨', 'Asistente IA', 'Fichas, exámenes, rúbricas, lecturas y más con IA gratis', '#7c3aed'],
    ['fichas', '🖨️', 'Generador de fichas', 'Cuentas, problemas, sopas de letras, crucigramas…', '#ef476f'],
    ['preguntas', '📝', 'Generador de exámenes', 'Banco de preguntas, versiones A y B y solucionario', '#f3722c'],
    ['rubricas', '📏', 'Rúbricas y listas de cotejo', 'A partir de los criterios de evaluación', '#e9a800']]],
  ['🏫 En el aula', [
    ['cuaderno', '📒', 'Cuaderno del profe', 'Notas, asistencia, diario, fichas, estadísticas, plano e informes. Solo en este dispositivo', '#d35400'],
    ['aula', '⏱️', 'Herramientas de clase', 'Temporizador, semáforo de ruido, ruleta, grupos, dados', '#9b5de5'],
    ['pizarra', '🖍️', 'Pizarra', 'Para escribir y proyectar', '#24553f']]],
  ['🤝 Coordinación', [
    ['tablon-profes', '📋', 'Tablón de profes', 'Mensajes, guardias, sustituciones y reuniones', '#f15bb5'],
    ['reservas', '🏫', 'Reservas', 'Aulas, material y espacios del cole', '#00a6d6'],
    ['plantillas', '🗂️', 'Plantillas', 'Actas, comunicados, autorizaciones…', '#6c757d'],
    ['sala', '🗄️', 'Sala de profes', 'Documentos comunes de los profes', '#7b4fd1']]],
];
const ZP_INFO = Object.fromEntries(ZONA.flatMap(([, l]) => l.map(([k, emoji, titulo, desc, color]) => [k, { emoji, titulo, desc, color }])));
ZP_INFO.profe = { emoji: '🧰', titulo: 'Zona del profe', desc: 'Herramientas para preparar, crear materiales y organizarse', color: '#ef476f' };

async function paginaProfe() {
  await paginaZP('profe', { sala: false, pintar: async ($c, vigente) => {
    $c.innerHTML = `<section class="panel zp-hoy" id="zp-hoy" hidden></section>
      ${ZONA.map(([g, l]) => `<h2 class="seccion">${g}</h2><ul class="asignaturas zp-herr">${l.map(([k, e, t, d, c], i) => `<li><a href="#/${k}" style="--a:${c};--r:${(i % 2 ? 1 : -1) * 0.8}deg">
        <span class="emoji">${e}</span><strong>${esc(t)}</strong><small>${esc(d)}</small></a></li>`).join('')}</ul>`).join('')}`;
    // Resumen de hoy: tu agenda (en este dispositivo) y, si la sala está abierta, el tablón y las reservas
    try {
      try { if (zpEstado !== 'ok') zpEstado = await Nube.sala.estado(); } catch { /* sin sala */ }
      if (!vigente()) return;
      const r = zpEstado === 'ok' ? await Nube.sala.varios({ 'tablon-profes.json': { lista: [] }, 'reservas.json': { reservas: [], espacios: [] } }).catch(() => null) : null;
      if (!vigente()) return;
      const ag = agLeer(), dia = (new Date().getDay() + 6) % 7, franjas = ag.franjas || FRANJAS_DEF;
      const clases = dia < 5 ? franjas.map((f, j) => [f, (ag.horario || {})[`${dia}-${j}`], ((ag.semanas || {})[lunesDe()] || {})[`${dia}-${j}`]]).filter(([f, h]) => !f.recreo && h) : [];
      const avisos = r ? (r['tablon-profes.json'].lista || []).filter((m) => m.fecha === hoy()) : [];
      const res = r ? (r['reservas.json'].reservas || []).filter((x) => x.fecha === hoy() && x.autor === yo().id) : [];
      const esp = (id) => (r?.['reservas.json'].espacios || []).find((e) => e.id === id);
      const $h = document.getElementById('zp-hoy');
      $h.hidden = false;
      $h.innerHTML = `<h2>☀️ Hoy, ${esc(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
        <div class="zp-hoy-col">
          <div><h3>🗓️ Tus clases</h3>${clases.length ? `<ul class="zp-mini">${clases.map(([f, h, p]) => `<li><b>${esc(f.ini)}</b> ${esc([nomAsig(h.asig), nomCurso(h.curso), h.texto].filter(Boolean).join(' · ') || 'Clase')}${p?.plan ? `<small>${esc(p.plan)}</small>` : ''}</li>`).join('')}</ul>` : `<p class="pista">${dia < 5 ? 'No tienes clases apuntadas hoy.' : 'Hoy no hay clase.'} <a href="#/agenda">Abrir la agenda</a></p>`}</div>
          ${r ? `<div><h3>📋 En el tablón para hoy</h3>${avisos.length ? `<ul class="zp-mini">${avisos.map((m) => `<li>${TB_TIPOS[m.tipo]?.[0] || '💬'} ${esc(m.texto.slice(0, 120))}<small>${esc(m.por || '')}</small></li>`).join('')}</ul>` : '<p class="pista">Nada para hoy. <a href="#/tablon-profes">Ver el tablón</a></p>'}</div>
          <div><h3>🏫 Tus reservas de hoy</h3>${res.length ? `<ul class="zp-mini">${res.map((x) => `<li>${esc(esp(x.espacio)?.emoji || '🏫')} ${esc(esp(x.espacio)?.nombre || 'Espacio')} · ${esc((r['reservas.json'].franjas || FRANJAS_DEF)[x.franja]?.ini || '')}</li>`).join('')}</ul>` : '<p class="pista">No tienes nada reservado hoy.</p>'}</div>` : ''}
        </div>`;
    } catch { /* el resumen es opcional */ }
  } });
}

// Esqueleto de cada página: comprueba que es un profe, pinta la cabecera y, si hace falta, que la sala esté abierta
async function paginaZP(clave, { sala = true, pintar, miga }) {
  if (!Nube.isAdmin()) { noEncontrado(); return; }
  const t = ++zpTurno, i = ZP_INFO[clave];
  marco({ titulo: i.titulo, color: i.color });
  migas(clave === 'profe' ? [['🧰 Zona del profe']] : [['🧰 Zona del profe', '#/profe'], miga ? [`${i.emoji} ${i.titulo}`, `#/${clave}`] : [`${i.emoji} ${i.titulo}`], ...(miga ? [[miga]] : [])]);
  $app.innerHTML = `<header class="cabecera" style="--c:${i.color}"><span class="emoji grande">${i.emoji}</span>
      <div class="cab-texto"><p class="antetitulo">🔒 Solo para profes</p><h1>${esc(i.titulo)}</h1><p class="cuenta" id="zp-cuenta">${esc(i.desc)}</p></div>
      ${clave !== 'profe' ? '<a class="boton peque" href="#/profe">🧰 Zona del profe</a>' : ''}</header>
    <div id="zp-cuerpo"><div class="vacio"><span class="girar">⏳</span><p>Cargando…</p></div></div>`;
  const $c = document.getElementById('zp-cuerpo'), vigente = () => t === zpTurno;
  if (sala) {
    try { if (zpEstado !== 'ok') zpEstado = await run(() => Nube.sala.estado()); }
    catch (e) { if (vigente()) zpError($c, e.message); return; }
    if (!vigente()) return;
    if (zpEstado !== 'ok') { $c.innerHTML = '<div class="vacio"><span>🔑</span><p>Esto se guarda en la sala de profes, y tu llave todavía no tiene acceso a ella.</p><p><a class="boton principal" href="#/sala">🗄️ Ver cómo abrirla</a></p></div>'; return; }
  }
  try { await pintar($c, vigente); }
  catch (e) { if (vigente()) zpError($c, e.message); }
}
function zpError($c, msg) {
  $c.innerHTML = `<div class="vacio"><span>📡</span><p>${esc(msg)}</p><p><button class="boton principal" type="button" data-zp-reintentar>🔄 Volver a intentarlo</button></p></div>`;
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-zp-reintentar]')) ruta(true); });

// Guarda en la sala de profes (los datos de cada herramienta) y vuelve a pintar
async function zpGuardar(path, vacio, fn, mensaje) {
  return run(() => Nube.sala.cambiarJson(path, vacio, fn, mensaje));
}

// ---------- Documentos: imprimir, Word y guardar en la sala ----------
const CSS_DOC = `@page{size:A4;margin:15mm 14mm}*{box-sizing:border-box}
body{font-family:"Nunito","Segoe UI",Arial,sans-serif;color:#111;font-size:12pt;line-height:1.45;margin:0}
h1{font-size:19pt;margin:0 0 3mm}h2{font-size:13.5pt;margin:6mm 0 2mm;border-bottom:2px solid #333;padding-bottom:1mm}h3{font-size:12pt;margin:4mm 0 1mm}
table{border-collapse:collapse;width:100%;margin:2mm 0}th,td{border:1px solid #555;padding:1.8mm 2.2mm;vertical-align:top;text-align:left}th{background:#eee}
.cab{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;border-bottom:2px solid #111;padding-bottom:2mm;margin-bottom:5mm;font-size:10pt}
.cab b{font-size:11pt}.nombre{display:flex;gap:6mm;margin:0 0 5mm;font-size:11pt}.nombre span{flex:1;border-bottom:1px solid #333;padding-bottom:1mm}.nombre span.c{flex:0 0 45mm}
.datos{display:grid;grid-template-columns:1fr 1fr;gap:1.5mm 8mm;margin-bottom:4mm}.linea{border-bottom:1px solid #444;height:9mm}
.salto{break-before:page;page-break-before:always}.pie{margin-top:8mm;font-size:9pt;color:#555}.peque{font-size:9.5pt;color:#444}
ul,ol{margin:1mm 0 2mm;padding-left:7mm}li{margin:1mm 0}.marco{border:1.5px solid #333;border-radius:3mm;padding:3mm 4mm;margin:3mm 0}
.recorte{border-top:1.5px dashed #555;margin-top:10mm;padding-top:5mm}.firma{margin-top:14mm;display:flex;gap:12mm}.firma span{flex:1;border-top:1px solid #333;padding-top:1mm;font-size:10pt;text-align:center}
@media screen{body{padding:12mm 14mm;max-width:210mm;margin:auto;background:#fff}}`;
function docCompleto(titulo, cuerpo, { horizontal = false, css = '' } = {}) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><style>${CSS_DOC}${horizontal ? '@page{size:A4 landscape}' : ''}${css}</style></head><body>${cuerpo}</body></html>`;
}
const cabDoc = (izq, der = '') => `<div class="cab"><div><b>${esc(COLE.titulo)}</b>${izq ? `<br>${izq}` : ''}</div><div>${der}</div></div>`;
function imprimirDoc(html) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(f);
  f.onload = () => setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { toast('No se ha podido imprimir. Descárgalo y imprímelo.', true); } setTimeout(() => f.remove(), 60000); }, 300);
  f.srcdoc = html;
}
function descargarWord(nombre, html) {
  const word = html.replace('<html lang="es">', '<html lang="es" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">');
  bajarBlob(new Blob(['﻿', word], { type: 'application/msword' }), `${limpiarNombre(nombre)}.doc`);
}
// docs: [{ nombre, html }] · Devuelve true si se ha guardado
async function guardarEnSala(docs, carpetaDef = '') {
  try { if (zpEstado !== 'ok') zpEstado = await run(() => Nube.sala.estado()); } catch (e) { toast(e.message, true); return false; }
  if (zpEstado !== 'ok') { toast('Tu llave todavía no tiene acceso a la sala de profes. Puedes descargarlo o imprimirlo.', true); return false; }
  if (!SALA) { try { SALA = await run(() => Nube.sala.indice()); } catch { SALA = []; } }
  const r = await dialogo({
    title: '💾 Guardar en la sala',
    html: `${docs.length > 1 ? `Se guardan ${docs.length} documentos: ${docs.map((d) => `<b>${esc(d.nombre)}</b>`).join(', ')}.<br>` : ''}Solo lo verán los profes. Desde la 🗄️ sala lo puedes abrir, descargar o publicar en la web.`,
    fields: [...(docs.length === 1 ? [{ name: 'nombre', label: 'Nombre', value: docs[0].nombre }] : []), { name: 'carpeta', label: 'Carpeta', value: carpetaDef, optional: true, list: carpetasSala() }],
    ok: '💾 Guardar',
  });
  if (!r) return false;
  if (docs.length === 1) docs[0].nombre = r.nombre;
  const carpeta = (r.carpeta || '').slice(0, 60), files = [], nuevos = [];
  for (const d of docs) {
    const id = nuevoId(), archivo = limpiarNombre(d.nombre) + '.html', ruta = `docs/${id}/${archivo}`, bytes = new TextEncoder().encode(d.html);
    files.push({ path: ruta, bytes });
    nuevos.push({ id, nombre: archivo, archivo, ruta, carpeta, tam: bytes.length, ...firma(), creado: ahoraISO(), fecha: ahoraISO() });
  }
  try {
    SALA = await run(() => Nube.sala.guardar({ message: nuevos.length === 1 ? `Guarda «${nuevos[0].nombre}»` : `Guarda ${nuevos.length} documentos`, files, fn: (l) => [...l, ...nuevos] }));
    toast(`🗄️ Guardado en la sala${carpeta ? `, en «${carpeta}»` : ''}.`, false, { texto: 'Abrir la sala', fn: () => (location.hash = '#/sala') });
    return true;
  } catch (e) { toast(e.message, true); return false; }
}
const botonesDoc = (extra = '') => `<div class="acciones zp-salida">${extra}
  <button class="boton principal" type="button" data-doc-accion="imprimir">🖨️ Imprimir o PDF</button>
  <button class="boton" type="button" data-doc-accion="word">📄 Descargar Word</button>
  <button class="boton" type="button" data-doc-accion="sala">💾 Guardar en la sala</button></div>`;
// Conecta los botones de salida a una función que devuelve { nombre, html } (o varios documentos para la sala)
function activarSalida($raiz, obtener, { carpeta = '' } = {}) {
  $raiz.querySelectorAll('[data-doc-accion]').forEach((b) => {
    b.onclick = async () => {
      const docs = [].concat(await obtener(b.dataset.docAccion));
      if (!docs.length || !docs[0]) return;
      if (b.dataset.docAccion === 'imprimir') imprimirDoc(docs[0].html);
      else if (b.dataset.docAccion === 'word') docs.forEach((d) => descargarWord(d.nombre, d.html));
      else { b.disabled = true; await guardarEnSala(docs, carpeta); b.disabled = false; }
    };
  });
}

// ---------- 🗓️ Agenda semanal (cada profe la suya) ----------
// La agenda es personal: se guarda SOLO en este dispositivo (antes estaba en la sala, en agenda/<id>.json)
const rutaAgenda = () => `agenda/${yo()?.id || 'x'}.json`;
const claveAgenda = () => `agenda-${yo()?.id || 'x'}`;
const agLeer = () => pref.get(claveAgenda(), null) || {};
function agEscribir(d) {
  try { localStorage.setItem('cole-' + claveAgenda(), JSON.stringify(d)); return true; }
  catch { toast('No queda sitio en este dispositivo para la agenda.', true); return false; }
}
const AG = { datos: null, lunes: lunesDe() };
async function paginaAgenda() {
  await paginaZP('agenda', { sala: false, pintar: async ($c, vigente) => {
    AG.datos = agLeer();
    pintarAgenda();
    // Documentos de la sala para enlazarlos (si la llave tiene acceso)
    try { if (zpEstado !== 'ok') zpEstado = await Nube.sala.estado(); } catch { /* sin sala */ }
    if (zpEstado === 'ok') {
      if (!SALA) { try { SALA = await Nube.sala.indice(); } catch { SALA = []; } }
      await agTraerDeLaWeb();
      if (vigente()) pintarAgenda();
    }
  } });
}
// Si la agenda de este profe todavía está en la web, se copia a este dispositivo y se ofrece borrarla de allí
async function agTraerDeLaWeb() {
  let web;
  try { web = await Nube.sala.json(rutaAgenda(), null); } catch { return; }
  if (!web || !Object.keys(web).length) return;
  const local = agLeer();
  if (!Object.keys(local).length) { if (!agEscribir(web)) return; AG.datos = web; }
  const ok = await dialogo({ title: '🔒 Tu agenda ahora es privada',
    html: `<p>Tu agenda estaba guardada en la sala de profes (en la web). ${Object.keys(local).length ? 'En este dispositivo ya tienes una agenda, así que se queda la de este dispositivo.' : '<b>Ya la he copiado a este dispositivo.</b>'}</p><p>¿La borro de la web para que quede solo aquí?</p><p class="pista">Si usas la agenda en otro dispositivo (otro ordenador, el móvil…), ábrela antes allí, o pásala con «💾 Copia de seguridad».</p>`,
    ok: 'Borrarla de la web', cancel: 'Ahora no' });
  if (!ok) return;
  try { await run(() => Nube.sala.guardar({ remove: [rutaAgenda()], fn: (docs) => docs, message: 'La agenda pasa a guardarse solo en el dispositivo del profe' })); toast('🔒 Agenda borrada de la web. Ahora está solo en este dispositivo.'); }
  catch (e) { toast(e.message, true); }
}
function pintarAgenda() {
  const $c = document.getElementById('zp-cuerpo');
  if (!$c) return;
  const d = AG.datos, L = AG.lunes, franjas = d.franjas || FRANJAS_DEF, horario = d.horario || {}, sem = (d.semanas || {})[L] || {};
  const tieneHorario = Object.keys(horario).length > 0;
  document.getElementById('zp-cuenta').textContent = textoSemana(L);
  const celda = (i, j, f) => {
    const k = `${i}-${j}`, h = horario[k], p = sem[k], a = h?.asig && asignatura(h.asig);
    const docs = (p?.docs || []).map((id) => (SALA || []).find((x) => x.id === id)).filter(Boolean);
    return `<li class="ag-hueco"><button type="button" class="ag-celda${h ? '' : ' libre'}" data-ag="${k}" style="--a:${a?.color || (h ? '#3b8fe6' : 'transparent')}">
        <span class="ag-hora">${esc(f.ini)}</span>
        <span class="ag-txt"><b>${h ? `${a ? esc(a.icono) + ' ' : ''}${esc(nomAsig(h.asig) || h.texto || 'Clase')}` : 'Libre'}</b>
        ${h ? `<small>${esc([nomCurso(h.curso), h.asig ? h.texto : ''].filter(Boolean).join(' · '))}</small>` : ''}
        ${p?.plan ? `<span class="ag-plan">${esc(p.plan)}</span>` : ''}</span></button>
      ${docs.length ? `<span class="ag-docs">${docs.map((x) => `<button type="button" class="chip mini" data-ag-doc="${esc(x.id)}" title="Abrir">${tipoDoc(x).icono} ${esc(sinExt(x.nombre))}</button>`).join('')}</span>` : ''}</li>`;
  };
  $c.innerHTML = `<div class="herramientas zp-nav">
      <div class="acciones izq"><button class="boton peque" type="button" data-ag-sem="-7" aria-label="Semana anterior">◀</button>
        <b class="zp-sem">${esc(textoSemana(L))}</b>
        <button class="boton peque" type="button" data-ag-sem="7" aria-label="Semana siguiente">▶</button>
        ${L !== lunesDe() ? '<button class="boton peque" type="button" data-ag-sem="0">Esta semana</button>' : ''}</div>
      <div class="acciones izq"><button class="boton peque" type="button" data-ag-copiar>📋 Copiar el plan de la semana anterior</button>
        <button class="boton peque" type="button" data-ag-horas>🕘 Horas</button>
        <button class="boton peque" type="button" data-ag-imprimir>🖨️ Imprimir</button>
        <button class="boton peque" type="button" data-cq-copia title="Copia cifrada de tu agenda y tu cuaderno">💾 Copia de seguridad</button>
        <button class="boton peque" type="button" data-cq-restaurar>📂 Restaurar</button></div></div>
    <p class="cq-privado">🔒 Tu agenda se guarda <b>solo en este dispositivo</b>: no se sube a la web ni la ven los demás profes. Para pasarla a otro dispositivo o no perderla, usa «💾 Copia de seguridad».</p>
    ${tieneHorario ? '' : '<p class="pista zp-ayuda">👆 Toca cada hueco para apuntar tu clase (se repite cada semana) y lo que vas a dar esa semana. Puedes enlazar documentos de la sala.</p>'}
    <div class="agenda">${DIAS.map((dn, i) => { const f = sumarDias(L, i); return `<section class="ag-dia${f === hoy() ? ' hoy' : ''}"><h3>${dn} <small>${esc(fmtCorto(f))}</small></h3>
      <ol>${franjas.map((fr, j) => (fr.recreo ? `<li class="ag-recreo">☕ Recreo · ${esc(fr.ini)}–${esc(fr.fin)}</li>` : celda(i, j, fr))).join('')}</ol></section>`; }).join('')}</div>
    <section class="panel zp-notas"><h2>📝 Notas de la semana</h2>
      <textarea id="ag-notas" rows="3" aria-label="Notas de la semana">${esc(sem.notas || '')}</textarea>
      <div class="acciones fin"><button class="boton principal peque" type="button" data-ag-notas>Guardar notas</button></div></section>`;
}
async function agCambiar(msg, fn) {
  const d = structuredClone(agLeer());
  d.semanas = d.semanas || {}; d.horario = d.horario || {};
  fn(d);
  if (!agEscribir(d)) return false;
  AG.datos = d; pintarAgenda(); return true;
}
async function editarHuecoAgenda(k) {
  const [i, j] = k.split('-').map(Number), L = AG.lunes, h = (AG.datos.horario || {})[k] || {}, p = ((AG.datos.semanas || {})[L] || {})[k] || {};
  const fr = (AG.datos.franjas || FRANJAS_DEF)[j];
  const docs = (SALA || []).slice().sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')).slice(0, 60);
  const r = await dialogo({
    title: `🗓️ ${DIAS[i]}, ${fr.ini}–${fr.fin}`,
    html: 'La <b>clase</b> se repite todas las semanas. El <b>plan</b> es solo para esta semana.',
    fields: [
      { name: 'curso', label: 'Curso', type: 'select', value: h.curso || '', options: opCursos('— Sin clase —') },
      { name: 'asig', label: 'Asignatura', type: 'select', value: h.asig || '', options: opAsigs('— Otra —'), optional: true },
      { name: 'texto', label: 'Grupo, aula u otra cosa', value: h.texto || '', optional: true },
      { name: 'plan', label: `Qué vas a dar (${textoSemana(L).toLowerCase()})`, type: 'textarea', value: p.plan || '', optional: true },
      ...(docs.length ? [{ name: 'docs', label: 'Documentos de la sala para esta clase', type: 'checks', value: p.docs || [], options: docs.map((x) => [x.id, `${tipoDoc(x).icono} ${sinExt(x.nombre)}`]), optional: true }] : []),
    ],
    ok: 'Guardar', ancho: true, validate: () => '',
  });
  if (!r) return;
  await agCambiar(`Agenda: ${DIAS[i]} ${fr.ini}`, (d) => {
    if (r.curso || r.asig || r.texto) d.horario[k] = { curso: r.curso, asig: r.asig, texto: r.texto.slice(0, 80) }; else delete d.horario[k];
    const s = (d.semanas[L] = d.semanas[L] || {});
    if (r.plan || r.docs?.length) s[k] = { plan: r.plan.slice(0, 2000), docs: r.docs || [] }; else delete s[k];
  });
}
async function horasAgenda() {
  const fr = AG.datos.franjas || FRANJAS_DEF;
  const r = await dialogo({
    title: '🕘 Horas de las clases',
    html: 'Una línea por sesión, con la hora de empezar y de acabar. Escribe <b>recreo</b> delante para los recreos.',
    fields: [{ name: 'horas', label: 'Sesiones', type: 'textarea', value: fr.map((f) => `${f.recreo ? 'recreo ' : ''}${f.ini}-${f.fin}`).join('\n') }],
    ok: 'Guardar',
    validate: (v) => (v.horas.split('\n').filter((l) => l.trim()).every((l) => /\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/.test(l)) ? '' : 'Escribe cada sesión así: 09:00-09:45'),
  });
  if (!r) return;
  const franjas = r.horas.split('\n').filter((l) => l.trim()).slice(0, 14).map((l) => { const [, a, b] = l.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); return { ini: a.padStart(5, '0'), fin: b.padStart(5, '0'), ...(/recreo/i.test(l) ? { recreo: true } : {}) }; });
  await agCambiar('Agenda: horas de las clases', (d) => { d.franjas = franjas; });
}
function imprimirAgenda() {
  const d = AG.datos, L = AG.lunes, fr = d.franjas || FRANJAS_DEF, h = d.horario || {}, sem = (d.semanas || {})[L] || {};
  const fila = (f, j) => (f.recreo ? `<tr><td class="peque">${esc(f.ini)}</td><td colspan="5" style="text-align:center;background:#f4f4f4">Recreo</td></tr>`
    : `<tr><td class="peque">${esc(f.ini)}–${esc(f.fin)}</td>${DIAS.map((_, i) => { const k = `${i}-${j}`, c = h[k], p = sem[k]; return `<td>${c ? `<b>${esc(nomAsig(c.asig) || c.texto || 'Clase')}</b><br><span class="peque">${esc([nomCurso(c.curso), c.asig ? c.texto : ''].filter(Boolean).join(' · '))}</span>` : ''}${p?.plan ? `<div style="margin-top:1mm">${esc(p.plan).replace(/\n/g, '<br>')}</div>` : ''}</td>`; }).join('')}</tr>`);
  imprimirDoc(docCompleto('Agenda', `${cabDoc(esc(yo().nombre), esc(textoSemana(L)))}<table><tr><th style="width:16mm"></th>${DIAS.map((x, i) => `<th>${x} ${esc(fmtCorto(sumarDias(L, i)))}</th>`).join('')}</tr>${fr.map(fila).join('')}</table>${sem.notas ? `<h3>Notas</h3><p>${esc(sem.notas).replace(/\n/g, '<br>')}</p>` : ''}`, { horizontal: true, css: 'body{font-size:10pt}td{height:16mm}' }));
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/agenda')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-ag-doc]'))) abrirDoc(b.dataset.agDoc);
  else if ((b = q('[data-ag]'))) editarHuecoAgenda(b.dataset.ag);
  else if ((b = q('[data-ag-sem]'))) { const n = +b.dataset.agSem; AG.lunes = n ? sumarDias(AG.lunes, n) : lunesDe(); pintarAgenda(); }
  else if (q('[data-ag-horas]')) horasAgenda();
  else if (q('[data-ag-imprimir]')) imprimirAgenda();
  else if (q('[data-ag-notas]')) { if (await agCambiar('Agenda: notas de la semana', (d) => { const s = (d.semanas[AG.lunes] = d.semanas[AG.lunes] || {}); s.notas = document.getElementById('ag-notas').value.slice(0, 3000); })) toast('Notas guardadas.'); }
  else if (q('[data-ag-copiar]')) {
    const ant = (AG.datos.semanas || {})[sumarDias(AG.lunes, -7)];
    if (!ant || !Object.keys(ant).length) return toast('La semana anterior no tiene nada apuntado.', true);
    if (Object.keys((AG.datos.semanas || {})[AG.lunes] || {}).length && !(await dialogo({ title: '¿Copiar la semana anterior?', html: 'Lo que tengas apuntado esta semana se cambiará por lo de la semana anterior.', ok: 'Copiar' }))) return;
    if (await agCambiar('Agenda: copia la semana anterior', (d) => { d.semanas[AG.lunes] = structuredClone(d.semanas[sumarDias(AG.lunes, -7)] || {}); })) toast('📋 Copiado. Cambia lo que haga falta.');
  }
});

// ---------- 📋 Tablón de profes ----------
const TB_TIPOS = { mensaje: ['💬', 'Mensaje'], guardia: ['🛡️', 'Guardia'], sustitucion: ['🔁', 'Sustitución'], recordatorio: ['⏰', 'Recordatorio'], reunion: ['👥', 'Reunión o claustro'] };
const TB = { lista: [], ver: '' };
async function paginaTablonProfes() {
  await paginaZP('tablon-profes', { pintar: async ($c, vigente) => {
    const d = await run(() => Nube.sala.json('tablon-profes.json', { lista: [] }));
    if (!vigente()) return;
    TB.lista = d.lista || [];
    $c.innerHTML = `<section class="panel tb-nuevo"><h2>✍️ Escribir en el tablón</h2>
        <form id="tb-form" class="tb-form">
          <div class="tb-fila"><label class="campo"><span>Tipo</span><select name="tipo">${Object.entries(TB_TIPOS).map(([k, [e, t]]) => `<option value="${k}">${e} ${t}</option>`).join('')}</select></label>
          <label class="campo"><span>Para el día <span class="opc">(opcional)</span></span><input type="date" name="fecha"></label></div>
          <label class="campo"><span>Mensaje</span><textarea name="texto" rows="3" maxlength="2000" required></textarea></label>
          <div class="acciones fin"><button class="boton principal" type="submit">📌 Publicar</button></div>
        </form><p class="pista">Lo ven solo los profes. Los mensajes con fecha salen en la 🧰 Zona del profe ese día.</p></section>
      <div class="chips" id="tb-chips"></div><div id="tb-lista"></div>`;
    document.getElementById('tb-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target), texto = String(f.get('texto')).trim();
      if (!texto) return;
      const nuevo = { id: nuevoId(), tipo: f.get('tipo'), fecha: f.get('fecha') || '', texto: texto.slice(0, 2000), ...firma(), creado: ahoraISO(), respuestas: [] };
      ev.target.querySelector('button').disabled = true;
      if (await tbCambiar(`Tablón: ${TB_TIPOS[nuevo.tipo][1].toLowerCase()}`, (l) => [...l, nuevo])) { ev.target.reset(); toast('📌 Publicado en el tablón.'); }
      ev.target.querySelector('button').disabled = false;
    };
    pintarTablonProfes();
  } });
}
async function tbCambiar(msg, fn) {
  try {
    // Se borran solos los mensajes con fecha pasada hace más de 60 días
    const limite = sumarDias(hoy(), -60);
    TB.lista = (await zpGuardar('tablon-profes.json', { lista: [] }, (d) => ({ lista: fn(d.lista || []).filter((m) => !m.fecha || m.fecha >= limite) }), msg)).lista;
    pintarTablonProfes();
    return true;
  } catch (e) { toast(e.message, true); return false; }
}
function pintarTablonProfes() {
  const $l = document.getElementById('tb-lista');
  if (!$l) return;
  const l = TB.lista.filter((m) => !TB.ver || m.tipo === TB.ver);
  const usados = Object.keys(TB_TIPOS).filter((k) => TB.lista.some((m) => m.tipo === k));
  document.getElementById('tb-chips').innerHTML = usados.length > 1 ? `<button class="chip${TB.ver ? '' : ' on'}" type="button" data-tb-ver="">Todo</button>${usados.map((k) => `<button class="chip${TB.ver === k ? ' on' : ''}" type="button" data-tb-ver="${k}">${TB_TIPOS[k][0]} ${TB_TIPOS[k][1]}</button>`).join('')}` : '';
  const prox = l.filter((m) => m.fecha && m.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const sueltos = l.filter((m) => !m.fecha).sort((a, b) => (b.fijado ? 1 : 0) - (a.fijado ? 1 : 0) || b.creado.localeCompare(a.creado));
  const pasados = l.filter((m) => m.fecha && m.fecha < hoy()).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const item = (m) => `<li class="tb-item${m.fijado ? ' fijado' : ''}${m.fecha === hoy() ? ' hoy' : ''}">
      <div class="tb-cab"><span class="tb-tipo">${TB_TIPOS[m.tipo]?.[0] || '💬'} ${esc(TB_TIPOS[m.tipo]?.[1] || 'Mensaje')}</span>${m.fecha ? `<span class="marca">${esc(cuandoDia(m.fecha))}</span>` : ''}${m.fijado ? '<span class="marca">📌 Fijado</span>' : ''}</div>
      <p class="tb-texto">${enlazar(m.texto)}</p>
      <p class="tb-pie">${esc(m.por || '')} · ${esc(hace(m.creado))}${m.editado ? ' · cambiado' : ''}</p>
      ${(m.respuestas || []).length ? `<ul class="tb-resp">${m.respuestas.map((r) => `<li><b>${esc(r.por)}</b> ${enlazar(r.texto)} <small>${esc(hace(r.creado))}</small>${puedeZP(r) ? ` <button class="boton mini" type="button" data-tb-quitar-resp="${esc(m.id)}|${esc(r.id)}" aria-label="Quitar respuesta">✕</button>` : ''}</li>`).join('')}</ul>` : ''}
      <form class="tb-responder" data-tb-responder="${esc(m.id)}"><input name="r" maxlength="600" placeholder="Responder…" aria-label="Responder"><button class="boton mini" type="submit">Enviar</button></form>
      <div class="mat-ops">${esJefe() ? `<button class="boton mini" type="button" data-tb-fijar="${esc(m.id)}">${m.fijado ? '📌 Quitar' : '📌 Fijar'}</button>` : ''}
        ${puedeZP(m) ? `<button class="boton mini" type="button" data-tb-editar="${esc(m.id)}">✏️ Cambiar</button><button class="boton mini peligro" type="button" data-tb-borrar="${esc(m.id)}">🗑️ Quitar</button>` : ''}</div></li>`;
  $l.innerHTML = !l.length ? '<div class="vacio"><span>📭</span><p>El tablón está vacío.</p></div>'
    : `${prox.length ? `<h2 class="seccion">📅 Hoy y próximos días</h2><ul class="tb-lista">${prox.map(item).join('')}</ul>` : ''}
       ${sueltos.length ? `<h2 class="seccion">💬 Mensajes</h2><ul class="tb-lista">${sueltos.map(item).join('')}</ul>` : ''}
       ${pasados.length ? `<details class="pasados"><summary>Días pasados (${pasados.length})</summary><ul class="tb-lista">${pasados.map(item).join('')}</ul></details>` : ''}`;
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/tablon-profes')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-tb-ver]'))) { TB.ver = b.dataset.tbVer; pintarTablonProfes(); }
  else if ((b = q('[data-tb-fijar]'))) { const id = b.dataset.tbFijar; tbCambiar('Tablón: fija un mensaje', (l) => l.map((m) => (m.id === id ? { ...m, fijado: !m.fijado } : m))); }
  else if ((b = q('[data-tb-borrar]'))) {
    const m = TB.lista.find((x) => x.id === b.dataset.tbBorrar);
    if (!m || !(await dialogo({ title: '¿Quitar este mensaje?', html: esc(m.texto.slice(0, 200)), ok: 'Quitar', danger: true }))) return;
    if (await tbCambiar('Tablón: quita un mensaje', (l) => l.filter((x) => x.id !== m.id))) toast('Mensaje quitado.', false, { texto: '↩️ Deshacer', fn: () => tbCambiar('Tablón: recupera un mensaje', (l) => [...l, m]) });
  } else if ((b = q('[data-tb-editar]'))) {
    const m = TB.lista.find((x) => x.id === b.dataset.tbEditar);
    if (!m) return;
    const r = await dialogo({ title: '✏️ Cambiar mensaje', fields: [
      { name: 'tipo', label: 'Tipo', type: 'select', value: m.tipo, options: Object.entries(TB_TIPOS).map(([k, [e2, t]]) => [k, `${e2} ${t}`]) },
      { name: 'fecha', label: 'Para el día', type: 'date', value: m.fecha, optional: true },
      { name: 'texto', label: 'Mensaje', type: 'textarea', value: m.texto }], ok: 'Guardar' });
    if (r) tbCambiar('Tablón: cambia un mensaje', (l) => l.map((x) => (x.id === m.id ? { ...x, tipo: r.tipo, fecha: r.fecha, texto: r.texto.slice(0, 2000), editado: true } : x)));
  } else if ((b = q('[data-tb-quitar-resp]'))) {
    const [mid, rid] = b.dataset.tbQuitarResp.split('|');
    tbCambiar('Tablón: quita una respuesta', (l) => l.map((x) => (x.id === mid ? { ...x, respuestas: (x.respuestas || []).filter((r) => r.id !== rid) } : x)));
  }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-tb-responder]');
  if (!f) return;
  e.preventDefault();
  const texto = f.r.value.trim(), id = f.dataset.tbResponder;
  if (!texto) return;
  f.querySelector('button').disabled = true;
  const r = { id: nuevoId(), texto: texto.slice(0, 600), ...firma(), creado: ahoraISO() };
  await tbCambiar('Tablón: responde', (l) => l.map((x) => (x.id === id ? { ...x, respuestas: [...(x.respuestas || []), r] } : x)));
});

// ---------- 🏫 Reservas de espacios y material ----------
const RS = { datos: null, lunes: lunesDe(), espacio: '' };
const RS_VACIO = { espacios: [], franjas: FRANJAS_DEF, reservas: [] };
async function paginaReservas() {
  await paginaZP('reservas', { pintar: async ($c, vigente) => {
    const d = await run(() => Nube.sala.json('reservas.json', RS_VACIO));
    if (!vigente()) return;
    RS.datos = d;
    pintarReservas();
  } });
}
async function rsCambiar(msg, fn) {
  try {
    const limite = sumarDias(hoy(), -90);
    RS.datos = await zpGuardar('reservas.json', RS_VACIO, (d) => { d.espacios = d.espacios || []; d.reservas = (d.reservas || []).filter((x) => x.fecha >= limite); fn(d); return d; }, msg);
    pintarReservas();
    return true;
  } catch (e) {
    toast(e.message, true);
    Nube.sala.json('reservas.json', RS_VACIO).then((d) => { RS.datos = d; pintarReservas(); }).catch(() => {});
    return false;
  }
}
function pintarReservas() {
  const $c = document.getElementById('zp-cuerpo');
  if (!$c) return;
  const d = RS.datos, esp = d.espacios || [], fr = d.franjas || FRANJAS_DEF, L = RS.lunes;
  if (!esp.some((x) => x.id === RS.espacio)) RS.espacio = esp[0]?.id || '';
  const e0 = esp.find((x) => x.id === RS.espacio);
  const mias = (d.reservas || []).filter((x) => x.autor === yo().id && x.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.franja - b.franja);
  const nomE = (id) => { const x = esp.find((y) => y.id === id); return x ? `${x.emoji || '🏫'} ${x.nombre}` : 'Espacio quitado'; };
  document.getElementById('zp-cuenta').textContent = e0 ? `${e0.emoji || '🏫'} ${e0.nombre} · ${textoSemana(L)}` : 'Aulas, material y espacios del cole';
  const celda = (i, j, f) => {
    const fecha = sumarDias(L, i), r = (d.reservas || []).find((x) => x.espacio === RS.espacio && x.fecha === fecha && x.franja === j), pasado = fecha < hoy();
    if (r) return `<li class="ag-hueco"><div class="ag-celda rs-ocupado${r.autor === yo().id ? ' mia' : ''}"><span class="ag-hora">${esc(f.ini)}</span><span class="ag-txt"><b>🔒 ${esc(r.por)}</b>${r.nota ? `<small>${esc(r.nota)}</small>` : ''}</span>
      ${puedeZP(r) && !pasado ? `<button class="boton mini" type="button" data-rs-quitar="${esc(r.id)}">Quitar</button>` : ''}</div></li>`;
    return `<li class="ag-hueco"><button type="button" class="ag-celda libre rs-libre" data-rs-reservar="${i}-${j}"${pasado ? ' disabled' : ''}><span class="ag-hora">${esc(f.ini)}</span><span class="ag-txt"><b>${pasado ? '—' : 'Libre'}</b>${pasado ? '' : '<small>Toca para reservar</small>'}</span></button></li>`;
  };
  $c.innerHTML = `<div class="chips rs-espacios">${esp.map((x) => `<button class="chip${x.id === RS.espacio ? ' on' : ''}" type="button" data-rs-esp="${esc(x.id)}">${esc(x.emoji || '🏫')} ${esc(x.nombre)}</button>`).join('')}
      <button class="chip" type="button" data-rs-nuevo>➕ Añadir espacio</button>${esJefe() && esp.length ? '<button class="chip" type="button" data-rs-gestionar>⚙️ Espacios y horas</button>' : ''}</div>
    ${!esp.length ? '<div class="vacio"><span>🏫</span><p>Todavía no hay espacios para reservar.</p><p><button class="boton principal" type="button" data-rs-nuevo>➕ Añadir el primero</button></p></div>' : `
    <div class="herramientas zp-nav"><div class="acciones izq"><button class="boton peque" type="button" data-rs-sem="-7" aria-label="Semana anterior">◀</button>
      <b class="zp-sem">${esc(textoSemana(L))}</b><button class="boton peque" type="button" data-rs-sem="7" aria-label="Semana siguiente">▶</button>
      ${L !== lunesDe() ? '<button class="boton peque" type="button" data-rs-sem="0">Esta semana</button>' : ''}</div></div>
    <div class="agenda reservas">${DIAS.map((dn, i) => { const f = sumarDias(L, i); return `<section class="ag-dia${f === hoy() ? ' hoy' : ''}"><h3>${dn} <small>${esc(fmtCorto(f))}</small></h3>
      <ol>${fr.map((x, j) => (x.recreo ? `<li class="ag-recreo">☕ Recreo · ${esc(x.ini)}–${esc(x.fin)}</li>` : celda(i, j, x))).join('')}</ol></section>`; }).join('')}</div>`}
    ${mias.length ? `<section class="panel"><h2>🙋 Tus próximas reservas</h2><ul class="filas">${mias.slice(0, 30).map((r) => `<li><span class="fila-txt"><b>${esc(nomE(r.espacio))}</b><small>${esc(cuandoDia(r.fecha))} · ${esc(fr[r.franja]?.ini || '')}–${esc(fr[r.franja]?.fin || '')}${r.nota ? ` · ${esc(r.nota)}` : ''}</small></span>
      <span class="fila-ops"><button class="boton mini peligro" type="button" data-rs-quitar="${esc(r.id)}">Quitar</button></span></li>`).join('')}</ul></section>` : ''}`;
}
async function reservarHueco(k) {
  const [i, j] = k.split('-').map(Number), fecha = sumarDias(RS.lunes, i), fr = (RS.datos.franjas || FRANJAS_DEF)[j];
  const e0 = RS.datos.espacios.find((x) => x.id === RS.espacio);
  const finCurso = `${new Date().getMonth() >= 6 ? new Date().getFullYear() + 1 : new Date().getFullYear()}-06-30`;
  const r = await dialogo({
    title: `🏫 Reservar ${e0.emoji || ''} ${e0.nombre}`,
    html: `${esc(cuandoDia(fecha))}, de ${esc(fr.ini)} a ${esc(fr.fin)}.`,
    fields: [
      { name: 'nota', label: 'Para qué o con qué curso', value: '', optional: true },
      { name: 'repetir', label: 'Repetir', type: 'select', value: '0', options: [['0', 'Solo este día'], ['4', 'Las próximas 4 semanas'], ['8', 'Las próximas 8 semanas'], ['fin', 'Cada semana hasta el final de curso']] },
    ], ok: 'Reservar',
  });
  if (!r) return;
  const fechas = [fecha];
  const n = r.repetir === 'fin' ? 60 : +r.repetir;
  for (let w = 1; w <= n; w++) { const f = sumarDias(fecha, 7 * w); if (r.repetir === 'fin' && f > finCurso) break; fechas.push(f); }
  let saltadas = 0;
  const ok = await rsCambiar(`Reserva ${e0.nombre} el ${fecha}`, (d) => {
    saltadas = 0;
    const ocupado = (f) => d.reservas.find((x) => x.espacio === RS.espacio && x.fecha === f && x.franja === j);
    const o = ocupado(fecha);
    if (o) throw new Error(`Ese hueco ya lo ha reservado ${o.por}.`);
    for (const f of fechas) {
      if (ocupado(f)) { saltadas++; continue; }
      d.reservas.push({ id: nuevoId(), espacio: RS.espacio, fecha: f, franja: j, nota: r.nota.slice(0, 80), ...firma(), creado: ahoraISO() });
    }
  });
  if (ok) toast(fechas.length > 1 ? `✅ Reservado ${fechas.length - saltadas} veces.${saltadas ? ` ${saltadas} ya estaban ocupadas por otros profes.` : ''}` : '✅ Reservado.');
}
async function nuevoEspacio(x) {
  const r = await dialogo({
    title: x ? '✏️ Cambiar espacio' : '➕ Añadir espacio o material',
    fields: [{ name: 'nombre', label: 'Nombre', value: x?.nombre || '' }, { name: 'emoji', label: 'Dibujo', value: x?.emoji || '🏫', list: ['🏫', '💻', '📚', '🏀', '🎵', '🔬', '🎨', '📽️', '🧪', '🚌', '🎭', '🧸'] }],
    ok: x ? 'Guardar' : 'Añadir',
  });
  if (!r) return;
  const emoji = [...r.emoji].slice(0, 2).join('') || '🏫', nombre = r.nombre.slice(0, 50);
  if (x) await rsCambiar(`Reservas: cambia ${nombre}`, (d) => { d.espacios = d.espacios.map((y) => (y.id === x.id ? { ...y, nombre, emoji } : y)); });
  else { const id = nuevoId(); if (await rsCambiar(`Reservas: añade ${nombre}`, (d) => { d.espacios.push({ id, nombre, emoji, ...firma() }); })) { RS.espacio = id; pintarReservas(); } }
}
async function gestionarEspacios() {
  const d = RS.datos, fr = d.franjas || FRANJAS_DEF;
  const r = await dialogo({
    title: '⚙️ Espacios y horas',
    html: 'Marca los espacios que quieras <b>quitar</b> (se borran también sus reservas). Para cambiar el nombre de uno, quítalo de aquí y usa ✏️.',
    fields: [
      { name: 'quitar', label: 'Quitar', type: 'checks', value: [], options: d.espacios.map((x) => [x.id, `${x.emoji || '🏫'} ${x.nombre}`]), optional: true },
      { name: 'cambiar', label: 'Cambiar el nombre de', type: 'select', value: '', options: [['', '— Ninguno —'], ...d.espacios.map((x) => [x.id, x.nombre])], optional: true },
      { name: 'horas', label: 'Horas (una sesión por línea; «recreo» delante para los recreos)', type: 'textarea', value: fr.map((f) => `${f.recreo ? 'recreo ' : ''}${f.ini}-${f.fin}`).join('\n') },
    ], ok: 'Guardar', ancho: true,
    validate: (v) => (v.horas.split('\n').filter((l) => l.trim()).every((l) => /\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}/.test(l)) ? '' : 'Escribe cada sesión así: 09:00-09:45'),
  });
  if (!r) return;
  if (r.cambiar) return nuevoEspacio(d.espacios.find((x) => x.id === r.cambiar));
  const franjas = r.horas.split('\n').filter((l) => l.trim()).slice(0, 14).map((l) => { const [, a, b] = l.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); return { ini: a.padStart(5, '0'), fin: b.padStart(5, '0'), ...(/recreo/i.test(l) ? { recreo: true } : {}) }; });
  if (r.quitar.length && !(await dialogo({ title: `¿Quitar ${r.quitar.length === 1 ? 'este espacio' : `${r.quitar.length} espacios`}?`, html: 'Se borrarán también todas sus reservas.', ok: 'Quitar', danger: true }))) return;
  await rsCambiar('Reservas: espacios y horas', (x) => { x.franjas = franjas; x.espacios = x.espacios.filter((y) => !r.quitar.includes(y.id)); x.reservas = x.reservas.filter((y) => !r.quitar.includes(y.espacio)); });
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/reservas')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-rs-esp]'))) { RS.espacio = b.dataset.rsEsp; pintarReservas(); }
  else if (q('[data-rs-nuevo]')) nuevoEspacio();
  else if (q('[data-rs-gestionar]')) gestionarEspacios();
  else if ((b = q('[data-rs-sem]'))) { const n = +b.dataset.rsSem; RS.lunes = n ? sumarDias(RS.lunes, n) : lunesDe(); pintarReservas(); }
  else if ((b = q('[data-rs-reservar]'))) reservarHueco(b.dataset.rsReservar);
  else if ((b = q('[data-rs-quitar]'))) {
    const r = RS.datos.reservas.find((x) => x.id === b.dataset.rsQuitar);
    if (!r || !(await dialogo({ title: '¿Quitar esta reserva?', html: `${esc(cuandoDia(r.fecha))}${r.nota ? ` · ${esc(r.nota)}` : ''}`, ok: 'Quitar', danger: true }))) return;
    if (await rsCambiar('Quita una reserva', (d) => { d.reservas = d.reservas.filter((x) => x.id !== r.id); })) toast('Reserva quitada.');
  }
});

// Páginas de la zona del profe (las rutas que entiende cole.js)
const ZONA_PAGINAS = {
  profe: () => paginaProfe(), agenda: () => paginaAgenda(), 'tablon-profes': () => paginaTablonProfes(), reservas: () => paginaReservas(),
  programaciones: (id) => paginaProgramaciones(id), actividades: () => paginaActividades(), rubricas: (id) => paginaRubricas(id), plantillas: (id) => paginaPlantillas(id),
  fichas: () => paginaFichas(), preguntas: () => paginaPreguntas(), aula: () => paginaAula(), cuaderno: (id) => paginaCuaderno(id), ia: () => paginaIA(), claude: () => paginaClaude(),
};
const ZONA_CON_ID = ['programaciones', 'rubricas', 'plantillas', 'cuaderno'];

// ---------- ✳️ Crear con Claude: elegir una de tus materias, abrir Claude y subir lo que te dé ----------
function misSitiosSubida() {
  const l = [];
  for (const c of cursos()) {
    if (puedeEn(c.slug, '')) l.push([`${c.slug}/`, c.comun ? `★ ${c.nombre}` : `${nombreCurso(c)} · general`]);
    for (const a of asignaturasDe(c)) if (puedeEn(c.slug, a.slug)) l.push([`${c.slug}/${a.slug}`, `${nombreCurso(c)} · ${a.carpeta}`]);
  }
  return l;
}
async function paginaClaude() {
  await paginaZP('claude', { sala: false, pintar: async ($c) => {
    const sitios = misSitiosSubida();
    if (!sitios.length) { $c.innerHTML = `<div class="vacio"><span>🔒</span><p>${esc(SIN_MATERIA)}</p></div>`; return; }
    let k = pref.get('claude-sitio', '');
    if (!sitios.some(([x]) => x === k)) k = sitios.find(([x]) => !x.endsWith('/'))?.[0] || sitios[0][0];
    const [cs, as] = k.split('/'), c = curso(cs), a = as ? asignaturasDe(c).find((x) => x.slug === as) : null;
    $c.innerHTML = `<section class="panel claude-intro"><h2>✳️ Crea materiales con Claude y súbelos a la web</h2>
        <ol class="ia-pasos"><li>Elige dónde va el material (solo salen <b>tus materias</b>).</li><li>Escribe qué quieres y pulsa <b>«Abrir Claude»</b>: se abre con el curso y el área ya puestos. Necesitas una cuenta de Claude (la gratuita sirve).</li><li>Cuando Claude te lo dé, <b>descárgalo y arrástralo aquí</b>, o copia su texto y pulsa «pega su texto».</li></ol>
        <p class="pista">🔒 Claude no puede tocar la web: lo subes tú desde aquí, con tu nombre y solo en las materias que te ha dado el profe principal. No escribas datos de alumnos en Claude.</p>
        <div class="campo"><label for="claude-sitio">¿Dónde lo subes?</label><select id="claude-sitio">${sitios.map(([x, t]) => `<option value="${esc(x)}"${x === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div></section>
      ${subida(c, a)}
      <p class="pista"><a href="#/${esc(cs)}${as ? `/${esc(as)}` : ''}">Ver los materiales de ${esc(a ? a.carpeta : nombreCurso(c))} ›</a></p>`;
    document.getElementById('claude-sitio').onchange = (e) => { pref.set('claude-sitio', e.target.value); ruta(true); };
    activarSubida(c, a);
  } });
}
