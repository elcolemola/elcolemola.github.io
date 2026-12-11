// preparar.js — Zona del profe: programaciones (con el currículo de Asturias), banco de actividades, rúbricas y plantillas.
// Todo se guarda en la sala de profes (privada).

// ---------- Currículo de Asturias (Decreto 57/2022), se carga solo cuando hace falta ----------
let CURR = null;
async function cargarCurriculo() {
  if (!CURR) {
    const r = await fetch('curriculo-asturias.json');
    if (!r.ok) throw new Error('No se ha podido cargar el currículo.');
    CURR = await r.json();
  }
  return CURR;
}
const areaDe = (asig) => (CURR && asig ? CURR.areas.find((a) => slug(a.id) === asig) || CURR.areas.find((a) => asig.startsWith(slug(a.id))) : null);
const cicloDe = (cs) => { const i = COLE.cursos.findIndex((c) => c.slug === cs); return i < 0 ? 0 : Math.ceil((i + 1) / 2); };
const criteriosDe = (area, ciclo) => (area?.competencias || []).flatMap((c) => (c.criterios?.[ciclo] || []).map((x) => ({ ...x, ce: c.n })));
const saberesDe = (area, ciclo) => area?.saberes?.[ciclo] || [];

// Campos de formulario dentro de la página (no en la ventana de diálogo)
function campoZP(f) {
  const id = `zp-${f.name}`;
  let c;
  if (f.type === 'select') c = `<select id="${id}" name="${f.name}">${f.options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(f.value ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') c = `<textarea id="${id}" name="${f.name}" rows="${f.rows || 4}">${esc(f.value || '')}</textarea>`;
  else c = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''} autocomplete="off">`;
  return `<div class="campo${f.ancho ? ' ancho' : ''}"><label for="${id}">${esc(f.label)}${f.optional ? ' <span class="opc">(opcional)</span>' : ''}</label>${c}${f.help ? `<small class="ayuda">${esc(f.help)}</small>` : ''}</div>`;
}
const valor = ($f, n) => ($f.querySelector(`[name="${n}"]`)?.value || '').trim();
const marcados = ($f, n) => [...$f.querySelectorAll(`[name="${n}"]:checked`)].map((x) => x.value);
const parrafos = (t) => esc(t || '').split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const lineasLista = (t) => (t || '').split('\n').map((l) => l.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean);

// ---------- 📘 Programaciones / situaciones de aprendizaje ----------
const PG = { lista: [], ver: 'mias' };
const INSTRUMENTOS = ['Observación directa', 'Rúbrica', 'Lista de cotejo', 'Cuaderno de clase', 'Producciones del alumnado', 'Prueba escrita', 'Prueba oral', 'Portfolio', 'Autoevaluación', 'Coevaluación', 'Diario de aprendizaje'];
async function paginaProgramaciones(id) {
  await paginaZP('programaciones', { miga: id ? (id === 'nueva' ? 'Nueva' : 'Programación') : null, pintar: async ($c, vigente) => {
    const [d] = await Promise.all([run(() => Nube.sala.json('programaciones.json', { lista: [] })), cargarCurriculo()]);
    if (!vigente()) return;
    PG.lista = d.lista || [];
    if (!id) return pintarListaPG();
    const p = id === 'nueva' ? { id: '', titulo: '', curso: '', asig: '', trimestre: '1', sesiones: '', fechas: '', descripcion: '', producto: '', comp: [], crit: [], sab: [], actividades: [{ titulo: '', sesiones: '', desc: '' }], metodologia: '', recursos: '', instrumentos: [], evaluacion: '', diversidad: '' } : PG.lista.find((x) => x.id === id);
    if (!p) { $c.innerHTML = '<div class="vacio"><span>🧭</span><p>Esa programación ya no existe.</p><p><a class="boton principal" href="#/programaciones">Ver las programaciones</a></p></div>'; return; }
    pintarEditorPG(p);
  } });
}
function pintarListaPG() {
  const $c = document.getElementById('zp-cuerpo');
  const l = PG.lista.filter((p) => PG.ver === 'todas' || p.autor === yo().id).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  $c.innerHTML = `<div class="herramientas"><div class="chips"><button class="chip${PG.ver === 'mias' ? ' on' : ''}" type="button" data-pg-ver="mias">Las mías</button><button class="chip${PG.ver === 'todas' ? ' on' : ''}" type="button" data-pg-ver="todas">De todos los profes</button></div>
      <a class="boton principal" href="#/programaciones/nueva">➕ Nueva programación</a></div>
    ${l.length ? `<ul class="zp-tarjetas">${l.map((p) => { const a = asignatura(p.asig); return `<li><a class="zp-tarjeta" href="#/programaciones/${esc(p.id)}" style="--a:${a?.color || '#118ab2'}">
      <span class="emoji">${esc(a?.icono || '📘')}</span><span><b>${esc(p.titulo || 'Sin título')}</b><small>${esc([nomCurso(p.curso), nomAsig(p.asig), p.trimestre ? `${p.trimestre}.º trimestre` : ''].filter(Boolean).join(' · '))}</small><small>${esc(p.por || '')} · ${esc(fmtFecha(p.fecha))}</small></span></a></li>`; }).join('')}</ul>`
    : `<div class="vacio"><span>📘</span><p>${PG.ver === 'mias' ? 'Todavía no tienes programaciones.' : 'Todavía no hay programaciones.'}</p><p class="pista">Elige curso y asignatura y la web te muestra sus competencias, criterios y saberes del currículo de Asturias para marcarlos.</p></div>`}`;
}
function pintarEditorPG(p) {
  const $c = document.getElementById('zp-cuerpo'), mio = !p.id || puedeZP(p);
  PG.actual = structuredClone(p);
  $c.innerHTML = `<form id="pg-form" class="zp-form${mio ? '' : ' solo-ver'}">
    ${mio ? '' : `<p class="pista zp-ayuda">👀 Es de ${esc(p.por)}. Puedes verla, imprimirla o duplicarla para tener tu copia.</p>`}
    <section class="panel"><h2>1. Datos</h2><div class="zp-rejilla">
      ${campoZP({ name: 'titulo', label: 'Título de la situación de aprendizaje', value: p.titulo, ancho: true })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: p.curso, options: opCursos('— Elige —') })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: p.asig, options: opAsigs('— Elige —') })}
      ${campoZP({ name: 'trimestre', label: 'Trimestre', type: 'select', value: p.trimestre, options: [['1', '1.º'], ['2', '2.º'], ['3', '3.º']] })}
      ${campoZP({ name: 'sesiones', label: 'Sesiones', type: 'number', value: p.sesiones, min: 1, max: 99, optional: true })}
      ${campoZP({ name: 'fechas', label: 'Fechas', value: p.fechas, optional: true })}</div></section>
    <section class="panel"><h2>2. Descripción</h2>
      ${campoZP({ name: 'descripcion', label: 'Contexto y reto que se plantea al alumnado', type: 'textarea', value: p.descripcion, rows: 5 })}
      ${campoZP({ name: 'producto', label: 'Producto final', value: p.producto, optional: true })}</section>
    <section class="panel"><h2>3. Currículo <small class="opc">Decreto 57/2022 del Principado de Asturias</small></h2><div id="pg-curr"></div></section>
    <section class="panel"><h2>4. Secuencia de actividades</h2><ol class="pg-acts" id="pg-acts"></ol>
      ${mio ? '<button class="boton peque" type="button" data-pg-act-mas>➕ Añadir actividad</button>' : ''}</section>
    <section class="panel"><h2>5. Metodología y recursos</h2>
      ${campoZP({ name: 'metodologia', label: 'Metodología y organización', type: 'textarea', value: p.metodologia, rows: 5 })}
      ${mio ? '<p><button class="boton mini" type="button" data-pg-metodo>📚 Traer las orientaciones del currículo de esta área</button></p>' : ''}
      ${campoZP({ name: 'recursos', label: 'Recursos y materiales', type: 'textarea', value: p.recursos, rows: 3, optional: true })}</section>
    <section class="panel"><h2>6. Evaluación</h2>
      <p class="zp-sub">Instrumentos</p><div class="checks pg-instr">${INSTRUMENTOS.map((x) => `<label><input type="checkbox" name="instrumentos" value="${esc(x)}"${(p.instrumentos || []).includes(x) ? ' checked' : ''}> ${esc(x)}</label>`).join('')}</div>
      ${campoZP({ name: 'evaluacion', label: 'Cómo se evalúa y se califica', type: 'textarea', value: p.evaluacion, rows: 3, optional: true })}</section>
    <section class="panel"><h2>7. Atención a la diversidad</h2>
      ${campoZP({ name: 'diversidad', label: 'Medidas (DUA, apoyos, adaptaciones…)', type: 'textarea', value: p.diversidad, rows: 3, optional: true })}</section>
    <div class="zp-pie-fijo">
      ${mio ? '<button class="boton principal" type="submit">💾 Guardar</button>' : ''}
      ${botonesDoc().replace('<div class="acciones zp-salida">', '').replace(/<\/div>$/, '')}
      ${p.id ? '<button class="boton" type="button" data-pg-duplicar>📑 Duplicar</button>' : ''}
      ${p.id && mio ? '<button class="boton peligro" type="button" data-pg-borrar>🗑️ Borrar</button>' : ''}
      <span class="zp-estado" id="pg-estado"></span></div>
  </form>`;
  pintarActsPG(p.actividades || []);
  pintarCurrPG();
  const $f = document.getElementById('pg-form');
  if (!mio) $f.querySelectorAll('input,select,textarea').forEach((x) => (x.disabled = true));
  $f.addEventListener('input', () => { document.getElementById('pg-estado').textContent = '● Sin guardar'; });
  $f.addEventListener('change', (e) => { if (e.target.name === 'curso' || e.target.name === 'asig') { leerPG(); pintarCurrPG(); } });
  $f.onsubmit = (e) => { e.preventDefault(); guardarPG(); };
  activarSalida($f, () => { leerPG(); return { nombre: `Programación - ${PG.actual.titulo || 'sin título'}`, html: docPG(PG.actual) }; }, { carpeta: 'Programaciones' });
}
function pintarActsPG(acts) {
  document.getElementById('pg-acts').innerHTML = acts.map((a, i) => `<li class="pg-act">
    <div class="zp-rejilla"><div class="campo ancho"><label>Actividad ${i + 1}</label><input name="act-titulo" value="${esc(a.titulo)}" aria-label="Título de la actividad ${i + 1}"></div>
    <div class="campo"><label>Sesiones</label><input name="act-sesiones" type="number" min="0" max="40" value="${esc(a.sesiones)}" aria-label="Sesiones de la actividad ${i + 1}"></div></div>
    <textarea name="act-desc" rows="2" aria-label="Qué se hace en la actividad ${i + 1}">${esc(a.desc)}</textarea>
    ${PG.actual && (!PG.actual.id || puedeZP(PG.actual)) ? `<button class="boton mini peligro" type="button" data-pg-act-quitar="${i}" aria-label="Quitar la actividad ${i + 1}">✕ Quitar</button>` : ''}</li>`).join('');
}
function pintarCurrPG() {
  const p = PG.actual, $d = document.getElementById('pg-curr'), area = areaDe(p.asig), ciclo = cicloDe(p.curso);
  if (!p.curso || !p.asig) { $d.innerHTML = '<p class="pista">Elige el <b>curso</b> y el <b>área</b> y aquí aparecerán sus competencias específicas, criterios de evaluación y saberes básicos para marcarlos.</p>'; return; }
  if (!area || !ciclo) { $d.innerHTML = '<p class="pista">Esta área no está en el currículo oficial (o es una tutoría). Puedes escribir los criterios en la descripción.</p>'; return; }
  const ck = (n, v, on, txt) => `<label class="pg-check"><input type="checkbox" name="${n}" value="${esc(v)}"${on ? ' checked' : ''}> <span>${txt}</span></label>`;
  const crits = criteriosDe(area, ciclo), sabs = saberesDe(area, ciclo);
  $d.innerHTML = `<p class="pista">${esc(area.nombre)} · ${ciclo}.º ciclo. Marca lo que trabajas en esta situación de aprendizaje.</p>
    <details class="pg-bloque" open><summary>Competencias específicas</summary>${area.competencias.map((c) => ck('comp', c.n, p.comp.includes(String(c.n)), `<b>CE${c.n}.</b> ${esc(c.enunciado)} <small>${esc((c.descriptores || []).join(', '))}</small>`)).join('')}</details>
    <details class="pg-bloque" open><summary>Criterios de evaluación (${ciclo}.º ciclo)</summary>${area.competencias.map((c) => { const l = crits.filter((x) => x.ce === c.n); return l.length ? `<p class="zp-sub">CE${c.n}</p>${l.map((x) => ck('crit', x.cod, p.crit.includes(x.cod), `<b>${esc(x.cod)}</b> ${esc(x.texto)}`)).join('')}` : ''; }).join('')}</details>
    <details class="pg-bloque"><summary>Saberes básicos (${ciclo}.º ciclo)</summary>${sabs.map((b) => `<p class="zp-sub">${esc(b.letra)}. ${esc(b.nombre)}</p>${b.items.map((x) => ck('sab', x.cod, p.sab.includes(x.cod), `<b>${esc(x.cod)}</b> ${x.sub ? `<i>${esc(x.sub)}:</i> ` : ''}${esc(x.texto)}`)).join('')}`).join('')}</details>`;
  if (p.id && !puedeZP(p)) $d.querySelectorAll('input').forEach((x) => (x.disabled = true));
}
function leerPG() {
  const $f = document.getElementById('pg-form');
  if (!$f) return PG.actual;
  const p = PG.actual;
  for (const n of ['titulo', 'curso', 'asig', 'trimestre', 'sesiones', 'fechas', 'descripcion', 'producto', 'metodologia', 'recursos', 'evaluacion', 'diversidad']) p[n] = valor($f, n);
  p.instrumentos = marcados($f, 'instrumentos');
  if (document.querySelector('#pg-curr input')) { p.comp = marcados($f, 'comp'); p.crit = marcados($f, 'crit'); p.sab = marcados($f, 'sab'); }
  const t = [...$f.querySelectorAll('[name="act-titulo"]')], s = [...$f.querySelectorAll('[name="act-sesiones"]')], d = [...$f.querySelectorAll('[name="act-desc"]')];
  p.actividades = t.map((x, i) => ({ titulo: x.value.trim(), sesiones: s[i].value, desc: d[i].value.trim() }));
  return p;
}
async function guardarPG() {
  const p = leerPG();
  if (!p.titulo) return toast('Escribe el título.', true);
  const nuevo = !p.id;
  if (nuevo) Object.assign(p, { id: nuevoId(), ...firma() });
  p.fecha = ahoraISO();
  try {
    PG.lista = (await zpGuardar('programaciones.json', { lista: [] }, (d) => ({ lista: nuevo ? [...(d.lista || []), p] : (d.lista || []).map((x) => (x.id === p.id ? p : x)) }), `${nuevo ? 'Nueva programación' : 'Cambia la programación'} «${p.titulo}»`)).lista;
    toast('📘 Programación guardada.');
    if (nuevo) { history.replaceState(null, '', `#/programaciones/${p.id}`); paginaPintada = `programaciones/${p.id}`; pintarEditorPG(p); }
    document.getElementById('pg-estado').textContent = '✅ Guardada';
  } catch (e) { if (nuevo) p.id = ''; toast(e.message, true); }
}
function docPG(p) {
  const area = areaDe(p.asig), ciclo = cicloDe(p.curso), crits = criteriosDe(area, ciclo), sabs = saberesDe(area, ciclo).flatMap((b) => b.items);
  const comps = (area?.competencias || []).filter((c) => p.comp.includes(String(c.n)));
  const acts = (p.actividades || []).filter((a) => a.titulo || a.desc);
  const sec = (t, html) => (html ? `<h2>${t}</h2>${html}` : '');
  return docCompleto(p.titulo || 'Programación', `${cabDoc(`Programación de aula · ${esc(nomCurso(p.curso))}`, `${esc(nomAsig(p.asig))}${p.trimestre ? ` · ${esc(p.trimestre)}.º trimestre` : ''}`)}
    <h1>${esc(p.titulo || 'Situación de aprendizaje')}</h1>
    <table><tr><th style="width:32%">Curso</th><td>${esc(nomCurso(p.curso))}</td></tr><tr><th>Área</th><td>${esc(nomAsig(p.asig))}</td></tr>
      <tr><th>Temporalización</th><td>${esc([p.trimestre ? `${p.trimestre}.º trimestre` : '', p.sesiones ? `${p.sesiones} sesiones` : '', p.fechas].filter(Boolean).join(' · '))}</td></tr>
      ${p.producto ? `<tr><th>Producto final</th><td>${esc(p.producto)}</td></tr>` : ''}</table>
    ${sec('Descripción', parrafos(p.descripcion))}
    ${sec('Competencias específicas', comps.length ? `<ul>${comps.map((c) => `<li><b>CE${c.n}.</b> ${esc(c.enunciado)} <span class="peque">(${esc((c.descriptores || []).join(', '))})</span></li>`).join('')}</ul>` : '')}
    ${sec('Criterios de evaluación', p.crit.length ? `<ul>${crits.filter((x) => p.crit.includes(x.cod)).map((x) => `<li><b>${esc(x.cod)}</b> ${esc(x.texto)}</li>`).join('')}</ul>` : '')}
    ${sec('Saberes básicos', p.sab.length ? `<ul>${sabs.filter((x) => p.sab.includes(x.cod)).map((x) => `<li><b>${esc(x.cod)}</b> ${esc(x.texto)}</li>`).join('')}</ul>` : '')}
    ${sec('Secuencia de actividades', acts.length ? `<table><tr><th style="width:8mm">#</th><th>Actividad</th><th style="width:18mm">Sesiones</th></tr>${acts.map((a, i) => `<tr><td>${i + 1}</td><td><b>${esc(a.titulo)}</b>${a.desc ? `<br>${esc(a.desc).replace(/\n/g, '<br>')}` : ''}</td><td>${esc(a.sesiones)}</td></tr>`).join('')}</table>` : '')}
    ${sec('Metodología', parrafos(p.metodologia))}${sec('Recursos', parrafos(p.recursos))}
    ${sec('Evaluación', (p.instrumentos.length ? `<p><b>Instrumentos:</b> ${esc(p.instrumentos.join(', '))}.</p>` : '') + parrafos(p.evaluacion))}
    ${sec('Atención a la diversidad', parrafos(p.diversidad))}
    <p class="pie">${esc(p.por || yo().nombre)} · Currículo: Decreto 57/2022, de 5 de agosto (BOPA 12-VIII-2022).</p>`);
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/programaciones')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-pg-ver]'))) { PG.ver = b.dataset.pgVer; pintarListaPG(); }
  else if (q('[data-pg-act-mas]')) { const p = leerPG(); p.actividades.push({ titulo: '', sesiones: '', desc: '' }); pintarActsPG(p.actividades); document.querySelectorAll('[name="act-titulo"]').item(p.actividades.length - 1)?.focus(); }
  else if ((b = q('[data-pg-act-quitar]'))) { const p = leerPG(); p.actividades.splice(+b.dataset.pgActQuitar, 1); pintarActsPG(p.actividades); document.getElementById('pg-estado').textContent = '● Sin guardar'; }
  else if (q('[data-pg-metodo]')) {
    const p = leerPG(), a = areaDe(p.asig);
    if (!a?.metodologia) return toast('Elige primero un área del currículo.', true);
    const t = document.querySelector('#pg-form [name="metodologia"]');
    t.value = (t.value.trim() ? t.value.trim() + '\n\n' : '') + a.metodologia.trim();
    document.getElementById('pg-estado').textContent = '● Sin guardar';
  } else if (q('[data-pg-duplicar]')) {
    const p = { ...structuredClone(leerPG()), id: '', titulo: `${PG.actual.titulo} (copia)` };
    history.replaceState(null, '', '#/programaciones/nueva'); paginaPintada = 'programaciones/nueva';
    pintarEditorPG(p); toast('📑 Es una copia: cambia lo que quieras y pulsa Guardar.');
  } else if (q('[data-pg-borrar]')) {
    const p = PG.actual;
    if (!(await dialogo({ title: '¿Borrar esta programación?', html: `<b>${esc(p.titulo)}</b>`, ok: 'Borrar', danger: true }))) return;
    try {
      PG.lista = (await zpGuardar('programaciones.json', { lista: [] }, (d) => ({ lista: (d.lista || []).filter((x) => x.id !== p.id) }), `Borra la programación «${p.titulo}»`)).lista;
      location.hash = '#/programaciones';
      toast('Programación borrada.', false, { texto: '↩️ Deshacer', fn: () => zpGuardar('programaciones.json', { lista: [] }, (d) => ({ lista: [...(d.lista || []), p] }), 'Recupera una programación').then(() => ruta(true)).catch((er) => toast(er.message, true)) });
    } catch (er) { toast(er.message, true); }
  }
});

// ---------- 🧩 Banco de actividades ----------
const AC = { lista: [], texto: '', curso: '', asig: '', mias: false };
const AGRUP = [['', '—'], ['individual', 'Individual'], ['parejas', 'Por parejas'], ['grupos', 'En grupos'], ['clase', 'Toda la clase']];
async function paginaActividades() {
  await paginaZP('actividades', { pintar: async ($c, vigente) => {
    const d = await run(() => Nube.sala.json('actividades.json', { lista: [] }));
    if (!vigente()) return;
    AC.lista = d.lista || [];
    $c.innerHTML = `<div class="herramientas">
        <label class="buscador mini"><span aria-hidden="true">🔎</span><input type="search" id="ac-buscar" placeholder="Buscar actividades…" aria-label="Buscar actividades" value="${esc(AC.texto)}"></label>
        <button class="boton principal" type="button" data-ac-nueva>➕ Nueva actividad</button></div>
      <div class="herramientas"><div class="chips"><button class="chip${AC.mias ? '' : ' on'}" type="button" data-ac-mias="0">Todas</button><button class="chip${AC.mias ? ' on' : ''}" type="button" data-ac-mias="1">Las mías</button></div>
        <label class="orden">Curso <select id="ac-curso">${opCursos('Todos').map(([v, t]) => `<option value="${esc(v)}"${v === AC.curso ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="orden">Área <select id="ac-asig">${opAsigs('Todas').map(([v, t]) => `<option value="${esc(v)}"${v === AC.asig ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
      <div id="ac-lista"></div>`;
    document.getElementById('ac-buscar').oninput = (e) => { AC.texto = e.target.value; pintarListaAC(); };
    document.getElementById('ac-curso').onchange = (e) => { AC.curso = e.target.value; pintarListaAC(); };
    document.getElementById('ac-asig').onchange = (e) => { AC.asig = e.target.value; pintarListaAC(); };
    pintarListaAC();
  } });
}
function pintarListaAC() {
  const $l = document.getElementById('ac-lista');
  if (!$l) return;
  const t = norm(AC.texto.trim());
  const l = AC.lista.filter((a) => (!AC.mias || a.autor === yo().id) && (!AC.curso || a.curso === AC.curso) && (!AC.asig || a.asig === AC.asig)
    && (!t || norm([a.titulo, a.descripcion, a.materiales, (a.etiquetas || []).join(' '), a.por].join(' ')).includes(t))).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  $l.innerHTML = l.length ? `<ul class="ac-lista">${l.map((a) => { const as = asignatura(a.asig); return `<li class="ac-item" style="--a:${as?.color || '#06a77d'}">
      <details><summary><span class="emoji peque">${esc(as?.icono || '🧩')}</span><span><b>${esc(a.titulo)}</b><small>${esc([nomCurso(a.curso), nomAsig(a.asig), AGRUP.find(([k]) => k === a.agrupamiento)?.[1], a.duracion].filter((x) => x && x !== '—').join(' · '))}</small></span></summary>
        <div class="ac-cuerpo">${a.descripcion ? `<div>${enlazar(a.descripcion)}</div>` : ''}${a.materiales ? `<p><b>Materiales:</b> ${enlazar(a.materiales)}</p>` : ''}
        ${(a.etiquetas || []).length ? `<p class="chips">${a.etiquetas.map((x) => `<span class="marca">#${esc(x)}</span>`).join(' ')}</p>` : ''}
        <p class="tb-pie">Por ${esc(a.por || '')} · ${esc(fmtFecha(a.fecha))}${a.origen ? ` · copiada de ${esc(a.origen)}` : ''}</p>
        <div class="mat-ops"><button class="boton mini" type="button" data-ac-imprimir="${esc(a.id)}">🖨️ Imprimir</button><button class="boton mini" type="button" data-ac-word="${esc(a.id)}">⬇️ Word</button>
          ${a.autor !== yo().id ? `<button class="boton mini" type="button" data-ac-copiar="${esc(a.id)}">📑 Copiar a lo mío</button>` : ''}
          ${puedeZP(a) ? `<button class="boton mini" type="button" data-ac-editar="${esc(a.id)}">✏️ Cambiar</button><button class="boton mini peligro" type="button" data-ac-borrar="${esc(a.id)}">🗑️ Borrar</button>` : ''}</div></div></details></li>`; }).join('')}</ul>`
    : `<div class="vacio"><span>🧩</span><p>${AC.lista.length ? 'No hay actividades con esos filtros.' : 'Todavía no hay actividades. Guarda las que te funcionan para que las usen otros profes.'}</p></div>`;
}
async function acCambiar(msg, fn) {
  try { AC.lista = (await zpGuardar('actividades.json', { lista: [] }, (d) => ({ lista: fn(d.lista || []) }), msg)).lista; pintarListaAC(); return true; }
  catch (e) { toast(e.message, true); return false; }
}
async function editarActividad(a) {
  const r = await dialogo({
    title: a?.id ? '✏️ Cambiar actividad' : '🧩 Nueva actividad',
    fields: [
      { name: 'titulo', label: 'Título', value: a?.titulo || '' },
      { name: 'curso', label: 'Curso', type: 'select', value: a?.curso || '', options: opCursos('Cualquiera'), optional: true },
      { name: 'asig', label: 'Área', type: 'select', value: a?.asig || '', options: opAsigs('Cualquiera'), optional: true },
      { name: 'agrupamiento', label: 'Cómo se trabaja', type: 'select', value: a?.agrupamiento || '', options: AGRUP, optional: true },
      { name: 'duracion', label: 'Duración', value: a?.duracion || '', optional: true },
      { name: 'descripcion', label: 'Qué se hace (pasos)', type: 'textarea', value: a?.descripcion || '' },
      { name: 'materiales', label: 'Materiales o enlaces', type: 'textarea', value: a?.materiales || '', optional: true },
      { name: 'etiquetas', label: 'Etiquetas (separadas por comas)', value: (a?.etiquetas || []).join(', '), optional: true },
    ], ok: 'Guardar', ancho: true,
  });
  if (!r) return;
  const datos = { titulo: r.titulo.slice(0, 120), curso: r.curso, asig: r.asig, agrupamiento: r.agrupamiento, duracion: r.duracion.slice(0, 40), descripcion: r.descripcion.slice(0, 5000), materiales: r.materiales.slice(0, 2000), etiquetas: r.etiquetas.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean).slice(0, 10), fecha: ahoraISO() };
  if (a?.id) { if (await acCambiar(`Cambia la actividad «${datos.titulo}»`, (l) => l.map((x) => (x.id === a.id ? { ...x, ...datos } : x)))) toast('Actividad cambiada.'); }
  else if (await acCambiar(`Nueva actividad «${datos.titulo}»`, (l) => [...l, { id: nuevoId(), ...datos, ...firma(), ...(a?.origen ? { origen: a.origen } : {}) }])) toast('🧩 Actividad guardada en el banco.');
}
const docActividad = (a) => docCompleto(a.titulo, `${cabDoc('Banco de actividades', esc([nomCurso(a.curso), nomAsig(a.asig)].filter(Boolean).join(' · ')))}<h1>${esc(a.titulo)}</h1>
  <p class="peque">${esc([AGRUP.find(([k]) => k === a.agrupamiento)?.[1], a.duracion].filter((x) => x && x !== '—').join(' · '))}</p>${parrafos(a.descripcion)}${a.materiales ? `<h2>Materiales</h2>${parrafos(a.materiales)}` : ''}<p class="pie">${esc(a.por || '')}</p>`);
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/actividades')) return;
  const q = (s) => e.target.closest(s);
  let b;
  const de = (id) => AC.lista.find((x) => x.id === id);
  if (q('[data-ac-nueva]')) editarActividad();
  else if ((b = q('[data-ac-mias]'))) { AC.mias = b.dataset.acMias === '1'; document.querySelectorAll('[data-ac-mias]').forEach((x) => x.classList.toggle('on', x === b)); pintarListaAC(); }
  else if ((b = q('[data-ac-editar]'))) editarActividad(de(b.dataset.acEditar));
  else if ((b = q('[data-ac-imprimir]'))) imprimirDoc(docActividad(de(b.dataset.acImprimir)));
  else if ((b = q('[data-ac-word]'))) { const a = de(b.dataset.acWord); descargarWord(`Actividad - ${a.titulo}`, docActividad(a)); }
  else if ((b = q('[data-ac-copiar]'))) { const a = de(b.dataset.acCopiar); editarActividad({ ...a, id: '', origen: a.por }); }
  else if ((b = q('[data-ac-borrar]'))) {
    const a = de(b.dataset.acBorrar);
    if (!a || !(await dialogo({ title: '¿Borrar esta actividad?', html: `<b>${esc(a.titulo)}</b>`, ok: 'Borrar', danger: true }))) return;
    if (await acCambiar(`Borra la actividad «${a.titulo}»`, (l) => l.filter((x) => x.id !== a.id))) toast('Actividad borrada.', false, { texto: '↩️ Deshacer', fn: () => acCambiar('Recupera una actividad', (l) => [...l, a]) });
  }
});

// ---------- 📏 Rúbricas y listas de cotejo ----------
const RB = { lista: [], actual: null };
const NIVELES_DEF = ['Excelente', 'Notable', 'Suficiente', 'Insuficiente'];
const FRASES_NIVEL = ['Lo consigue siempre y sin ayuda.', 'Lo consigue casi siempre.', 'Lo consigue a veces o con algo de ayuda.', 'Lo consigue con mucha ayuda.', 'Todavía no lo consigue.'];
async function paginaRubricas(id) {
  await paginaZP('rubricas', { miga: id ? (id === 'nueva' ? 'Nueva' : 'Rúbrica') : null, pintar: async ($c, vigente) => {
    const [d] = await Promise.all([run(() => Nube.sala.json('rubricas.json', { lista: [] })), cargarCurriculo()]);
    if (!vigente()) return;
    RB.lista = d.lista || [];
    if (!id) return pintarListaRB();
    const r = id === 'nueva' ? { id: '', titulo: '', curso: '', asig: '', tipo: 'rubrica', niveles: [...NIVELES_DEF], criterios: [{ texto: '', desc: ['', '', '', ''] }], filas: 25 } : RB.lista.find((x) => x.id === id);
    if (!r) { $c.innerHTML = '<div class="vacio"><span>🧭</span><p>Esa rúbrica ya no existe.</p><p><a class="boton principal" href="#/rubricas">Ver las rúbricas</a></p></div>'; return; }
    RB.actual = structuredClone(r);
    pintarEditorRB();
  } });
}
function pintarListaRB() {
  const l = [...RB.lista].sort((a, b) => (b.autor === yo().id) - (a.autor === yo().id) || (b.fecha || '').localeCompare(a.fecha || ''));
  document.getElementById('zp-cuerpo').innerHTML = `<div class="herramientas"><p class="pista">Rúbricas por niveles y listas de cotejo. Puedes traer los criterios de evaluación del currículo.</p>
      <a class="boton principal" href="#/rubricas/nueva">➕ Nueva rúbrica o lista</a></div>
    ${l.length ? `<ul class="zp-tarjetas">${l.map((r) => { const a = asignatura(r.asig); return `<li><a class="zp-tarjeta" href="#/rubricas/${esc(r.id)}" style="--a:${a?.color || '#e9a800'}">
      <span class="emoji">${r.tipo === 'cotejo' ? '☑️' : '📏'}</span><span><b>${esc(r.titulo || 'Sin título')}</b><small>${r.tipo === 'cotejo' ? 'Lista de cotejo' : 'Rúbrica'} · ${r.criterios.length} criterios${r.curso ? ` · ${esc(nomCurso(r.curso))}` : ''}${r.asig ? ` · ${esc(nomAsig(r.asig))}` : ''}</small><small>${esc(r.por || '')}</small></span></a></li>`; }).join('')}</ul>`
    : '<div class="vacio"><span>📏</span><p>Todavía no hay rúbricas.</p></div>'}`;
}
function pintarEditorRB() {
  const r = RB.actual, mio = !r.id || puedeZP(r), cot = r.tipo === 'cotejo';
  document.getElementById('zp-cuerpo').innerHTML = `<form id="rb-form" class="zp-form">
    ${mio ? '' : `<p class="pista zp-ayuda">👀 Es de ${esc(r.por)}. Puedes usarla, imprimirla o duplicarla para cambiarla.</p>`}
    <section class="panel"><div class="zp-rejilla">
      ${campoZP({ name: 'titulo', label: 'Título', value: r.titulo, ancho: true })}
      ${campoZP({ name: 'tipo', label: 'Tipo', type: 'select', value: r.tipo, options: [['rubrica', '📏 Rúbrica por niveles'], ['cotejo', '☑️ Lista de cotejo (sí / no)']] })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: r.curso, options: opCursos('—'), optional: true })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: r.asig, options: opAsigs('—'), optional: true })}
      ${cot ? campoZP({ name: 'filas', label: 'Filas para alumnos al imprimir', type: 'number', value: r.filas || 25, min: 1, max: 40 }) : campoZP({ name: 'nniveles', label: 'Niveles', type: 'select', value: r.niveles.length, options: [[2, '2'], [3, '3'], [4, '4'], [5, '5']] })}
    </div></section>
    <section class="panel"><h2>${cot ? 'Lo que se observa' : 'Criterios y niveles'}</h2>
      <div class="rb-scroll"><table class="rb-tabla"><thead><tr><th>Criterio</th>${cot ? '' : r.niveles.map((n, k) => `<th><input name="nivel" value="${esc(n)}" aria-label="Nivel ${k + 1}"></th>`).join('')}<th class="rb-op"></th></tr></thead>
      <tbody>${r.criterios.map((c, i) => `<tr><td><textarea name="crit" rows="3" aria-label="Criterio ${i + 1}">${esc(c.texto)}</textarea></td>
        ${cot ? '' : r.niveles.map((_, k) => `<td><textarea name="desc-${i}" rows="3" aria-label="Criterio ${i + 1}, ${esc(r.niveles[k])}">${esc(c.desc?.[k] || '')}</textarea></td>`).join('')}
        <td class="rb-op">${mio ? `<button class="boton mini peligro" type="button" data-rb-quitar="${i}" aria-label="Quitar el criterio ${i + 1}">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
      ${mio ? `<div class="acciones izq"><button class="boton peque" type="button" data-rb-mas>➕ Criterio</button><button class="boton peque" type="button" data-rb-curr>📚 Traer criterios del currículo</button>${cot ? '' : '<button class="boton peque" type="button" data-rb-frases>✨ Rellenar los niveles vacíos</button>'}</div>` : ''}</section>
    <div class="zp-pie-fijo">${mio ? '<button class="boton principal" type="submit">💾 Guardar</button>' : ''}
      ${botonesDoc().replace('<div class="acciones zp-salida">', '').replace(/<\/div>$/, '')}
      ${r.id ? '<button class="boton" type="button" data-rb-duplicar>📑 Duplicar</button>' : ''}${r.id && mio ? '<button class="boton peligro" type="button" data-rb-borrar>🗑️ Borrar</button>' : ''}
      <span class="zp-estado" id="rb-estado"></span></div></form>`;
  const $f = document.getElementById('rb-form');
  if (!mio) $f.querySelectorAll('input,select,textarea').forEach((x) => (x.disabled = true));
  $f.addEventListener('input', () => { document.getElementById('rb-estado').textContent = '● Sin guardar'; });
  $f.addEventListener('change', (e) => {
    if (e.target.name === 'tipo') { leerRB(); pintarEditorRB(); }
    else if (e.target.name === 'nniveles') {
      const n = +e.target.value, rr = leerRB();
      rr.niveles = n === 4 ? [...NIVELES_DEF] : n === 3 ? ['Conseguido', 'En proceso', 'No conseguido'] : n === 2 ? ['Conseguido', 'No conseguido'] : ['Excelente', 'Notable', 'Bien', 'Suficiente', 'Insuficiente'];
      rr.criterios.forEach((c) => { c.desc = Array.from({ length: n }, (_, k) => c.desc?.[k] || ''); });
      pintarEditorRB();
    }
  });
  $f.onsubmit = (e) => { e.preventDefault(); guardarRB(); };
  activarSalida($f, () => { leerRB(); return { nombre: `${r.tipo === 'cotejo' ? 'Lista de cotejo' : 'Rúbrica'} - ${r.titulo || 'sin título'}`, html: docRB(RB.actual) }; }, { carpeta: 'Rúbricas' });
}
function leerRB() {
  const $f = document.getElementById('rb-form'), r = RB.actual;
  if (!$f) return r;
  r.titulo = valor($f, 'titulo'); r.tipo = valor($f, 'tipo') || r.tipo; r.curso = valor($f, 'curso'); r.asig = valor($f, 'asig');
  if ($f.querySelector('[name="filas"]')) r.filas = Math.max(1, Math.min(40, +valor($f, 'filas') || 25));
  const niveles = [...$f.querySelectorAll('[name="nivel"]')].map((x) => x.value.trim());
  if (niveles.length) r.niveles = niveles;
  r.criterios = [...$f.querySelectorAll('[name="crit"]')].map((x, i) => ({ texto: x.value.trim(), desc: [...$f.querySelectorAll(`[name="desc-${i}"]`)].map((y) => y.value.trim()).concat(r.criterios[i]?.desc?.slice(niveles.length || 99) || []).slice(0, r.niveles.length) }));
  return r;
}
async function guardarRB() {
  const r = leerRB();
  if (!r.titulo) return toast('Escribe el título.', true);
  r.criterios = r.criterios.filter((c) => c.texto || c.desc.some(Boolean));
  if (!r.criterios.length) return toast('Añade al menos un criterio.', true);
  const nuevo = !r.id;
  if (nuevo) Object.assign(r, { id: nuevoId(), ...firma() });
  r.fecha = ahoraISO();
  try {
    RB.lista = (await zpGuardar('rubricas.json', { lista: [] }, (d) => ({ lista: nuevo ? [...(d.lista || []), r] : (d.lista || []).map((x) => (x.id === r.id ? r : x)) }), `${nuevo ? 'Nueva rúbrica' : 'Cambia la rúbrica'} «${r.titulo}»`)).lista;
    toast('📏 Guardada.');
    if (nuevo) { history.replaceState(null, '', `#/rubricas/${r.id}`); paginaPintada = `rubricas/${r.id}`; }
    pintarEditorRB();
    document.getElementById('rb-estado').textContent = '✅ Guardada';
  } catch (e) { if (nuevo) r.id = ''; toast(e.message, true); }
}
function docRB(r) {
  const crit = r.criterios.filter((c) => c.texto);
  const cab = cabDoc(esc([nomCurso(r.curso), nomAsig(r.asig)].filter(Boolean).join(' · ')), r.tipo === 'cotejo' ? 'Lista de cotejo' : 'Rúbrica');
  if (r.tipo === 'cotejo') {
    const n = r.filas || 25;
    return docCompleto(r.titulo, `${cab}<h1>${esc(r.titulo)}</h1><p class="peque">Marca ✓ si lo consigue, ✗ si no, o ~ si está en proceso. Fecha: ____________</p>
      <table class="cotejo"><tr><th style="width:8mm">#</th><th style="width:48mm">Alumno/a</th>${crit.map((_, i) => `<th style="text-align:center">${i + 1}</th>`).join('')}</tr>
      ${Array.from({ length: n }, (_, i) => `<tr><td>${i + 1}</td><td></td>${crit.map(() => '<td></td>').join('')}</tr>`).join('')}</table>
      <h3>Qué se observa</h3><ol>${crit.map((c) => `<li>${esc(c.texto)}</li>`).join('')}</ol>`, { horizontal: crit.length > 6, css: '.cotejo td{height:7.5mm;padding:0 2mm}' });
  }
  return docCompleto(r.titulo, `${cab}<div class="nombre"><span>Nombre:</span><span class="c">Fecha:</span></div><h1>${esc(r.titulo)}</h1>
    <table><tr><th style="width:24%">Criterio</th>${r.niveles.map((n) => `<th>${esc(n)}</th>`).join('')}</tr>
    ${crit.map((c) => `<tr><td><b>${esc(c.texto)}</b></td>${r.niveles.map((_, k) => `<td>${esc(c.desc?.[k] || '')}</td>`).join('')}</tr>`).join('')}</table>`, { horizontal: r.niveles.length > 3, css: 'td{font-size:10.5pt}' });
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/rubricas')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if (q('[data-rb-mas]')) { const r = leerRB(); r.criterios.push({ texto: '', desc: r.niveles.map(() => '') }); pintarEditorRB(); document.querySelectorAll('[name="crit"]').item(r.criterios.length - 1)?.focus(); }
  else if ((b = q('[data-rb-quitar]'))) { const r = leerRB(); r.criterios.splice(+b.dataset.rbQuitar, 1); pintarEditorRB(); document.getElementById('rb-estado').textContent = '● Sin guardar'; }
  else if (q('[data-rb-frases]')) {
    const r = leerRB(), n = r.niveles.length, idx = n === 2 ? [0, 4] : n === 3 ? [0, 2, 4] : n === 4 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4];
    let k = 0;
    r.criterios.forEach((c) => { c.desc = r.niveles.map((_, i) => c.desc[i] || ((k++, FRASES_NIVEL[idx[i]]))); });
    pintarEditorRB(); document.getElementById('rb-estado').textContent = k ? '● Sin guardar' : '';
    toast(k ? '✨ Rellenado. Cambia las frases para que se ajusten a cada criterio.' : 'No había niveles vacíos.');
  } else if (q('[data-rb-curr]')) {
    const r = leerRB(), area = areaDe(r.asig), ciclo = cicloDe(r.curso);
    if (!area || !ciclo) return toast('Elige primero el curso y un área del currículo.', true);
    const crits = criteriosDe(area, ciclo);
    const s = await dialogo({ title: `📚 Criterios de ${area.nombre} (${ciclo}.º ciclo)`, html: 'Marca los que quieras añadir.', fields: [{ name: 'c', label: 'Criterios de evaluación', type: 'checks', value: [], options: crits.map((x) => [x.cod, `${x.cod} ${x.texto}`]) }], ok: 'Añadir', ancho: true, validate: (v) => (v.c.length ? '' : 'Marca al menos uno.') });
    if (!s) return;
    r.criterios = r.criterios.filter((c) => c.texto || c.desc.some(Boolean));
    for (const cod of s.c) { const x = crits.find((y) => y.cod === cod); r.criterios.push({ texto: `${x.cod} ${x.texto}`, desc: r.niveles.map(() => '') }); }
    pintarEditorRB(); document.getElementById('rb-estado').textContent = '● Sin guardar';
  } else if (q('[data-rb-duplicar]')) {
    RB.actual = { ...structuredClone(leerRB()), id: '', titulo: `${RB.actual.titulo} (copia)` };
    history.replaceState(null, '', '#/rubricas/nueva'); paginaPintada = 'rubricas/nueva';
    pintarEditorRB(); toast('📑 Es una copia: cámbiala y pulsa Guardar.');
  } else if (q('[data-rb-borrar]')) {
    const r = RB.actual;
    if (!(await dialogo({ title: '¿Borrar esta rúbrica?', html: `<b>${esc(r.titulo)}</b>`, ok: 'Borrar', danger: true }))) return;
    try {
      RB.lista = (await zpGuardar('rubricas.json', { lista: [] }, (d) => ({ lista: (d.lista || []).filter((x) => x.id !== r.id) }), `Borra la rúbrica «${r.titulo}»`)).lista;
      location.hash = '#/rubricas';
      toast('Rúbrica borrada.', false, { texto: '↩️ Deshacer', fn: () => zpGuardar('rubricas.json', { lista: [] }, (d) => ({ lista: [...(d.lista || []), r] }), 'Recupera una rúbrica').then(() => ruta(true)).catch((er) => toast(er.message, true)) });
    } catch (er) { toast(er.message, true); }
  }
});

// ---------- 🗂️ Plantillas de documentos ----------
const TIPOS_REUNION = ['Claustro', 'Equipo docente', 'Equipo de ciclo', 'Comisión de coordinación pedagógica', 'Consejo escolar', 'Reunión con familias', 'Otra'];
const firmaLinea = (t) => `<div class="firma"><span>${esc(t)}</span></div>`;
const plBase = () => [
  { id: 'acta', emoji: '📝', titulo: 'Acta de reunión', campos: [
    { name: 'tipo', label: 'Reunión', type: 'select', options: TIPOS_REUNION.map((x) => [x, x]), value: 'Claustro' },
    { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'hora', label: 'Hora', type: 'time' }, { name: 'lugar', label: 'Lugar', optional: true },
    { name: 'asistentes', label: 'Asistentes (uno por línea)', type: 'textarea' }, { name: 'ausentes', label: 'No asisten', type: 'textarea', rows: 2, optional: true },
    { name: 'orden', label: 'Orden del día (un punto por línea)', type: 'textarea' }, { name: 'acuerdos', label: 'Desarrollo y acuerdos', type: 'textarea', rows: 8 },
    { name: 'fin', label: 'Hora de finalización', type: 'time', optional: true }, { name: 'secretario', label: 'Secretario/a', optional: true }, { name: 'presidente', label: 'Visto bueno (dirección o coordinación)', optional: true }],
    html: (v) => `${cabDoc('Acta', v.fecha ? esc(fmtDia(v.fecha)) : '')}<h1>Acta: ${esc(v.tipo)}</h1>
      <p>${v.fecha ? `El ${esc(new Date(v.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}` : 'En la fecha indicada'}${v.hora ? `, a las ${esc(v.hora)}` : ''}${v.lugar ? `, en ${esc(v.lugar)}` : ''}, se reúnen las personas que se indican para tratar el siguiente orden del día.</p>
      <h2>Asistentes</h2><ul>${lineasLista(v.asistentes).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${v.ausentes ? `<p><b>No asisten:</b> ${esc(lineasLista(v.ausentes).join(', '))}</p>` : ''}
      <h2>Orden del día</h2><ol>${lineasLista(v.orden).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h2>Desarrollo y acuerdos</h2>${parrafos(v.acuerdos)}
      <p>${v.fin ? `Sin más asuntos que tratar, se levanta la sesión a las ${esc(v.fin)}.` : 'Sin más asuntos que tratar, se levanta la sesión.'}</p>
      <div class="firma"><span>${esc(v.secretario || 'Secretario/a')}</span><span>Vº Bº ${esc(v.presidente || '')}</span></div>` },
  { id: 'convocatoria', emoji: '📣', titulo: 'Convocatoria de reunión', campos: [
    { name: 'tipo', label: 'Reunión', type: 'select', options: TIPOS_REUNION.map((x) => [x, x]), value: 'Claustro' },
    { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'hora', label: 'Hora', type: 'time' }, { name: 'lugar', label: 'Lugar' },
    { name: 'orden', label: 'Orden del día (un punto por línea)', type: 'textarea' }, { name: 'convoca', label: 'Convoca (nombre y cargo)' }],
    html: (v) => `${cabDoc('Convocatoria', esc(fmtFecha(Date.now())))}<h1>Convocatoria: ${esc(v.tipo)}</h1>
      <p>Se le convoca a la reunión de <b>${esc(v.tipo.toLowerCase())}</b> que tendrá lugar el <b>${v.fecha ? esc(new Date(v.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) : '___'}</b>${v.hora ? ` a las <b>${esc(v.hora)}</b>` : ''}${v.lugar ? ` en <b>${esc(v.lugar)}</b>` : ''}, con el siguiente orden del día:</p>
      <ol>${lineasLista(v.orden).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${firmaLinea(v.convoca || 'Firma')}` },
  { id: 'comunicado', emoji: '✉️', titulo: 'Comunicado a las familias', campos: [
    { name: 'curso', label: 'Para', type: 'select', options: [['', 'Todas las familias del cole'], ...COLE_CURSOS_PL()], optional: true },
    { name: 'asunto', label: 'Asunto' }, { name: 'texto', label: 'Texto', type: 'textarea', rows: 8 },
    { name: 'despedida', label: 'Despedida', value: 'Un saludo,' }, { name: 'firma', label: 'Firma (nombre y cargo)' }],
    html: (v) => `${cabDoc(v.curso ? `Familias de ${esc(nomCurso(v.curso))}` : 'A las familias', esc(fmtFecha(Date.now())))}<h1>${esc(v.asunto)}</h1><p>Estimadas familias:</p>${parrafos(v.texto)}<p>${esc(v.despedida)}</p>${firmaLinea(v.firma)}` },
  { id: 'autorizacion', emoji: '🚌', titulo: 'Autorización de salida', campos: [
    { name: 'actividad', label: 'Actividad' }, { name: 'curso', label: 'Curso', type: 'select', options: COLE_CURSOS_PL() },
    { name: 'lugar', label: 'Lugar' }, { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'salida', label: 'Hora de salida', type: 'time' }, { name: 'vuelta', label: 'Hora de vuelta', type: 'time' },
    { name: 'transporte', label: 'Transporte', optional: true }, { name: 'precio', label: 'Precio', optional: true }, { name: 'llevar', label: 'Qué tienen que llevar', type: 'textarea', rows: 2, optional: true },
    { name: 'limite', label: 'Entregar la autorización antes del', type: 'date', optional: true }, { name: 'firma', label: 'Firma (tutor/a o centro)' }],
    html: (v) => { const dia = v.fecha ? new Date(v.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) : '___'; return `${cabDoc(`Familias de ${esc(nomCurso(v.curso))}`, esc(fmtFecha(Date.now())))}<h1>${esc(v.actividad)}</h1>
      <p>Estimadas familias: el <b>${esc(dia)}</b> el alumnado de <b>${esc(nomCurso(v.curso))}</b> realizará la actividad <b>${esc(v.actividad)}</b>${v.lugar ? ` en <b>${esc(v.lugar)}</b>` : ''}.</p>
      <table><tr><th>Salida</th><td>${esc(v.salida || '—')}</td><th>Vuelta</th><td>${esc(v.vuelta || '—')}</td></tr>${v.transporte || v.precio ? `<tr><th>Transporte</th><td>${esc(v.transporte || '—')}</td><th>Precio</th><td>${esc(v.precio || '—')}</td></tr>` : ''}</table>
      ${v.llevar ? `<p><b>Tienen que llevar:</b> ${esc(v.llevar)}</p>` : ''}<p>Para poder participar es necesario entregar la autorización firmada${v.limite ? ` antes del <b>${esc(fmtDia(v.limite))}</b>` : ''}.</p>${firmaLinea(v.firma)}
      <div class="recorte"><p class="peque">✂ Recortar y entregar</p><h3>Autorización: ${esc(v.actividad)} (${esc(dia)})</h3>
      <p>D./D.ª ________________________________________________ con DNI ______________, como madre, padre o tutor/a legal del alumno/a ________________________________________________ de ${esc(nomCurso(v.curso))},</p>
      <p>☐ <b>AUTORIZO</b> &nbsp;&nbsp; ☐ <b>NO AUTORIZO</b> &nbsp; a que participe en la actividad.</p>
      <p>Teléfono de contacto: ____________________</p><div class="firma"><span>Fecha y firma</span></div></div>`; } },
  { id: 'solicitud', emoji: '📨', titulo: 'Solicitud o escrito', campos: [
    { name: 'para', label: 'Dirigido a', value: 'Dirección del centro' }, { name: 'asunto', label: 'Asunto' }, { name: 'texto', label: 'Expone y solicita', type: 'textarea', rows: 8 }, { name: 'firma', label: 'Firma (nombre)' }],
    html: (v) => `${cabDoc(esc(v.para), esc(fmtFecha(Date.now())))}<h1>${esc(v.asunto)}</h1>${parrafos(v.texto)}${firmaLinea(v.firma)}` },
];
function COLE_CURSOS_PL() { return COLE ? COLE.cursos.map((c) => [c.slug, nombreCurso(c)]) : []; }
const PL = { propias: [] };
// Plantillas propias: un texto con {{huecos}} que se convierten en campos
const huecosDe = (t) => [...new Set([...(t || '').matchAll(/\{\{\s*([^{}]{1,40}?)\s*\}\}/g)].map((m) => m[1]))];
function plantillaPropia(x) {
  return { id: x.id, emoji: x.emoji || '📄', titulo: x.titulo, propia: x, campos: huecosDe(x.texto).map((h, i) => ({ name: `h${i}`, label: h, type: /fecha/i.test(h) ? 'date' : /texto|observaci|descrip/i.test(h) ? 'textarea' : 'text' })),
    html: (v) => { const hs = huecosDe(x.texto); let t = esc(x.texto); hs.forEach((h, i) => { const val = v[`h${i}`]; const out = /fecha/i.test(h) && val ? fmtDia(val) : val; t = t.replace(new RegExp(`\\{\\{\\s*${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g'), out ? `<b>${esc(out)}</b>` : '________'); }); return `${cabDoc('', esc(fmtFecha(Date.now())))}<h1>${esc(x.titulo)}</h1>${t.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}`; } };
}
async function paginaPlantillas(id) {
  await paginaZP('plantillas', { miga: id ? 'Rellenar' : null, pintar: async ($c, vigente) => {
    const d = await run(() => Nube.sala.json('plantillas.json', { lista: [] }));
    if (!vigente()) return;
    PL.propias = d.lista || [];
    const base = plBase(), todas = [...base, ...PL.propias.map(plantillaPropia)];
    if (!id) {
      $c.innerHTML = `<h2 class="seccion">🗂️ Plantillas del cole</h2><ul class="asignaturas zp-herr">${base.map((p, i) => `<li><a href="#/plantillas/${p.id}" style="--a:${['#6c757d', '#3b8fe6', '#ef476f', '#06a77d', '#9b5de5'][i % 5]};--r:${(i % 2 ? 1 : -1) * 0.8}deg"><span class="emoji">${p.emoji}</span><strong>${esc(p.titulo)}</strong><small>Rellenar</small></a></li>`).join('')}</ul>
        <h2 class="seccion">✏️ Plantillas de los profes</h2>
        <p class="pista">Escribe un texto y pon entre dobles llaves lo que cambia cada vez, por ejemplo <code>{{Fecha}}</code> o <code>{{Curso}}</code>: al usarla, la web te pide rellenar esos huecos.</p>
        ${PL.propias.length ? `<ul class="filas">${PL.propias.map((x) => `<li><span class="fila-txt"><b>${esc(x.emoji || '📄')} ${esc(x.titulo)}</b><small>${huecosDe(x.texto).length} huecos · ${esc(x.por || '')}</small></span>
          <span class="fila-ops"><a class="boton mini principal" href="#/plantillas/${esc(x.id)}">Usar</a>${puedeZP(x) ? `<button class="boton mini" type="button" data-pl-editar="${esc(x.id)}">✏️</button><button class="boton mini peligro" type="button" data-pl-borrar="${esc(x.id)}" aria-label="Borrar">🗑️</button>` : ''}</span></li>`).join('')}</ul>` : ''}
        <p><button class="boton principal" type="button" data-pl-nueva>➕ Nueva plantilla</button></p>`;
      return;
    }
    const p = todas.find((x) => x.id === id);
    if (!p) { $c.innerHTML = '<div class="vacio"><span>🧭</span><p>Esa plantilla ya no existe.</p><p><a class="boton principal" href="#/plantillas">Ver las plantillas</a></p></div>'; return; }
    document.getElementById('zp-cuenta').textContent = `${p.emoji} ${p.titulo}`;
    const guardados = pref.get(`plantilla-${p.id}`, {});
    $c.innerHTML = `<div class="pl-rellenar"><form id="pl-form" class="panel zp-form">${p.campos.map((f) => campoZP({ ...f, value: guardados[f.name] ?? f.value ?? '' })).join('') || '<p class="pista">Esta plantilla no tiene huecos.</p>'}
        ${botonesDoc()}<p class="pista">Lo que escribas se recuerda en este dispositivo para la próxima vez.</p></form>
      <div class="pl-vista"><iframe id="pl-vista" title="Vista previa" sandbox="allow-same-origin"></iframe></div></div>`;
    const $f = document.getElementById('pl-form'), $v = document.getElementById('pl-vista');
    const datos = () => Object.fromEntries(p.campos.map((f) => [f.name, valor($f, f.name)]));
    const doc = () => docCompleto(p.titulo, p.html(datos()));
    const ver = () => { $v.srcdoc = doc(); pref.set(`plantilla-${p.id}`, datos()); };
    let t;
    $f.addEventListener('input', () => { clearTimeout(t); t = setTimeout(ver, 350); });
    $f.addEventListener('change', ver);
    $f.onsubmit = (e) => e.preventDefault();
    ver();
    activarSalida($f, () => ({ nombre: `${p.titulo}${datos().asunto ? ` - ${datos().asunto}` : datos().actividad ? ` - ${datos().actividad}` : datos().fecha ? ` - ${datos().fecha}` : ''}`, html: doc() }), { carpeta: 'Documentos' });
  } });
}
async function editarPlantilla(x) {
  const r = await dialogo({
    title: x ? '✏️ Cambiar plantilla' : '➕ Nueva plantilla',
    html: 'Pon entre dobles llaves lo que cambia cada vez: <code>{{Nombre del hueco}}</code>. Si el hueco lleva la palabra «fecha», se elegirá en un calendario.',
    fields: [{ name: 'titulo', label: 'Título', value: x?.titulo || '' }, { name: 'emoji', label: 'Dibujo', value: x?.emoji || '📄', list: ['📄', '📝', '✉️', '📣', '🚌', '📋', '🏫', '🎒', '📅'] },
      { name: 'texto', label: 'Texto', type: 'textarea', value: x?.texto || '' }],
    ok: 'Guardar', ancho: true, validate: (v) => (!v.titulo ? 'Escribe el título.' : !v.texto ? 'Escribe el texto.' : v.texto.length > 8000 ? 'Es demasiado largo.' : ''),
  });
  if (!r) return;
  const datos = { titulo: r.titulo.slice(0, 80), emoji: [...r.emoji].slice(0, 2).join('') || '📄', texto: r.texto, fecha: ahoraISO() };
  try {
    await zpGuardar('plantillas.json', { lista: [] }, (d) => ({ lista: x ? (d.lista || []).map((y) => (y.id === x.id ? { ...y, ...datos } : y)) : [...(d.lista || []), { id: nuevoId(), ...datos, ...firma() }] }), `${x ? 'Cambia' : 'Nueva'} plantilla «${datos.titulo}»`);
    toast('🗂️ Plantilla guardada.'); ruta(true);
  } catch (e) { toast(e.message, true); }
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/plantillas')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if (q('[data-pl-nueva]')) editarPlantilla();
  else if ((b = q('[data-pl-editar]'))) editarPlantilla(PL.propias.find((x) => x.id === b.dataset.plEditar));
  else if ((b = q('[data-pl-borrar]'))) {
    const x = PL.propias.find((y) => y.id === b.dataset.plBorrar);
    if (!x || !(await dialogo({ title: '¿Borrar esta plantilla?', html: `<b>${esc(x.titulo)}</b>`, ok: 'Borrar', danger: true }))) return;
    try { await zpGuardar('plantillas.json', { lista: [] }, (d) => ({ lista: (d.lista || []).filter((y) => y.id !== x.id) }), `Borra la plantilla «${x.titulo}»`); toast('Plantilla borrada.'); ruta(true); }
    catch (er) { toast(er.message, true); }
  }
});
