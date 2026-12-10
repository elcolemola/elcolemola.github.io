// cuaderno.js — Zona del profe: cuaderno del profe (grupos, notas, asistencia, competencias, observaciones y plano de clase).
// Son datos de alumnos (menores): se guardan SOLO en este dispositivo, nunca en Internet.
// Para no perderlos o pasarlos a otro dispositivo: copia de seguridad en un archivo cifrado con contraseña.

const CQ = { gid: null, vista: 'notas', tri: 1, fecha: null, alObs: '', modoPlano: 'colocar', rubricas: null };
const CQ_VISTAS = { notas: ['📊', 'Notas'], asistencia: ['✅', 'Asistencia'], competencias: ['🎯', 'Competencias'], obs: ['💬', 'Observaciones'], plano: ['🪑', 'Plano'], alumnos: ['⚙️', 'Alumnos'] };
// Aspecto de app de cuaderno: avatares con iniciales y un color por categoría
const CQ_PALETA = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];
const cqHash = (t) => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const cqIniciales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
const cqAvatar = (al, cls = '') => `<span class="cq-avatar ${cls}" style="--av:${CQ_PALETA[cqHash(al.id) % CQ_PALETA.length]}" aria-hidden="true">${esc(cqIniciales(al.nombre))}</span>`;
const cqAlumno = (al) => `<span class="cq-al-in">${cqAvatar(al)}<span>${esc(al.nombre)}</span></span>`;
const cqColorCat = (g, id) => CQ_PALETA[Math.max(0, g.cats.findIndex((c) => c.id === id)) % CQ_PALETA.length];
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/cuaderno/')) document.body.classList.remove('cq-app'); });
const CQ_ASIS = { F: ['❌', 'Falta'], R: ['⏰', 'Retraso'], J: ['📄', 'Justificada'] };
const CQ_OBS = { '+': ['👍', 'Positivo'], '-': ['👎', 'A mejorar'], n: ['📝', 'Nota'] };
const CQ_TRIS = [[1, '1.ª evaluación'], [2, '2.ª evaluación'], [3, '3.ª evaluación']];

// ---------- Guardar en el dispositivo ----------
const cqClave = () => 'cuaderno-' + (yo()?.id || 'x');
const cqDatos = () => { const d = pref.get(cqClave(), null); return d && d.v === 1 ? d : { v: 1, grupos: [] }; };
function cqGuardar(d) {
  try { localStorage.setItem('cole-' + cqClave(), JSON.stringify(d)); }
  catch { toast('No queda sitio en este dispositivo para el cuaderno. Haz una copia de seguridad y borra grupos antiguos.', true); return false; }
  if (!cqGuardar.pedido) { cqGuardar.pedido = true; navigator.storage?.persist?.().catch(() => {}); } // que el navegador no lo borre solo
  return true;
}
const cqGrupo = (d = cqDatos()) => d.grupos.find((x) => x.id === CQ.gid);
// Cambia el grupo abierto y lo guarda
function cqCambiar(fn) {
  const d = cqDatos(), g = cqGrupo(d);
  if (!g) return null;
  fn(g, d);
  g.cambiado = new Date().toISOString();
  return cqGuardar(d) ? g : null;
}
function cqNuevoGrupo({ nombre, curso, asig, alumnos = [] }) {
  return { id: nuevoId(), nombre, curso, asig, alumnos: alumnos.map((n) => ({ id: nuevoId(), nombre: n })),
    cats: [{ id: nuevoId(), nombre: 'Pruebas y exámenes', peso: 60 }, { id: nuevoId(), nombre: 'Trabajos y tareas', peso: 30 }, { id: nuevoId(), nombre: 'Actitud y participación', peso: 10 }],
    cols: [], notas: {}, asis: {}, obs: [], plano: { filas: 5, cols: 6, sitio: {} }, creado: new Date().toISOString() };
}

// ---------- Cálculos ----------
const cqMediaDe = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const cqFmt = (n) => (n == null ? '' : (Math.round(n * 10) / 10).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const cqColor = (n) => (n == null ? '' : n < 5 ? 'cq-mal' : n < 7 ? 'cq-medio' : 'cq-bien');
const cqNum = (t) => { const s = String(t ?? '').trim().replace(',', '.'); if (!s) return null; const n = Number(s); return Number.isFinite(n) ? n : NaN; };
// Nota de 0 a 10 de una columna para un alumno (con «solo», de algunos criterios de la rúbrica)
function cqNotaCol(g, c, al, solo) {
  const v = g.notas?.[c.id]?.[al];
  if (v == null) return null;
  if (c.tipo !== 'rub') return Math.max(0, Math.min(10, (v / (c.max || 10)) * 10));
  const hechos = (v || []).map((x, i) => [x, i]).filter(([x, i]) => x != null && x !== '' && x >= 0 && (!solo || solo.includes(i)));
  if (!hechos.length) return null;
  if (c.rub.tipo === 'cotejo') return (hechos.filter(([x]) => +x === 1).length / hechos.length) * 10;
  const n = c.rub.niveles.length;
  return cqMediaDe(hechos.map(([x]) => ((n - x) / n) * 10)); // el primer nivel es el mejor
}
// Media de una evaluación, con el peso de cada categoría (las categorías sin notas no cuentan)
function cqMediaTri(g, al, tri) {
  let suma = 0, pesos = 0;
  for (const cat of g.cats) {
    const ns = g.cols.filter((c) => c.tri === tri && c.cat === cat.id).map((c) => cqNotaCol(g, c, al)).filter((x) => x != null);
    if (ns.length && cat.peso > 0) { suma += cqMediaDe(ns) * cat.peso; pesos += cat.peso; }
  }
  return pesos ? suma / pesos : null;
}
const cqFinal = (g, al) => cqMediaDe(CQ_TRIS.map(([t]) => cqMediaTri(g, al, t)).filter((x) => x != null));
const cqColsTri = (g) => g.cols.filter((c) => CQ.tri === 'final' || c.tri === CQ.tri);

// ---------- Página ----------
async function paginaCuaderno(id) {
  CQ.gid = id || null;
  const g = id ? cqGrupo() : null;
  document.body.classList.toggle('cq-app', !!g);
  await paginaZP('cuaderno', { sala: false, miga: id ? (g?.nombre || 'Grupo') : null, pintar: async ($c) => {
    if (!id) return cqPintarInicio($c);
    if (!g) { $c.innerHTML = '<div class="vacio"><span>🧭</span><p>Ese grupo no está en este dispositivo.</p><p><a class="boton principal" href="#/cuaderno">📒 Ver mis grupos</a></p></div>'; return; }
    if (CQ.vista === 'competencias') await cargarCurriculo().catch(() => {});
    cqPintar();
  } });
}
const cqAvisoPrivado = () => `<p class="cq-privado">🔒 <b>Todo se guarda solo en este dispositivo.</b> No se sube a Internet ni lo ve nadie más. Haz copias de seguridad para no perderlo.</p>`;
function cqAvisoIos() {
  if (dispositivo() !== 'ios' || yaInstalada()) return '';
  return `<p class="cq-privado cq-ojo">⚠️ En iPhone y iPad, Safari puede borrar lo guardado en las webs que no usas en 7 días. <button class="boton mini" type="button" data-instalar>📲 Instala la app</button> y haz copias de seguridad.</p>`;
}
function cqAvisoCopia(d) {
  if (!d.grupos.length) return '';
  const ult = pref.get(cqClave() + '-copia', null), dias = ult ? Math.floor((Date.now() - new Date(ult)) / 86400000) : null;
  return `<section class="panel cq-copia"><div><h2>💾 Copia de seguridad</h2>
    <p class="pista">${ult ? `La última copia es ${dias === 0 ? 'de hoy' : dias === 1 ? 'de ayer' : `de hace ${dias} días`}.` : 'Todavía no has hecho ninguna copia.'}${dias == null || dias > 7 ? ' <b>Conviene hacer una.</b>' : ''} Se guarda en un archivo cifrado con la contraseña que elijas; sirve también para pasar el cuaderno a otro dispositivo.</p></div>
    <div class="acciones izq"><button class="boton principal peque" type="button" data-cq-copia>💾 Hacer copia</button><button class="boton peque" type="button" data-cq-restaurar>📂 Restaurar una copia</button></div></section>`;
}
function cqPintarInicio($c) {
  const d = cqDatos();
  const l = [...d.grupos].sort((a, b) => (b.cambiado || b.creado || '').localeCompare(a.cambiado || a.creado || ''));
  $c.innerHTML = `${cqAvisoPrivado()}${cqAvisoIos()}
    <h2 class="cq-sub">📒 Mis grupos</h2>
    <ul class="cq-grupos">${l.map((g) => { const a = asignatura(g.asig); return `<li><a class="cq-grupo" href="#/cuaderno/${esc(g.id)}" style="--acento:${a?.color || '#3b82f6'}">
      <span class="cq-grupo-ic">${a?.icono || '📒'}</span><b>${esc(g.nombre)}</b><small>${[nomCurso(g.curso), nomAsig(g.asig)].filter(Boolean).map(esc).join(' · ') || 'Sin curso ni área'}</small>
      <span class="cq-grupo-datos"><span title="Alumnos">👧 ${g.alumnos.length}</span><span title="Columnas de notas">📊 ${g.cols.length}</span><span title="Días con lista pasada">✅ ${Object.keys(g.asis).length}</span></span></a></li>`; }).join('')}
      <li><button class="cq-grupo cq-grupo-nuevo" type="button" data-cq-nuevo><span aria-hidden="true">＋</span><b>Nuevo grupo</b><small>Una clase y un área</small></button></li></ul>
    ${d.grupos.length ? '' : '<p class="pista">¿Tienes una copia de otro dispositivo? <button class="boton mini" type="button" data-cq-restaurar>📂 Restaurar una copia</button></p>'}
    ${cqAvisoCopia(d)}
    <input type="file" id="cq-archivo" accept=".cuaderno,application/json" hidden>`;
}
function cqPintar() {
  const g = cqGrupo(), $c = document.getElementById('zp-cuerpo');
  if (!g || !$c) return;
  const a = asignatura(g.asig), d = cqDatos();
  const conTri = ['notas', 'competencias'].includes(CQ.vista);
  $c.innerHTML = `<div class="cq-shell" style="--acento:${a?.color || '#3b82f6'}">
    <header class="cq-barra"><a class="cq-atras" href="#/cuaderno" title="Mis grupos" aria-label="Mis grupos">‹</a><span class="cq-icono-grupo" aria-hidden="true">${a?.icono || '📒'}</span>
      <div class="cq-titulo"><select id="cq-cambiar-grupo" aria-label="Cambiar de grupo">${d.grupos.map((x) => `<option value="${esc(x.id)}"${x.id === g.id ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
        <small>${[nomCurso(g.curso), nomAsig(g.asig)].filter(Boolean).map(esc).join(' · ')}${g.curso || g.asig ? ' · ' : ''}${g.alumnos.length} alumnos · 🔒 Solo en este dispositivo</small></div>
      <div class="cq-acciones"><button class="cq-btn" type="button" data-cq-csv title="Exportar las notas a Excel">📤<span>Excel</span></button><button class="cq-btn" type="button" data-cq-copia title="Copia de seguridad cifrada">💾<span>Copia</span></button></div></header>
    <nav class="cq-tabs" role="tablist">${Object.entries(CQ_VISTAS).map(([k, [e, t]]) => `<button type="button" role="tab" aria-selected="${k === CQ.vista}" class="cq-tab${k === CQ.vista ? ' on' : ''}" data-cq-vista="${k}"><span class="cq-tab-ic" aria-hidden="true">${e}</span><span>${t}</span></button>`).join('')}</nav>
    ${conTri ? `<div class="cq-seg" role="group" aria-label="Evaluación">${CQ_TRIS.map(([t]) => `<button type="button" class="${CQ.tri === t ? 'on' : ''}" aria-pressed="${CQ.tri === t}" data-cq-tri="${t}">${t}.ª Ev.</button>`).join('')}<button type="button" class="${CQ.tri === 'final' ? 'on' : ''}" aria-pressed="${CQ.tri === 'final'}" data-cq-tri="final">Final</button></div>` : ''}
    <div id="cq-vista"></div></div>`;
  if (!g.alumnos.length && CQ.vista !== 'alumnos') {
    document.getElementById('cq-vista').innerHTML = '<div class="cq-vacio-app"><span>👧</span><p>Este grupo no tiene alumnos todavía.</p><button class="cq-btn principal" type="button" data-cq-vista="alumnos">＋ Añadir alumnos</button></div>';
    return;
  }
  ({ notas: cqVistaNotas, asistencia: cqVistaAsistencia, competencias: cqVistaCompetencias, obs: cqVistaObs, plano: cqVistaPlano, alumnos: cqVistaAlumnos })[CQ.vista](g, document.getElementById('cq-vista'));
}

// ---------- Notas ----------
function cqVistaNotas(g, $v) {
  const fin = CQ.tri === 'final', cols = cqColsTri(g).sort((a, b) => a.tri - b.tri || (a.fecha || '').localeCompare(b.fecha || ''));
  const cat = (id) => g.cats.find((c) => c.id === id);
  const celda = (c, al) => {
    const n = cqNotaCol(g, c, al.id);
    if (c.tipo === 'rub') return `<td class="cq-c ${cqColor(n)}"><button type="button" class="cq-celda" data-cq-rub="${c.id}" data-al="${al.id}" aria-label="${esc(c.nombre)}, ${esc(al.nombre)}">${n == null ? '<span class="cq-mas">＋</span>' : cqFmt(n)}</button></td>`;
    const v = g.notas?.[c.id]?.[al.id];
    return `<td class="cq-c ${cqColor(n)}"><input class="cq-nota" inputmode="decimal" autocomplete="off" data-cq-col="${c.id}" data-al="${al.id}" value="${v == null ? '' : esc(String(v).replace('.', ','))}" aria-label="${esc(c.nombre)}, ${esc(al.nombre)}"></td>`;
  };
  const cabCol = (c) => `<th class="cq-th" style="--cat:${cqColorCat(g, c.cat)}"><button type="button" class="cq-col" data-cq-col-editar="${c.id}" title="${esc(c.nombre)}: toca para cambiarla o quitarla">
    <span class="cq-col-tipo">${c.tipo === 'rub' ? (c.rub.tipo === 'cotejo' ? '☑️' : '📏') : '🔢'}${c.fecha ? ` ${esc(fmtCorto(c.fecha))}` : ''}${c.crit?.length ? ` · 🎯${c.crit.length}` : ''}</span>
    <b>${esc(c.nombre)}</b><small>${esc(cat(c.cat)?.nombre || '')}${c.tipo !== 'rub' && (c.max || 10) !== 10 ? ` · /${c.max}` : ''}</small></button></th>`;
  const pildora = (x) => `<span class="cq-pildora ${cqColor(x)}">${cqFmt(x) || '—'}</span>`;
  $v.innerHTML = `<div class="cq-herr">${fin ? '<span class="pista">La nota final es la media de las evaluaciones que tienen notas.</span>' : '<button class="cq-btn principal" type="button" data-cq-col-nueva>＋ Columna</button>'}
      <div class="cq-leyenda">${g.cats.map((c) => `<span style="--cat:${cqColorCat(g, c.id)}"><i></i>${esc(c.nombre)} <b>${c.peso} %</b></span>`).join('')}</div></div>
    ${!fin && !cols.length ? `<div class="cq-vacio-app"><span>📊</span><p>Todavía no hay notas en la ${CQ.tri}.ª evaluación.</p><p class="pista">Crea una columna para cada examen, trabajo o actividad que evalúes.</p><button class="cq-btn principal" type="button" data-cq-col-nueva>＋ Crear la primera columna</button></div>` : `
    <div class="cq-hoja"><table class="cq-grid cq-con-n"><thead><tr><th class="cq-n">#</th><th class="cq-al">Alumno</th>
      ${fin ? CQ_TRIS.map(([, n]) => `<th class="cq-th" style="--cat:var(--acento)"><span class="cq-col"><b>${n}</b></span></th>`).join('') : cols.map(cabCol).join('')}
      <th class="cq-media">${fin ? 'Final' : 'Media'}</th></tr></thead>
      <tbody>${g.alumnos.map((al, i) => { const m = fin ? cqFinal(g, al.id) : cqMediaTri(g, al.id, CQ.tri); return `<tr><td class="cq-n">${i + 1}</td><th class="cq-al">${cqAlumno(al)}</th>
        ${fin ? CQ_TRIS.map(([t]) => { const x = cqMediaTri(g, al.id, t); return `<td class="cq-c ${cqColor(x)}">${cqFmt(x) || '—'}</td>`; }).join('') : cols.map((c) => celda(c, al)).join('')}
        <td class="cq-media" data-cq-media="${al.id}">${pildora(m)}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="pista cq-ayuda">${fin ? '' : 'Escribe la nota y pulsa Intro para bajar al siguiente. Toca el nombre de una columna para cambiarla. '}La media usa el peso de cada categoría.</p>`}`;
}
async function cqColumna(colId) {
  const g = cqGrupo(), c = colId ? g.cols.find((x) => x.id === colId) : null;
  if (CQ.rubricas == null) { try { CQ.rubricas = (await Nube.sala.json('rubricas.json', { lista: [] })).lista || []; } catch { CQ.rubricas = []; } }
  await cargarCurriculo().catch(() => {});
  const crits = criteriosDe(areaDe(g.asig), cicloDe(g.curso));
  const rubs = CQ.rubricas;
  const v = await dialogo({
    title: c ? `✏️ ${c.nombre}` : '➕ Nueva columna de notas', ancho: true,
    html: c?.tipo === 'rub' ? `<p class="pista">Se evalúa con la rúbrica «${esc(c.rub.titulo)}».</p>` : '',
    fields: [
      { name: 'nombre', label: 'Nombre', value: c?.nombre || '', placeholder: 'Examen tema 3, Proyecto del agua…' },
      { name: 'tri', label: 'Evaluación', type: 'select', value: String(c?.tri || (CQ.tri === 'final' ? 1 : CQ.tri)), options: CQ_TRIS.map(([t, n]) => [String(t), n]) },
      { name: 'cat', label: 'Categoría (para la media)', type: 'select', value: c?.cat || g.cats[0]?.id, options: g.cats.map((x) => [x.id, `${x.nombre} (${x.peso} %)`]) },
      { name: 'fecha', label: 'Fecha', type: 'date', value: c?.fecha || hoy(), optional: true },
      ...(c ? [] : [{ name: 'tipo', label: 'Cómo se evalúa', type: 'select', value: 'num', options: [['num', '🔢 Con un número'], ...rubs.map((r) => [`rub:${r.id}`, `${r.tipo === 'cotejo' ? '☑️' : '📏'} ${r.titulo || 'Rúbrica sin título'}`])],
        help: rubs.length ? 'Las rúbricas son las de «Rúbricas y listas de cotejo».' : 'Si creas rúbricas en «Rúbricas y listas de cotejo», podrás evaluar con ellas aquí.' }]),
      ...(!c || c.tipo !== 'rub' ? [{ name: 'max', label: 'Nota máxima (si es con número)', type: 'number', value: String(c?.max || 10) }] : []),
      ...(crits.length ? [{ name: 'crit', label: 'Criterios de evaluación que mide (para las competencias)', type: 'checks', value: c?.crit || [], options: crits.map((x) => [x.cod, `${x.cod} ${x.texto.length > 140 ? x.texto.slice(0, 140) + '…' : x.texto}`]) }] : []),
    ],
    check: c ? 'Quitar esta columna y todas sus notas' : undefined,
    ok: c ? 'Guardar' : 'Crear',
    validate: (x) => (!x.nombre ? 'Ponle un nombre.' : x.max != null && x.max !== '' && !(cqNum(x.max) > 0) ? 'La nota máxima tiene que ser un número mayor que 0.' : ''),
  });
  if (!v) return;
  if (c && v.check) {
    if (!(await dialogo({ title: `¿Quitar «${c.nombre}»?`, html: 'Se borran también todas sus notas. No se puede deshacer (salvo con una copia de seguridad).', ok: 'Quitar', danger: true }))) return;
    cqCambiar((gg) => { gg.cols = gg.cols.filter((x) => x.id !== c.id); delete gg.notas[c.id]; });
    toast('Columna quitada.');
    return cqPintar();
  }
  let crit = v.crit || [];
  const datos = { nombre: v.nombre, tri: +v.tri, cat: v.cat, fecha: v.fecha || '', ...(v.max != null ? { max: cqNum(v.max) || 10 } : {}) };
  if (!c && v.tipo?.startsWith('rub:')) {
    const r = rubs.find((x) => x.id === v.tipo.slice(4));
    datos.tipo = 'rub';
    datos.rub = { titulo: r.titulo, tipo: r.tipo, niveles: r.tipo === 'cotejo' ? ['Sí', 'No'] : [...r.niveles], criterios: r.criterios.filter((x) => x.texto).map((x) => ({ texto: x.texto })) };
    delete datos.max;
    // Si los criterios de la rúbrica vienen del currículo («1.2 …»), se marcan solos
    if (!crit.length) crit = [...new Set(datos.rub.criterios.map((x) => x.texto.match(/^(\d+\.\d+)\s/)?.[1]).filter((k) => crits.some((y) => y.cod === k)))];
  } else if (!c) datos.tipo = 'num';
  datos.crit = crit;
  cqCambiar((gg) => {
    if (c) Object.assign(gg.cols.find((x) => x.id === c.id), datos);
    else gg.cols.push({ id: nuevoId(), ...datos });
  });
  CQ.tri = datos.tri;
  cqPintar();
}
function cqGuardarNota($i) {
  const g = cqGrupo(), c = g?.cols.find((x) => x.id === $i.dataset.cqCol);
  if (!c) return;
  const n = cqNum($i.value), max = c.max || 10;
  if (Number.isNaN(n) || (n != null && (n < 0 || n > max))) { toast(`La nota tiene que ser un número entre 0 y ${String(max).replace('.', ',')}.`, true); $i.classList.add('cq-error'); return; }
  $i.classList.remove('cq-error');
  const gg = cqCambiar((x) => { x.notas[c.id] = x.notas[c.id] || {}; if (n == null) delete x.notas[c.id][$i.dataset.al]; else x.notas[c.id][$i.dataset.al] = n; });
  if (!gg) return;
  const nota = cqNotaCol(gg, c, $i.dataset.al), m = cqMediaTri(gg, $i.dataset.al, CQ.tri);
  $i.closest('td').className = `cq-c ${cqColor(nota)}`;
  const $m = document.querySelector(`[data-cq-media="${$i.dataset.al}"]`);
  if ($m) $m.innerHTML = `<span class="cq-pildora ${cqColor(m)}">${cqFmt(m) || '—'}</span>`;
}
async function cqEvaluarRubrica(colId, alId) {
  const g = cqGrupo(), c = g.cols.find((x) => x.id === colId), al = g.alumnos.find((x) => x.id === alId);
  if (!c || !al) return;
  const v0 = g.notas?.[c.id]?.[al.id] || [], cot = c.rub.tipo === 'cotejo';
  const v = await dialogo({
    title: `${cot ? '☑️' : '📏'} ${al.nombre}`, ancho: true,
    html: `<p class="pista">${esc(c.nombre)} · ${esc(c.rub.titulo)}</p>`,
    fields: c.rub.criterios.map((k, i) => ({ name: `k${i}`, label: k.texto, type: 'select', value: v0[i] == null ? '' : String(v0[i]),
      options: [['', '— Sin evaluar —'], ...(cot ? [['1', '✅ Sí'], ['0', '❌ No']] : c.rub.niveles.map((n, j) => [String(j), n]))] })),
    ok: 'Guardar', validate: () => '',
  });
  if (!v) return;
  const arr = c.rub.criterios.map((_, i) => (v[`k${i}`] === '' ? null : +v[`k${i}`]));
  cqCambiar((x) => { x.notas[c.id] = x.notas[c.id] || {}; if (arr.every((y) => y == null)) delete x.notas[c.id][al.id]; else x.notas[c.id][al.id] = arr; });
  cqPintar();
}
function cqExportar() {
  const g = cqGrupo(), cols = [...g.cols].sort((a, b) => a.tri - b.tri || (a.fecha || '').localeCompare(b.fecha || ''));
  const celda = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const cab = ['Alumno', ...cols.map((c) => `${c.tri}.ª · ${c.nombre}`), ...CQ_TRIS.map(([, n]) => `Media ${n}`), 'Final'];
  const filas = g.alumnos.map((al) => [al.nombre, ...cols.map((c) => cqFmt(cqNotaCol(g, c, al.id))), ...CQ_TRIS.map(([t]) => cqFmt(cqMediaTri(g, al.id, t))), cqFmt(cqFinal(g, al.id))]);
  cqDescargar(`notas-${slug(g.nombre)}.csv`, '﻿' + [cab, ...filas].map((f) => f.map(celda).join(';')).join('\r\n'), 'text/csv');
}
function cqDescargar(nombre, contenido, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ---------- Asistencia ----------
const CQ_ESTADOS = [['', 'P', 'Presente'], ['F', 'F', 'Falta'], ['R', 'R', 'Retraso'], ['J', 'J', 'Falta justificada']];
function cqVistaAsistencia(g, $v) {
  const f = CQ.fecha || hoy(), dia = g.asis[f];
  const dias = Object.keys(g.asis).sort();
  const cuenta = (al, t) => dias.filter((d) => g.asis[d][al] === t).length;
  const presentes = dia ? g.alumnos.filter((al) => !dia[al.id] || dia[al.id] === 'R').length : 0;
  $v.innerHTML = `<div class="cq-herr"><label class="cq-fecha"><span aria-hidden="true">📅</span><input type="date" id="cq-fecha" value="${f}" aria-label="Día"></label>
      <button class="cq-btn principal" type="button" data-cq-todos>✓ Todos presentes</button>
      <span class="cq-estado${dia ? ' ok' : ''}">${dia ? `● Lista pasada · ${presentes} de ${g.alumnos.length} en clase` : '○ Sin pasar lista'}</span>
      <span class="cq-leyenda">${CQ_ESTADOS.map(([, l, t]) => `<span><b class="cq-a cq-a-${l} on mini">${l}</b>${t}</span>`).join('')}</span></div>
    <div class="cq-hoja"><ul class="cq-filas">${g.alumnos.map((al, i) => { const e = dia?.[al.id] || ''; return `<li><span class="cq-n">${i + 1}</span>${cqAvatar(al)}<span class="cq-nombre">${esc(al.nombre)}</span>
      <span class="cq-asis-seg" role="group" aria-label="${esc(al.nombre)}">${CQ_ESTADOS.map(([k, l, t]) => { const on = !!dia && e === k; return `<button type="button" class="cq-a cq-a-${l}${on ? ' on' : ''}" data-cq-asis="${k}" data-al="${al.id}" aria-pressed="${on}" title="${t}">${l}</button>`; }).join('')}</span></li>`; }).join('')}</ul></div>
    <h3 class="cq-sub">📈 Resumen · ${dias.length} día${dias.length === 1 ? '' : 's'} con lista pasada</h3>
    <div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${CQ_ESTADOS.slice(1).map(([, l]) => `<th><span class="cq-a cq-a-${l} on mini">${l}</span> ${{ F: 'Faltas', R: 'Retrasos', J: 'Justificadas' }[l]}</th>`).join('')}<th>Asistencia</th></tr></thead>
      <tbody>${g.alumnos.map((al) => { const fl = cuenta(al.id, 'F') + cuenta(al.id, 'J'), pct = dias.length ? Math.round(((dias.length - fl) / dias.length) * 100) : null; return `<tr><th class="cq-al">${cqAlumno(al)}</th>${CQ_ESTADOS.slice(1).map(([k]) => `<td class="cq-num">${cuenta(al.id, k) || ''}</td>`).join('')}<td class="cq-num"><span class="cq-pildora ${pct == null ? '' : pct < 85 ? 'cq-mal' : pct < 95 ? 'cq-medio' : 'cq-bien'}">${pct == null ? '—' : pct + ' %'}</span></td></tr>`; }).join('')}</tbody></table></div>`;
}

// ---------- Competencias ----------
function cqVistaCompetencias(g, $v) {
  const area = areaDe(g.asig), ciclo = cicloDe(g.curso);
  if (!CURR) { $v.innerHTML = '<div class="vacio"><span>📡</span><p>No se ha podido cargar el currículo. Comprueba la conexión y vuelve a entrar.</p></div>'; return; }
  if (!area || !ciclo) { $v.innerHTML = '<div class="vacio"><span>🎯</span><p>Para ver las competencias, pon el curso y el área del grupo.</p><p><button class="boton principal" type="button" data-cq-vista="alumnos">⚙️ Alumnos y ajustes</button></p></div>'; return; }
  const cols = cqColsTri(g).filter((c) => c.crit?.length);
  const crits = criteriosDe(area, ciclo);
  const usados = crits.filter((k) => cols.some((c) => c.crit.includes(k.cod)));
  // En una rúbrica hecha con el currículo, cada criterio cuenta con su propio nivel
  const soloDe = (c, cod) => { if (c.tipo !== 'rub') return null; const i = c.rub.criterios.map((k, j) => (k.texto.startsWith(cod + ' ') ? j : -1)).filter((j) => j >= 0); return i.length ? i : null; };
  const notaCrit = (al, cod) => cqMediaDe(cols.filter((c) => c.crit.includes(cod)).map((c) => cqNotaCol(g, c, al, soloDe(c, cod))).filter((x) => x != null));
  const ces = area.competencias.filter((ce) => usados.some((k) => k.ce === ce.n));
  const notaCE = (al, n) => cqMediaDe(usados.filter((k) => k.ce === n).map((k) => notaCrit(al, k.cod)).filter((x) => x != null));
  const claves = Object.keys(CURR.competenciasClave).filter((K) => ces.some((ce) => ce.descriptores.some((d) => new RegExp(`^${K}\\d+$`).test(d))));
  const notaClave = (al, K) => cqMediaDe(ces.filter((ce) => ce.descriptores.some((d) => new RegExp(`^${K}\\d+$`).test(d))).map((ce) => notaCE(al, ce.n)).filter((x) => x != null));
  const td = (x) => `<td class="cq-c ${cqColor(x)}">${cqFmt(x) || '—'}</td>`;
  if (!usados.length) {
    $v.innerHTML = `<div class="cq-vacio-app"><span>🎯</span><p>Ninguna nota de ${CQ.tri === 'final' ? 'este curso' : 'esta evaluación'} está unida a criterios de evaluación.</p><p class="pista">En «📊 Notas», toca el nombre de una columna y marca qué criterios mide. Con las rúbricas hechas desde el currículo se marcan solos.</p><button class="cq-btn principal" type="button" data-cq-vista="notas">📊 Ir a las notas</button></div>`;
    return;
  }
  $v.innerHTML = `<p class="pista">${esc(area.nombre)} · ${ciclo}.º ciclo. La nota de cada criterio es la media de las notas que lo miden; la de cada competencia, la media de sus criterios.</p>
    <section class="panel"><h2>🎯 Competencias específicas</h2>
      <div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${ces.map((ce) => `<th title="${esc(ce.enunciado)}">CE ${ce.n}<small>${usados.filter((k) => k.ce === ce.n).map((k) => k.cod).join(', ')}</small></th>`).join('')}</tr></thead>
      <tbody>${g.alumnos.map((al) => `<tr><th class="cq-al">${cqAlumno(al)}</th>${ces.map((ce) => td(notaCE(al.id, ce.n))).join('')}</tr>`).join('')}</tbody></table></div>
      <details class="cq-detalle"><summary>Ver qué dice cada competencia</summary><ul>${ces.map((ce) => `<li><b>CE ${ce.n}.</b> ${esc(ce.enunciado)}</li>`).join('')}</ul></details></section>
    <section class="panel"><h2>🔑 Competencias clave</h2><p class="pista">Media de las competencias específicas que llevan algún descriptor de cada competencia clave.</p>
      <div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${claves.map((K) => `<th title="${esc(CURR.competenciasClave[K])}">${K}</th>`).join('')}</tr></thead>
      <tbody>${g.alumnos.map((al) => `<tr><th class="cq-al">${cqAlumno(al)}</th>${claves.map((K) => td(notaClave(al.id, K))).join('')}</tr>`).join('')}</tbody></table></div></section>
    <section class="panel"><h2>📋 Criterios de evaluación</h2>
      <div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${usados.map((k) => `<th title="${esc(k.texto)}">${k.cod}</th>`).join('')}</tr></thead>
      <tbody>${g.alumnos.map((al) => `<tr><th class="cq-al">${cqAlumno(al)}</th>${usados.map((k) => td(notaCrit(al.id, k.cod))).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}

// ---------- Observaciones ----------
function cqVistaObs(g, $v) {
  const n = (al, t) => g.obs.filter((o) => o.al === al && o.tipo === t).length;
  const lista = g.obs.filter((o) => !CQ.alObs || o.al === CQ.alObs).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 100);
  const alumno = (id) => g.alumnos.find((x) => x.id === id) || { id, nombre: '(alumno quitado)' };
  $v.innerHTML = `<div class="cq-herr"><span class="pista">Toca 👍 o 👎 para apuntarlo al momento, o 📝 para escribir una nota.</span></div>
    <div class="cq-hoja"><ul class="cq-filas">${g.alumnos.map((al, i) => `<li><span class="cq-n">${i + 1}</span>${cqAvatar(al)}<span class="cq-nombre">${esc(al.nombre)}</span>
      <span class="cq-contadores"><span class="cq-cont pos" title="Positivos">👍 ${n(al.id, '+')}</span><span class="cq-cont neg" title="A mejorar">👎 ${n(al.id, '-')}</span>${n(al.id, 'n') ? `<span class="cq-cont" title="Notas">📝 ${n(al.id, 'n')}</span>` : ''}</span>
      <span class="cq-botones">${Object.entries(CQ_OBS).map(([k, [ic, t]]) => `<button type="button" class="cq-obs-b" data-cq-obs="${k}" data-al="${al.id}" title="${t}" aria-label="${t} para ${esc(al.nombre)}">${ic}</button>`).join('')}</span></li>`).join('')}</ul></div>
    <div class="cq-herr"><h3 class="cq-sub">🗒️ Historial</h3><select id="cq-obs-al" class="cq-select" aria-label="Alumno"><option value="">Todos los alumnos</option>${g.alumnos.map((al) => `<option value="${al.id}"${CQ.alObs === al.id ? ' selected' : ''}>${esc(al.nombre)}</option>`).join('')}</select></div>
    <div class="cq-hoja">${lista.length ? `<ul class="cq-filas cq-historial">${lista.map((o) => `<li>${cqAvatar(alumno(o.al))}<span class="cq-obs-tipo">${CQ_OBS[o.tipo][0]}</span><div class="cq-nombre"><b>${esc(alumno(o.al).nombre)}</b>${o.texto ? ` · ${esc(o.texto)}` : ''}<small>${esc(new Date(o.t).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</small></div>
      <button type="button" class="cq-x" data-cq-obs-quitar="${o.id}" aria-label="Quitar">✕</button></li>`).join('')}</ul>` : '<p class="pista cq-relleno">Todavía no hay nada apuntado.</p>'}</div>`;
}
async function cqAnotar(alId, tipo) {
  const g = cqGrupo(), al = g.alumnos.find((x) => x.id === alId);
  if (!al) return;
  let texto = '';
  if (tipo === 'n' || tipo === '?') {
    const v = await dialogo({ title: `📝 ${al.nombre}`, fields: [
      ...(tipo === '?' ? [{ name: 'tipo', label: 'Tipo', type: 'select', value: '+', options: Object.entries(CQ_OBS).map(([k, [ic, t]]) => [k, `${ic} ${t}`]) }] : []),
      { name: 'texto', label: 'Qué ha pasado', type: 'textarea', value: '', optional: tipo === '?' }], ok: 'Apuntar' });
    if (!v) return;
    texto = v.texto; if (v.tipo) tipo = v.tipo;
  }
  const o = { id: nuevoId(), al: alId, tipo, texto, t: new Date().toISOString() };
  cqCambiar((x) => x.obs.push(o));
  cqPintar();
  toast(`${CQ_OBS[tipo][0]} apuntado a ${al.nombre}.`, false, { texto: 'Deshacer', fn: () => { cqCambiar((x) => { x.obs = x.obs.filter((y) => y.id !== o.id); }); cqPintar(); } });
}

// ---------- Plano de clase ----------
function cqVistaPlano(g, $v) {
  const p = g.plano, quien = {};
  for (const [al, s] of Object.entries(p.sitio)) if (g.alumnos.some((x) => x.id === al)) quien[s] = al;
  const alumno = (id) => g.alumnos.find((x) => x.id === id);
  const sinSitio = g.alumnos.filter((al) => !p.sitio[al.id]);
  const obs = (al, t) => g.obs.filter((o) => o.al === al && o.tipo === t).length;
  $v.innerHTML = `<div class="cq-herr"><div class="cq-seg" role="group" aria-label="Modo"><button type="button" class="${CQ.modoPlano === 'colocar' ? 'on' : ''}" data-cq-modo="colocar">🪑 Colocar</button><button type="button" class="${CQ.modoPlano === 'anotar' ? 'on' : ''}" data-cq-modo="anotar">👍 Anotar</button></div>
      <label class="cq-num-campo">Filas <input type="number" min="1" max="12" value="${p.filas}" id="cq-filas"></label>
      <label class="cq-num-campo">Columnas <input type="number" min="1" max="12" value="${p.cols}" id="cq-cols"></label>
      <button class="cq-btn" type="button" data-cq-azar>🎲 Al azar</button><button class="cq-btn" type="button" data-cq-vaciar>🧹 Vaciar</button></div>
    <div class="cq-hoja cq-aula"><div class="cq-pizarra">Pizarra</div>
      <div class="cq-plano" style="--cols:${p.cols}">${Array.from({ length: p.filas * p.cols }, (_, i) => { const s = `${Math.floor(i / p.cols)}-${i % p.cols}`, id = quien[s], al = id && alumno(id);
        return `<button type="button" class="cq-sitio${al ? ' ocupado' : ''}" data-cq-sitio="${s}" aria-label="${al ? esc(al.nombre) : 'Sitio vacío'}">${al ? `${cqAvatar(al, 'grande')}<b>${esc(al.nombre)}</b>${obs(id, '+') || obs(id, '-') ? `<small>${obs(id, '+') ? `👍${obs(id, '+')}` : ''} ${obs(id, '-') ? `👎${obs(id, '-')}` : ''}</small>` : ''}` : '<span class="cq-mas" aria-hidden="true">＋</span>'}</button>`; }).join('')}</div></div>
    <p class="pista">${CQ.modoPlano === 'colocar' ? 'Toca un sitio para sentar a un alumno.' : 'Toca a un alumno para apuntarle algo.'}${sinSitio.length ? ` Sin sitio: ${sinSitio.map((al) => esc(al.nombre)).join(', ')}.` : ''}</p>`;
}
async function cqSitio(s) {
  const g = cqGrupo(), actual = Object.entries(g.plano.sitio).find(([, x]) => x === s)?.[0];
  if (CQ.modoPlano === 'anotar') { if (actual) cqAnotar(actual, '?'); else toast('En ese sitio no hay nadie. Cambia a «🪑 Colocar».'); return; }
  const v = await dialogo({ title: '🪑 ¿Quién se sienta aquí?', fields: [{ name: 'al', label: 'Alumno', type: 'select', value: actual || '',
    options: [['', '— Sitio vacío —'], ...g.alumnos.map((al) => [al.id, `${al.nombre}${g.plano.sitio[al.id] && al.id !== actual ? ' (se cambia de sitio)' : ''}`])] }], ok: 'Guardar', validate: () => '' });
  if (!v) return;
  cqCambiar((x) => { if (actual) delete x.plano.sitio[actual]; if (v.al) x.plano.sitio[v.al] = s; });
  cqPintar();
}

// ---------- Alumnos y ajustes ----------
function cqVistaAlumnos(g, $v) {
  const listas = typeof auListas === 'function' ? auListas() : [];
  $v.innerHTML = `<form class="panel zp-form" id="cq-grupo"><h2>📒 El grupo</h2><div class="zp-rejilla">
      ${campoZP({ name: 'nombre', label: 'Nombre', value: g.nombre })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: g.curso, options: opCursos('—') })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: g.asig, options: opAsigs('—') })}</div>
      <div class="acciones izq"><button class="boton principal peque">💾 Guardar</button></div></form>
    <section class="panel"><h2>👧 Alumnos (${g.alumnos.length})</h2>
      <p class="pista">Para cambiar un nombre, escríbelo y sal de la casilla. Pon solo lo necesario para reconocerlos (por ejemplo, nombre y primer apellido).</p>
      <ol class="cq-alumnos">${g.alumnos.map((al) => `<li><input value="${esc(al.nombre)}" data-cq-renombrar="${al.id}" aria-label="Nombre"><button type="button" class="boton mini" data-cq-al-quitar="${al.id}" aria-label="Quitar a ${esc(al.nombre)}">✕</button></li>`).join('')}</ol>
      <div class="acciones izq"><button class="boton principal peque" type="button" data-cq-al-mas>➕ Añadir alumnos</button>
        ${listas.length ? '<button class="boton peque" type="button" data-cq-al-traer>📋 Traer de «Mis clases»</button>' : ''}
        <button class="boton peque" type="button" data-cq-al-ordenar>🔤 Ordenar por orden alfabético</button></div></section>
    <form class="panel zp-form" id="cq-cats"><h2>⚖️ Categorías y pesos de la media</h2><p class="pista">Lo que cuenta cada tipo de nota. Si en una evaluación una categoría no tiene notas, no cuenta.</p>
      <ul class="cq-cats">${g.cats.map((c) => `<li><input name="cn" value="${esc(c.nombre)}" aria-label="Categoría" data-id="${c.id}"><label><input name="cp" type="number" min="0" max="100" value="${c.peso}" class="cq-corto" aria-label="Peso"> %</label>
        ${g.cats.length > 1 ? `<button type="button" class="boton mini" data-cq-cat-quitar="${c.id}" aria-label="Quitar">✕</button>` : ''}</li>`).join('')}</ul>
      <div class="acciones izq"><button class="boton peque" type="button" data-cq-cat-mas>➕ Categoría</button><button class="boton principal peque">💾 Guardar pesos</button></div></form>
    <section class="panel cq-peligro"><h2>🗑️ Borrar el grupo</h2><p class="pista">Se borran sus alumnos, notas, asistencia y observaciones de este dispositivo.</p><button class="boton peligro peque" type="button" data-cq-borrar>🗑️ Borrar «${esc(g.nombre)}»</button></section>`;
}
const cqPartirNombres = (t) => t.split(/\r?\n/).map((x) => x.trim().replace(/^\d+[.)-]?\s+/, '')).filter(Boolean);

// ---------- Copia de seguridad cifrada ----------
const cqB64 = (u) => btoa(String.fromCharCode(...u));
const cqDeB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function cqClaveDe(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 300000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function cqCopia() {
  const d = cqDatos();
  const v = await dialogo({ title: '💾 Copia de seguridad', html: '<p>Elige una contraseña para cifrar la copia. <b>Sin ella no se puede abrir</b>, ni tú ni nadie: apúntala en un sitio seguro.</p><p class="pista">Guarda el archivo en tu ordenador, en un pendrive o en la nube del centro.</p>',
    fields: [{ name: 'pw', label: 'Contraseña', type: 'password', value: '' }, { name: 'pw2', label: 'Repite la contraseña', type: 'password', value: '' }], ok: 'Descargar la copia',
    validate: (x) => (x.pw.length < 8 ? 'Usa al menos 8 caracteres.' : x.pw !== x.pw2 ? 'Las dos contraseñas no coinciden.' : '') });
  if (!v) return;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cqClaveDe(v.pw, salt), new TextEncoder().encode(JSON.stringify(d))));
  cqDescargar(`cuaderno-${hoy()}.cuaderno`, JSON.stringify({ app: 'cuaderno-mi-cole', v: 1, salt: cqB64(salt), iv: cqB64(iv), data: cqB64(data) }), 'application/json');
  pref.set(cqClaveX('-copia'), new Date().toISOString());
  toast('Copia descargada. Guárdala en un sitio seguro.');
  if (!CQ.gid) cqPintarInicio(document.getElementById('zp-cuerpo'));
}
const cqClaveX = (s) => cqClave() + s;
async function cqRestaurar(archivo) {
  let f;
  try { f = JSON.parse(await archivo.text()); if (f.app !== 'cuaderno-mi-cole') throw 0; }
  catch { return toast('Ese archivo no es una copia del cuaderno.', true); }
  let datos = null;
  const v = await dialogo({ title: '📂 Restaurar una copia', html: `<p>Archivo «${esc(archivo.name)}».</p>`, fields: [{ name: 'pw', label: 'Contraseña de la copia', type: 'password', value: '' }], ok: 'Abrir',
    validate: () => '' });
  if (!v) return;
  try { datos = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cqDeB64(f.iv) }, await cqClaveDe(v.pw, cqDeB64(f.salt)), cqDeB64(f.data)))); }
  catch { return toast('La contraseña no es correcta.', true); }
  if (datos?.v !== 1 || !Array.isArray(datos.grupos)) return toast('La copia está dañada.', true);
  const ahora = cqDatos();
  if (ahora.grupos.length && !(await dialogo({ title: '¿Sustituir tu cuaderno?', html: `<p>En este dispositivo tienes <b>${ahora.grupos.length} grupo${ahora.grupos.length === 1 ? '' : 's'}</b>. Se cambiarán por los <b>${datos.grupos.length}</b> de la copia.</p><p class="pista">Si no estás seguro, haz antes una copia de lo que tienes ahora.</p>`, ok: 'Sustituir', danger: true }))) return;
  if (!cqGuardar(datos)) return;
  toast(`Cuaderno restaurado: ${datos.grupos.length} grupo${datos.grupos.length === 1 ? '' : 's'}.`);
  location.hash = '#/cuaderno'; ruta(true);
}

// ---------- Eventos ----------
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/cuaderno')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-cq-vista]'))) { CQ.vista = b.dataset.cqVista; if (CQ.vista === 'competencias') await cargarCurriculo().catch(() => {}); cqPintar(); }
  else if ((b = q('[data-cq-tri]'))) { CQ.tri = b.dataset.cqTri === 'final' ? 'final' : +b.dataset.cqTri; cqPintar(); }
  else if (q('[data-cq-nuevo]')) {
    const listas = typeof auListas === 'function' ? auListas() : [];
    const v = await dialogo({ title: '➕ Nuevo grupo', fields: [
      { name: 'nombre', label: 'Nombre', value: '', placeholder: '5.º A Matemáticas' },
      { name: 'curso', label: 'Curso', type: 'select', value: '', options: opCursos('—') },
      { name: 'asig', label: 'Área', type: 'select', value: '', options: opAsigs('—'), help: 'Con el curso y el área se calculan las competencias del currículo.' },
      ...(listas.length ? [{ name: 'lista', label: 'Alumnos', type: 'select', value: '', options: [['', 'Los añado después'], ...listas.map((l) => [l.id, `Copiar de «${l.nombre}» (${l.alumnos.length})`])] }] : []),
    ], ok: 'Crear', validate: (x) => (x.nombre ? '' : 'Ponle un nombre.') });
    if (!v) return;
    const d = cqDatos(), g = cqNuevoGrupo({ ...v, alumnos: listas.find((l) => l.id === v.lista)?.alumnos || [] });
    d.grupos.push(g);
    if (!cqGuardar(d)) return;
    CQ.vista = g.alumnos.length ? 'notas' : 'alumnos'; CQ.tri = 1;
    location.hash = `#/cuaderno/${g.id}`;
  }
  else if (q('[data-cq-copia]')) cqCopia();
  else if (q('[data-cq-restaurar]')) { const $f = document.getElementById('cq-archivo') || Object.assign(document.createElement('input'), { type: 'file', id: 'cq-archivo', accept: '.cuaderno,application/json', hidden: true }); if (!$f.isConnected) document.body.appendChild($f); $f.value = ''; $f.click(); }
  else if (q('[data-cq-col-nueva]')) cqColumna(null);
  else if ((b = q('[data-cq-col-editar]'))) cqColumna(b.dataset.cqColEditar);
  else if ((b = q('[data-cq-rub]'))) cqEvaluarRubrica(b.dataset.cqRub, b.dataset.al);
  else if (q('[data-cq-csv]')) cqExportar();
  else if (q('[data-cq-todos]')) { const f = CQ.fecha || hoy(); cqCambiar((g) => { g.asis[f] = {}; }); cqPintar(); toast('Todos presentes.'); }
  else if ((b = q('[data-cq-asis]'))) {
    const f = CQ.fecha || hoy(), t = b.dataset.cqAsis, al = b.dataset.al;
    cqCambiar((g) => { g.asis[f] = g.asis[f] || {}; if (t) g.asis[f][al] = t; else delete g.asis[f][al]; });
    cqPintar();
  }
  else if ((b = q('[data-cq-obs]'))) cqAnotar(b.dataset.al, b.dataset.cqObs);
  else if ((b = q('[data-cq-obs-quitar]'))) { cqCambiar((g) => { g.obs = g.obs.filter((o) => o.id !== b.dataset.cqObsQuitar); }); cqPintar(); }
  else if ((b = q('[data-cq-modo]'))) { CQ.modoPlano = b.dataset.cqModo; cqPintar(); }
  else if ((b = q('[data-cq-sitio]'))) cqSitio(b.dataset.cqSitio);
  else if (q('[data-cq-azar]')) {
    cqCambiar((g) => { const s = barajar(Array.from({ length: g.plano.filas * g.plano.cols }, (_, i) => `${Math.floor(i / g.plano.cols)}-${i % g.plano.cols}`)); g.plano.sitio = {}; g.alumnos.forEach((al, i) => { if (s[i]) g.plano.sitio[al.id] = s[i]; }); });
    cqPintar();
  }
  else if (q('[data-cq-vaciar]')) { if (await dialogo({ title: '¿Vaciar el plano?', html: 'Todos los alumnos se quedan sin sitio.', ok: 'Vaciar', danger: true })) { cqCambiar((g) => { g.plano.sitio = {}; }); cqPintar(); } }
  else if (q('[data-cq-al-mas]')) {
    const v = await dialogo({ title: '➕ Añadir alumnos', fields: [{ name: 't', label: 'Un alumno en cada línea', type: 'textarea', value: '', placeholder: 'Lucía G.\nMarcos P.\n…' }], ok: 'Añadir' });
    if (!v) return;
    const nuevos = cqPartirNombres(v.t);
    cqCambiar((g) => { g.alumnos.push(...nuevos.map((n) => ({ id: nuevoId(), nombre: n }))); });
    toast(`${nuevos.length} alumno${nuevos.length === 1 ? '' : 's'} añadido${nuevos.length === 1 ? '' : 's'}.`); cqPintar();
  }
  else if (q('[data-cq-al-traer]')) {
    const listas = auListas();
    const v = await dialogo({ title: '📋 Traer de «Mis clases»', html: '<p class="pista">Se añaden los que no estén ya en el grupo.</p>', fields: [{ name: 'l', label: 'Clase', type: 'select', value: listas[0].id, options: listas.map((l) => [l.id, `${l.nombre} (${l.alumnos.length})`]) }], ok: 'Traer' });
    if (!v) return;
    let n = 0;
    cqCambiar((g) => { for (const nom of listas.find((l) => l.id === v.l)?.alumnos || []) if (!g.alumnos.some((a) => a.nombre === nom)) { g.alumnos.push({ id: nuevoId(), nombre: nom }); n++; } });
    toast(`${n} alumno${n === 1 ? '' : 's'} añadido${n === 1 ? '' : 's'}.`); cqPintar();
  }
  else if (q('[data-cq-al-ordenar]')) { cqCambiar((g) => g.alumnos.sort((a, b2) => a.nombre.localeCompare(b2.nombre, 'es'))); cqPintar(); }
  else if ((b = q('[data-cq-al-quitar]'))) {
    const g = cqGrupo(), al = g.alumnos.find((x) => x.id === b.dataset.cqAlQuitar);
    if (!al || !(await dialogo({ title: `¿Quitar a ${al.nombre}?`, html: 'Se borran también sus notas, asistencia y observaciones de este grupo.', ok: 'Quitar', danger: true }))) return;
    cqCambiar((x) => {
      x.alumnos = x.alumnos.filter((y) => y.id !== al.id);
      for (const c of Object.values(x.notas)) delete c[al.id];
      for (const d of Object.values(x.asis)) delete d[al.id];
      x.obs = x.obs.filter((o) => o.al !== al.id);
      delete x.plano.sitio[al.id];
    });
    cqPintar();
  }
  else if (q('[data-cq-cat-mas]')) { cqLeerCats(); cqCambiar((g) => g.cats.push({ id: nuevoId(), nombre: 'Nueva categoría', peso: 0 })); cqPintar(); }
  else if ((b = q('[data-cq-cat-quitar]'))) {
    cqLeerCats();
    cqCambiar((g) => { g.cats = g.cats.filter((c) => c.id !== b.dataset.cqCatQuitar); g.cols.forEach((c) => { if (!g.cats.some((x) => x.id === c.cat)) c.cat = g.cats[0].id; }); });
    toast('Categoría quitada. Sus notas pasan a la primera categoría.'); cqPintar();
  }
  else if (q('[data-cq-borrar]')) {
    const g = cqGrupo();
    const v = await dialogo({ title: `¿Borrar «${g.nombre}»?`, html: '<p>Se borra todo el grupo de este dispositivo. <b>No se puede deshacer</b> salvo que tengas una copia de seguridad.</p>', fields: [{ name: 'c', label: 'Escribe BORRAR para confirmarlo', value: '' }], ok: 'Borrar', danger: true, validate: (x) => (x.c.trim().toUpperCase() === 'BORRAR' ? '' : 'Escribe BORRAR.') });
    if (!v) return;
    const d = cqDatos(); d.grupos = d.grupos.filter((x) => x.id !== g.id);
    if (cqGuardar(d)) { toast('Grupo borrado.'); location.hash = '#/cuaderno'; }
  }
});
function cqLeerCats() {
  const $f = document.getElementById('cq-cats');
  if (!$f) return;
  const nombres = [...$f.querySelectorAll('[name="cn"]')], pesos = [...$f.querySelectorAll('[name="cp"]')];
  cqCambiar((g) => nombres.forEach(($n, i) => { const c = g.cats.find((x) => x.id === $n.dataset.id); if (c) { c.nombre = $n.value.trim() || c.nombre; c.peso = Math.max(0, Math.min(100, +pesos[i].value || 0)); } }));
}
document.addEventListener('submit', (e) => {
  if (e.target.id === 'cq-grupo') {
    e.preventDefault();
    const $f = e.target, nombre = valor($f, 'nombre');
    if (!nombre) return toast('Ponle un nombre al grupo.', true);
    cqCambiar((g) => { g.nombre = nombre; g.curso = valor($f, 'curso'); g.asig = valor($f, 'asig'); });
    toast('Grupo guardado.'); paginaCuaderno(CQ.gid);
  } else if (e.target.id === 'cq-cats') {
    e.preventDefault();
    cqLeerCats();
    const g = cqGrupo(), total = g.cats.reduce((a, c) => a + c.peso, 0);
    toast(total === 100 ? 'Pesos guardados.' : `Pesos guardados. Suman ${total} %: la media se reparte en proporción.`);
    cqPintar();
  }
});
document.addEventListener('change', (e) => {
  if (!location.hash.startsWith('#/cuaderno')) return;
  const t = e.target;
  if (t.matches('.cq-nota')) cqGuardarNota(t);
  else if (t.id === 'cq-cambiar-grupo') location.hash = `#/cuaderno/${t.value}`;
  else if (t.id === 'cq-fecha') { CQ.fecha = t.value || hoy(); cqPintar(); }
  else if (t.id === 'cq-obs-al') { CQ.alObs = t.value; cqPintar(); }
  else if (t.id === 'cq-filas' || t.id === 'cq-cols') {
    const n = Math.max(1, Math.min(12, +t.value || 1));
    cqCambiar((g) => { g.plano[t.id === 'cq-filas' ? 'filas' : 'cols'] = n; for (const [al, s] of Object.entries(g.plano.sitio)) { const [f, c] = s.split('-').map(Number); if (f >= g.plano.filas || c >= g.plano.cols) delete g.plano.sitio[al]; } });
    cqPintar();
  }
  else if (t.matches('[data-cq-renombrar]')) { const n = t.value.trim(); if (n) { cqCambiar((g) => { g.alumnos.find((a) => a.id === t.dataset.cqRenombrar).nombre = n; }); toast('Nombre cambiado.'); } }
  else if (t.id === 'cq-archivo' && t.files[0]) cqRestaurar(t.files[0]);
});
// Intro en una nota: guarda y baja al siguiente alumno
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches?.('.cq-nota')) return;
  e.preventDefault();
  const $i = e.target, todos = [...document.querySelectorAll(`.cq-nota[data-cq-col="${$i.dataset.cqCol}"]`)];
  $i.blur();
  const sig = todos[todos.indexOf($i) + (e.shiftKey ? -1 : 1)];
  if (sig) { sig.focus(); sig.select(); }
});
