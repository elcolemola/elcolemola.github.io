// cuaderno.js — Zona del profe: cuaderno del profe (notas, asistencia, diario, resumen, competencias, observaciones, plano, fichas e informes).
// Son datos de alumnos (menores): se guardan SOLO en este dispositivo, nunca en Internet.
// Para no perderlos o pasarlos a otro dispositivo: copia de seguridad en un archivo cifrado con contraseña.

const CQ = { gid: null, vista: 'notas', antes: 'notas', tri: 1, fecha: null, alObs: '', modoPlano: 'colocar', rubricas: null, al: null,
  orden: 'lista', filtro: '', buscar: '', diario: '', dFecha: null, comparar: [], deshacer: [], rehacer: [], usados: {} };
const CQ_VISTAS = { notas: ['📊', 'Notas'], asistencia: ['✅', 'Asistencia'], diario: ['📔', 'Diario'], resumen: ['📈', 'Resumen'], competencias: ['🎯', 'Competencias'], obs: ['💬', 'Observaciones'], plano: ['🪑', 'Plano'], alumnos: ['⚙️', 'Ajustes'] };
const CQ_PALETA = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];
const CQ_OBS = { '+': ['👍', 'Positivo'], '-': ['👎', 'A mejorar'], n: ['📝', 'Nota'] };
const CQ_TRIS = [[1, '1.ª evaluación'], [2, '2.ª evaluación'], [3, '3.ª evaluación']];
const CQ_ESTADOS = [['', 'P', 'Presente'], ['F', 'F', 'Falta'], ['R', 'R', 'Retraso'], ['J', 'J', 'Falta justificada']];
const CQ_DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
// Tipos de nota con iconos o letras: [lo que se ve, nombre, valor de 0 a 10]
const CQ_ESCALAS = {
  termino: ['IN · SU · BI · NT · SB', [['IN', 'Insuficiente', 3], ['SU', 'Suficiente', 5], ['BI', 'Bien', 6.5], ['NT', 'Notable', 8], ['SB', 'Sobresaliente', 9.5]]],
  iconos: ['⭐ 👍 👌 👎', [['⭐', 'Excelente', 10], ['👍', 'Bien', 7.5], ['👌', 'Regular', 5], ['👎', 'Mal', 2.5]]],
  logro: ['Logrado · En proceso · No logrado', [['L', 'Logrado', 9], ['EP', 'En proceso', 6], ['NL', 'No logrado', 3]]],
  entrega: ['Entregas ✅ ⏰ ❌', [['✅', 'Entregado', 10], ['⏰', 'Entregado tarde', 5], ['❌', 'No entregado', 0]]],
  sino: ['Sí / No ✔️ ✖️', [['✔️', 'Sí', 10], ['✖️', 'No', 0]]],
};
const CQ_FORMULAS = { media: 'Media', max: 'La más alta', min: 'La más baja' };
const CQ_ETIQUETAS = [['salud', '⚠️', 'Alergia o salud'], ['neae', '🧩', 'NEAE o adaptación'], ['refuerzo', '📚', 'Refuerzo'], ['idioma', '🌍', 'Aprende el idioma'], ['altas', '⭐', 'Altas capacidades'], ['repite', '🔁', 'Repite curso']];

// ---------- Aspecto ----------
const cqHash = (t) => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const cqIniciales = (n) => String(n).trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase();
const cqAvatar = (al, cls = '') => (al.foto
  ? `<img class="cq-avatar ${cls}" src="${esc(al.foto)}" alt="">`
  : `<span class="cq-avatar ${cls}" style="--av:${CQ_PALETA[cqHash(al.id) % CQ_PALETA.length]}" aria-hidden="true">${esc(cqIniciales(al.nombre))}</span>`);
const cqEtiq = (al) => (al.etq || []).map((k) => CQ_ETIQUETAS.find((e) => e[0] === k)).filter(Boolean).map(([, ic, t]) => `<span class="cq-etq" title="${t}">${ic}</span>`).join('');
const cqAlumno = (al) => `<button type="button" class="cq-al-in" data-cq-ficha="${al.id}" title="Ver la ficha de ${esc(al.nombre)}">${cqAvatar(al)}<span>${esc(al.nombre)}</span>${cqEtiq(al)}</button>`;
const cqColorCat = (g, id) => CQ_PALETA[Math.max(0, g.cats.findIndex((c) => c.id === id)) % CQ_PALETA.length];
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/cuaderno/')) document.body.classList.remove('cq-app'); });

// ---------- Guardar en el dispositivo ----------
const cqClave = () => 'cuaderno-' + (yo()?.id || 'x');
function cqNorm(g) {
  g.sesiones ||= []; g.horario ||= []; g.recordatorios ||= []; g.ajustes ||= { redondeo: 1 };
  g.notas ||= {}; g.asis ||= {}; g.obs ||= [];
  for (const s of g.sesiones) if (!s.hora) s.hora = g.horario.find((h) => h.dia === cqHoyDia(s.fecha))?.ini || (FRANJAS_DEF[0] || {}).ini || '09:00';
  if (!g.planos) { g.planos = [{ id: nuevoId(), nombre: 'Plano 1', ...(g.plano || { filas: 5, cols: 6, sitio: {} }) }]; delete g.plano; }
  if (!g.planos.some((p) => p.id === g.planoId)) g.planoId = g.planos[0].id;
  return g;
}
const cqDatos = () => { const d = pref.get(cqClave(), null); const r = d && d.v === 1 ? d : { v: 1, grupos: [] }; r.grupos.forEach(cqNorm); return r; };
function cqGuardar(d) {
  try { localStorage.setItem('cole-' + cqClave(), JSON.stringify(d)); }
  catch { toast('No queda sitio en este dispositivo para el cuaderno. Haz una copia de seguridad, quita fotos o borra grupos antiguos.', true); return false; }
  if (!cqGuardar.pedido) { cqGuardar.pedido = true; navigator.storage?.persist?.().catch(() => {}); } // que el navegador no lo borre solo
  return true;
}
const cqGrupo = (d = cqDatos()) => d.grupos.find((x) => x.id === CQ.gid);
// Cambia el grupo abierto, lo guarda y apunta cómo estaba para poder deshacer
function cqCambiar(fn, deshacible = true) {
  const d = cqDatos(), g = cqGrupo(d);
  if (!g) return null;
  const antes = JSON.stringify(g);
  fn(g, d);
  g.cambiado = new Date().toISOString();
  if (!cqGuardar(d)) return null;
  if (deshacible) { CQ.deshacer.push(antes); if (CQ.deshacer.length > 50) CQ.deshacer.shift(); CQ.rehacer = []; cqBotonesDeshacer(); }
  return g;
}
function cqDeshacer(rehacer = false) {
  const pila = rehacer ? CQ.rehacer : CQ.deshacer, otra = rehacer ? CQ.deshacer : CQ.rehacer;
  const json = pila.pop();
  if (!json) return;
  const d = cqDatos(), i = d.grupos.findIndex((x) => x.id === CQ.gid);
  if (i < 0) return;
  otra.push(JSON.stringify(d.grupos[i]));
  d.grupos[i] = cqNorm(JSON.parse(json));
  if (!cqGuardar(d)) return;
  cqPintar();
  toast(rehacer ? '↷ Rehecho.' : '↶ Deshecho.');
}
function cqBotonesDeshacer() {
  document.querySelectorAll('[data-cq-deshacer]').forEach((b) => { b.disabled = !(b.dataset.cqDeshacer === 're' ? CQ.rehacer : CQ.deshacer).length; });
}
function cqNuevoGrupo({ nombre, curso, asig, alumnos = [] }) {
  return cqNorm({ id: nuevoId(), nombre, curso, asig, alumnos: alumnos.map((n) => ({ id: nuevoId(), nombre: n })),
    cats: [{ id: nuevoId(), nombre: 'Pruebas y exámenes', peso: 60 }, { id: nuevoId(), nombre: 'Trabajos y tareas', peso: 30 }, { id: nuevoId(), nombre: 'Actitud y participación', peso: 10 }],
    cols: [], creado: new Date().toISOString() });
}

// ---------- Cálculos ----------
const cqMediaDe = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const cqFmt = (n) => (n == null ? '' : (Math.round(n * 10) / 10).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const cqColor = (n) => (n == null ? '' : n < 5 ? 'cq-mal' : n < 7 ? 'cq-medio' : 'cq-bien');
const cqNum = (t) => { const s = String(t ?? '').trim().replace(',', '.'); if (!s) return null; const n = Number(s); return Number.isFinite(n) ? n : NaN; };
// Medias con el redondeo del grupo (a un decimal o sin decimales)
const cqRed = (g, n) => (n == null ? null : g.ajustes?.redondeo === 0 ? Math.round(n) : Math.round(n * 10) / 10);
const cqFmtM = (g, n) => (n == null ? '' : g.ajustes?.redondeo === 0 ? String(Math.round(n)) : cqFmt(n));
const cqTermino = (n) => (n == null ? '' : (n = Math.round(n)) < 5 ? 'IN' : n < 6 ? 'SU' : n < 7 ? 'BI' : n < 9 ? 'NT' : 'SB');
const CQ_TERMINOS = { IN: 'Insuficiente', SU: 'Suficiente', BI: 'Bien', NT: 'Notable', SB: 'Sobresaliente' };
const cqPildora = (g, x, conTermino = false) => { const r = cqRed(g, x); return `<span class="cq-pildora ${cqColor(r)}">${cqFmtM(g, x) || '—'}${conTermino && r != null ? ` <small>${cqTermino(r)}</small>` : ''}</span>`; };
// Nota de 0 a 10 de una columna para un alumno (con «solo», de algunos criterios de la rúbrica)
function cqNotaCol(g, c, al, solo) {
  if (c.tipo === 'calc') {
    const ns = (c.de || []).map((id) => g.cols.find((x) => x.id === id)).filter((x) => x && x.tipo !== 'calc').map((x) => cqNotaCol(g, x, al)).filter((x) => x != null);
    if (!ns.length) return null;
    return c.formula === 'max' ? Math.max(...ns) : c.formula === 'min' ? Math.min(...ns) : cqMediaDe(ns);
  }
  const v = g.notas?.[c.id]?.[al];
  if (v == null) return null;
  if (c.tipo === 'esc') return CQ_ESCALAS[c.escala]?.[1][v]?.[2] ?? null;
  if (c.tipo !== 'rub') return Math.max(0, Math.min(10, (v / (c.max || 10)) * 10));
  const hechos = (v || []).map((x, i) => [x, i]).filter(([x, i]) => x != null && x !== '' && x >= 0 && (!solo || solo.includes(i)));
  if (!hechos.length) return null;
  if (c.rub.tipo === 'cotejo') return (hechos.filter(([x]) => +x === 1).length / hechos.length) * 10;
  const n = c.rub.niveles.length;
  return cqMediaDe(hechos.map(([x]) => ((n - x) / n) * 10)); // el primer nivel es el mejor
}
// Media de una evaluación, con el peso de cada categoría (las categorías sin notas y las columnas «no calificadas» no cuentan)
function cqMediaTri(g, al, tri) {
  let suma = 0, pesos = 0;
  for (const cat of g.cats) {
    const ns = g.cols.filter((c) => c.tri === tri && c.cat === cat.id && c.cuenta !== false).map((c) => cqNotaCol(g, c, al)).filter((x) => x != null);
    if (ns.length && cat.peso > 0) { suma += cqMediaDe(ns) * cat.peso; pesos += cat.peso; }
  }
  return pesos ? suma / pesos : null;
}
const cqFinal = (g, al) => cqMediaDe(CQ_TRIS.map(([t]) => cqMediaTri(g, al, t)).filter((x) => x != null));
const cqMediaDeTri = (g, al, tri) => (tri === 'final' ? cqFinal(g, al) : cqMediaTri(g, al, tri));
const cqOrdenCols = (l) => [...l].sort((a, b) => a.tri - b.tri || (a.fecha || '').localeCompare(b.fecha || ''));
const cqColsTri = (g, tri = CQ.tri) => cqOrdenCols(g.cols.filter((c) => tri === 'final' || c.tri === tri));
// Asistencia
const cqDiasLista = (g) => Object.keys(g.asis).sort();
function cqAsisAlumno(g, al) {
  const dias = cqDiasLista(g), n = (t) => dias.filter((d) => g.asis[d][al] === t).length;
  const F = n('F'), R = n('R'), J = n('J');
  return { dias: dias.length, F, R, J, pct: dias.length ? Math.round(((dias.length - F - J) / dias.length) * 100) : null, fechas: dias.filter((d) => g.asis[d][al]).map((d) => [d, g.asis[d][al]]) };
}
// Competencias (criterios del currículo de Asturias unidos a las notas)
function cqCompetencias(g, tri = CQ.tri) {
  const area = typeof areaDe === 'function' && CURR ? areaDe(g.asig) : null, ciclo = cicloDe(g.curso);
  if (!area || !ciclo) return null;
  const cols = cqColsTri(g, tri).filter((c) => c.crit?.length);
  const crits = criteriosDe(area, ciclo);
  const usados = crits.filter((k) => cols.some((c) => c.crit.includes(k.cod)));
  const soloDe = (c, cod) => { if (c.tipo !== 'rub') return null; const i = c.rub.criterios.map((k, j) => (k.texto.startsWith(cod + ' ') ? j : -1)).filter((j) => j >= 0); return i.length ? i : null; };
  const notaCrit = (al, cod) => cqMediaDe(cols.filter((c) => c.crit.includes(cod)).map((c) => cqNotaCol(g, c, al, soloDe(c, cod))).filter((x) => x != null));
  const ces = area.competencias.filter((ce) => usados.some((k) => k.ce === ce.n));
  const notaCE = (al, n) => cqMediaDe(usados.filter((k) => k.ce === n).map((k) => notaCrit(al, k.cod)).filter((x) => x != null));
  const deClave = (K) => ces.filter((ce) => ce.descriptores.some((d) => new RegExp(`^${K}\\d+$`).test(d)));
  const claves = Object.keys(CURR.competenciasClave).filter((K) => deClave(K).length);
  const notaClave = (al, K) => cqMediaDe(deClave(K).map((ce) => notaCE(al, ce.n)).filter((x) => x != null));
  return { area, ciclo, crits, usados, ces, claves, notaCrit, notaCE, notaClave };
}
// Horario del grupo
const cqHoyDia = (iso = hoy()) => (new Date(iso + 'T12:00').getDay() + 6) % 7;
const cqClasesDia = (g, iso) => g.horario.filter((h) => h.dia === cqHoyDia(iso)).sort((a, b) => a.ini.localeCompare(b.ini));
function cqProxima(g) {
  if (!g.horario.length) return null;
  const ahora = new Date(), hhmm = ahora.toTimeString().slice(0, 5);
  for (let i = 0; i < 14; i++) {
    const iso = sumarDias(hoy(), i), l = cqClasesDia(g, iso).filter((h) => i > 0 || h.fin > hhmm);
    if (l.length) return { iso, h: l[0] };
  }
  return null;
}
const cqCuando = (iso) => (iso === hoy() ? 'hoy' : iso === sumarDias(hoy(), 1) ? 'mañana' : new Date(iso + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }));

// ---------- Gráficos (SVG) ----------
function cqGraficoLinea(series, { alto = 180 } = {}) {
  // series: [{ nombre, color, puntos: [{ x: etiqueta, y }], discontinua }]
  const xs = [...new Set(series.flatMap((s) => s.puntos.map((p) => p.x)))];
  if (!xs.length) return '<p class="pista">Todavía no hay notas que dibujar.</p>';
  const W = 640, H = alto, iz = 34, de = 12, ar = 12, ab = 34, ancho = W - iz - de, alt = H - ar - ab;
  const X = (i) => iz + (xs.length === 1 ? ancho / 2 : (i * ancho) / (xs.length - 1)), Y = (v) => ar + alt - (v / 10) * alt;
  const rejilla = [0, 5, 10].map((v) => `<line x1="${iz}" x2="${W - de}" y1="${Y(v)}" y2="${Y(v)}" class="cq-g-rej${v === 5 ? ' cinco' : ''}"/><text x="${iz - 6}" y="${Y(v) + 4}" text-anchor="end" class="cq-g-txt">${v}</text>`).join('');
  const lineas = series.map((s) => {
    const pts = s.puntos.map((p) => [X(xs.indexOf(p.x)), Y(p.y), p]).sort((a, b) => a[0] - b[0]);
    return `<polyline points="${pts.map(([x, y]) => `${x},${y}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.discontinua ? 2 : 3}" ${s.discontinua ? 'stroke-dasharray="6 5"' : ''} stroke-linejoin="round"/>
      ${s.discontinua ? '' : pts.map(([x, y, p]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${s.color}"><title>${esc(p.x)}: ${cqFmt(p.y)}</title></circle>`).join('')}`;
  }).join('');
  const etiquetas = xs.map((x, i) => `<text x="${X(i)}" y="${H - 14}" text-anchor="middle" class="cq-g-txt">${esc(x.length > 12 ? x.slice(0, 11) + '…' : x)}</text>`).join('');
  return `<svg class="cq-grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de las notas">${rejilla}${lineas}${xs.length <= 10 ? etiquetas : ''}</svg>
    <p class="cq-g-ley">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join('')}</p>`;
}
function cqRadar(ejes, series) {
  if (ejes.length < 3) return '<p class="pista">Hacen falta al menos tres ejes para el gráfico de radar.</p>';
  const W = 360, c = W / 2, r = 120, ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / ejes.length;
  const P = (i, v) => [c + Math.cos(ang(i)) * r * (v / 10), c + Math.sin(ang(i)) * r * (v / 10)];
  const anillos = [2.5, 5, 7.5, 10].map((v) => `<polygon points="${ejes.map((_, i) => P(i, v).join(',')).join(' ')}" class="cq-g-rej${v === 5 ? ' cinco' : ''}" fill="none"/>`).join('');
  const rayos = ejes.map((e, i) => { const [x, y] = P(i, 10), [tx, ty] = P(i, 11.8); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="cq-g-rej"/><text x="${tx}" y="${ty + 4}" text-anchor="middle" class="cq-g-txt">${esc(e)}</text>`; }).join('');
  const polis = series.map((s) => `<polygon points="${s.valores.map((v, i) => P(i, v ?? 0).join(',')).join(' ')}" fill="${s.color}" fill-opacity=".16" stroke="${s.color}" stroke-width="2.5" ${s.discontinua ? 'stroke-dasharray="6 5"' : ''}/>`).join('');
  return `<svg class="cq-radar" viewBox="-30 -10 ${W + 60} ${W + 20}" role="img" aria-label="Comparación">${anillos}${rayos}${polis}</svg>
    <p class="cq-g-ley">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join('')}</p>`;
}
const cqBarra = (v, max, color) => `<span class="cq-barra-h"><i style="width:${max ? Math.round((v / max) * 100) : 0}%;background:${color}"></i></span>`;

// ---------- Página ----------
async function paginaCuaderno(id) {
  if (CQ.gid !== (id || null)) { CQ.deshacer = []; CQ.rehacer = []; CQ.comparar = []; CQ.buscar = ''; if (CQ.vista === 'ficha') CQ.vista = 'notas'; }
  CQ.gid = id || null;
  const g = id ? cqGrupo() : null;
  document.body.classList.toggle('cq-app', !!g);
  await paginaZP('cuaderno', { sala: false, miga: id ? (g?.nombre || 'Grupo') : null, pintar: async ($c) => {
    if (!id) return cqPintarInicio($c);
    if (!g) { $c.innerHTML = '<div class="vacio"><span>🧭</span><p>Ese grupo no está en este dispositivo.</p><p><a class="boton principal" href="#/cuaderno">📒 Ver mis grupos</a></p></div>'; return; }
    await cargarCurriculo().catch(() => {});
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
    <ul class="cq-grupos">${l.map((g) => { const a = asignatura(g.asig), p = cqProxima(g), rec = g.recordatorios.filter((r) => !r.hecho).length; return `<li><a class="cq-grupo" href="#/cuaderno/${esc(g.id)}" style="--acento:${a?.color || '#3b82f6'}">
      <span class="cq-grupo-ic">${a?.icono || '📒'}</span><b>${esc(g.nombre)}</b><small>${[nomCurso(g.curso), nomAsig(g.asig)].filter(Boolean).map(esc).join(' · ') || 'Sin curso ni área'}</small>
      ${p ? `<small class="cq-grupo-prox">🕘 Próxima clase: ${esc(cqCuando(p.iso))} a las ${esc(p.h.ini)}</small>` : ''}${rec ? `<small class="cq-grupo-prox">🔔 ${rec} recordatorio${rec === 1 ? '' : 's'}</small>` : ''}
      <span class="cq-grupo-datos"><span title="Alumnos">👧 ${g.alumnos.length}</span><span title="Columnas de notas">📊 ${g.cols.length}</span><span title="Días con lista pasada">✅ ${Object.keys(g.asis).length}</span><span title="Sesiones en el diario">📔 ${g.sesiones.length}</span></span></a></li>`; }).join('')}
      <li><button class="cq-grupo cq-grupo-nuevo" type="button" data-cq-nuevo><span aria-hidden="true">＋</span><b>Nuevo grupo</b><small>Una clase y un área</small></button></li></ul>
    ${d.grupos.length ? '' : '<p class="pista">¿Tienes una copia de otro dispositivo? <button class="boton mini" type="button" data-cq-restaurar>📂 Restaurar una copia</button></p>'}
    ${cqAvisoCopia(d)}
    <input type="file" id="cq-archivo" accept=".cuaderno,application/json" hidden>`;
}
function cqPintar() {
  const g = cqGrupo(), $c = document.getElementById('zp-cuerpo');
  if (!g || !$c) return;
  const a = asignatura(g.asig), d = cqDatos();
  const conTri = ['notas', 'competencias', 'resumen'].includes(CQ.vista);
  const scroll = document.querySelector('.cq-hoja')?.scrollLeft || 0;
  $c.innerHTML = `<div class="cq-shell" style="--acento:${a?.color || '#3b82f6'}">
    <header class="cq-barra"><a class="cq-atras" href="#/cuaderno" title="Mis grupos" aria-label="Mis grupos">‹</a><span class="cq-icono-grupo" aria-hidden="true">${a?.icono || '📒'}</span>
      <div class="cq-titulo"><select id="cq-cambiar-grupo" aria-label="Cambiar de grupo">${d.grupos.map((x) => `<option value="${esc(x.id)}"${x.id === g.id ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
        <small>${[nomCurso(g.curso), nomAsig(g.asig)].filter(Boolean).map(esc).join(' · ')}${g.curso || g.asig ? ' · ' : ''}${g.alumnos.length} alumnos · 🔒 Solo en este dispositivo</small></div>
      <div class="cq-acciones">
        <button class="cq-btn" type="button" data-cq-deshacer="" title="Deshacer (⌘Z / Ctrl+Z)" aria-label="Deshacer">↶</button><button class="cq-btn" type="button" data-cq-deshacer="re" title="Rehacer" aria-label="Rehacer">↷</button>
        <button class="cq-btn" type="button" data-cq-azar-menu title="Elegir al azar o hacer grupos">🎲<span>Azar</span></button>
        <button class="cq-btn" type="button" data-cq-informes title="Informes para imprimir o guardar en PDF">🖨️<span>Informes</span></button>
        <button class="cq-btn" type="button" data-cq-csv title="Exportar las notas a Excel">📤<span>Excel</span></button>
        <button class="cq-btn" type="button" data-cq-copia title="Copia de seguridad cifrada">💾<span>Copia</span></button></div></header>
    <nav class="cq-tabs" role="tablist">${Object.entries(CQ_VISTAS).map(([k, [e, t]]) => `<button type="button" role="tab" aria-selected="${k === CQ.vista}" class="cq-tab${k === CQ.vista ? ' on' : ''}" data-cq-vista="${k}"><span class="cq-tab-ic" aria-hidden="true">${e}</span><span>${t}</span></button>`).join('')}</nav>
    ${conTri ? `<div class="cq-seg" role="group" aria-label="Evaluación">${CQ_TRIS.map(([t]) => `<button type="button" class="${CQ.tri === t ? 'on' : ''}" aria-pressed="${CQ.tri === t}" data-cq-tri="${t}">${t}.ª Ev.</button>`).join('')}<button type="button" class="${CQ.tri === 'final' ? 'on' : ''}" aria-pressed="${CQ.tri === 'final'}" data-cq-tri="final">Final</button></div>` : ''}
    <div id="cq-vista"></div></div>`;
  cqBotonesDeshacer();
  const $v = document.getElementById('cq-vista');
  if (!g.alumnos.length && !['alumnos', 'diario'].includes(CQ.vista)) {
    $v.innerHTML = '<div class="cq-vacio-app"><span>👧</span><p>Este grupo no tiene alumnos todavía.</p><button class="cq-btn principal" type="button" data-cq-vista="alumnos">＋ Añadir alumnos</button></div>';
    return;
  }
  ({ notas: cqVistaNotas, asistencia: cqVistaAsistencia, diario: cqVistaDiario, resumen: cqVistaResumen, competencias: cqVistaCompetencias, obs: cqVistaObs, plano: cqVistaPlano, alumnos: cqVistaAlumnos, ficha: cqVistaFicha })[CQ.vista](g, $v);
  const $h = document.querySelector('.cq-hoja'); if ($h && scroll) $h.scrollLeft = scroll;
}
// Buscador de alumnos (oculta filas sin volver a pintar)
const cqBuscador = () => `<label class="cq-buscar"><span aria-hidden="true">🔎</span><input type="search" id="cq-buscar" placeholder="Buscar alumno" value="${esc(CQ.buscar)}" autocomplete="off" aria-label="Buscar alumno"></label>`;
const cqFila = (al) => `data-cq-fila="${esc(norm(al.nombre))}"${CQ.buscar && !norm(al.nombre).includes(norm(CQ.buscar)) ? ' hidden' : ''}`;

// ---------- Notas ----------
function cqAlumnosNotas(g) {
  let l = g.alumnos.map((al, i) => ({ al, i, m: cqMediaDeTri(g, al.id, CQ.tri) }));
  if (CQ.filtro === 'suspensos') l = l.filter((x) => x.m != null && cqRed(g, x.m) < 5);
  else if (CQ.filtro === 'sinnota') { const cols = cqColsTri(g).filter((c) => c.tipo !== 'calc'); l = l.filter((x) => cols.some((c) => cqNotaCol(g, c, x.al.id) == null)); }
  else if (CQ.filtro?.startsWith('etq:')) l = l.filter((x) => (x.al.etq || []).includes(CQ.filtro.slice(4)));
  if (CQ.orden === 'nombre') l.sort((a, b) => a.al.nombre.localeCompare(b.al.nombre, 'es'));
  else if (CQ.orden === 'mediaD' || CQ.orden === 'mediaA') l.sort((a, b) => ((a.m ?? -1) - (b.m ?? -1)) * (CQ.orden === 'mediaD' ? -1 : 1));
  else if (CQ.orden.startsWith('col:')) { const c = g.cols.find((x) => x.id === CQ.orden.slice(4)); if (c) l.sort((a, b) => (cqNotaCol(g, c, b.al.id) ?? -1) - (cqNotaCol(g, c, a.al.id) ?? -1)); }
  return l;
}
function cqVistaNotas(g, $v) {
  const fin = CQ.tri === 'final', cols = cqColsTri(g);
  const cat = (id) => g.cats.find((c) => c.id === id);
  const celda = (c, al) => {
    const n = cqNotaCol(g, c, al.id), cls = `cq-c ${cqColor(n)}${c.cuenta === false ? ' cq-nocuenta' : ''}`, et = `aria-label="${esc(c.nombre)}, ${esc(al.nombre)}"`;
    if (c.tipo === 'calc') return `<td class="${cls} cq-calc">${cqFmt(n) || '—'}</td>`;
    if (c.tipo === 'rub') return `<td class="${cls}"><button type="button" class="cq-celda" data-cq-rub="${c.id}" data-al="${al.id}" ${et}>${n == null ? '<span class="cq-mas">＋</span>' : cqFmt(n)}</button></td>`;
    if (c.tipo === 'esc') { const v = g.notas?.[c.id]?.[al.id], o = v == null ? null : CQ_ESCALAS[c.escala]?.[1][v]; return `<td class="${cls}"><button type="button" class="cq-celda cq-esc" data-cq-esc="${c.id}" data-al="${al.id}" ${et} title="${o ? esc(o[1]) : 'Sin poner'}">${o ? esc(o[0]) : '<span class="cq-mas">＋</span>'}</button></td>`; }
    const v = g.notas?.[c.id]?.[al.id];
    return `<td class="${cls}"><input class="cq-nota" inputmode="decimal" autocomplete="off" data-cq-col="${c.id}" data-al="${al.id}" value="${v == null ? '' : esc(String(v).replace('.', ','))}" ${et}></td>`;
  };
  const icono = (c) => (c.tipo === 'rub' ? (c.rub.tipo === 'cotejo' ? '☑️' : '📏') : c.tipo === 'esc' ? '🏷️' : c.tipo === 'calc' ? 'ƒ' : '🔢');
  const cabCol = (c) => `<th class="cq-th${c.cuenta === false ? ' cq-nocuenta' : ''}" style="--cat:${cqColorCat(g, c.cat)}"><button type="button" class="cq-col" data-cq-col-editar="${c.id}" title="${esc(c.nombre)}: toca para cambiarla, ordenar o quitarla">
    <span class="cq-col-tipo">${icono(c)}${c.fecha ? ` ${esc(fmtCorto(c.fecha))}` : ''}${c.crit?.length ? ` · 🎯${c.crit.length}` : ''}</span>
    <b>${esc(c.nombre)}</b><small>${c.cuenta === false ? 'No cuenta' : esc(cat(c.cat)?.nombre || '')}${c.tipo === 'num' && (c.max || 10) !== 10 ? ` · /${c.max}` : ''}${c.tipo === 'calc' ? ` · ${CQ_FORMULAS[c.formula] || ''}` : ''}</small></button></th>`;
  const filas = cqAlumnosNotas(g);
  const opOrden = [['lista', 'Orden de lista'], ['nombre', 'Por nombre'], ['mediaD', 'Media: de más a menos'], ['mediaA', 'Media: de menos a más'], ...(fin ? [] : cols.map((c) => [`col:${c.id}`, `Por «${c.nombre}»`]))];
  const opFiltro = [['', 'Todos los alumnos'], ['suspensos', 'Solo con la media suspensa'], ['sinnota', 'Con alguna nota sin poner'], ...CQ_ETIQUETAS.filter(([k]) => g.alumnos.some((a) => (a.etq || []).includes(k))).map(([k, ic, t]) => [`etq:${k}`, `${ic} ${t}`])];
  $v.innerHTML = `<div class="cq-herr">${fin ? '' : '<button class="cq-btn principal" type="button" data-cq-col-nueva>＋ Columna</button>'}
      ${cqBuscador()}
      <select id="cq-orden" class="cq-select" aria-label="Ordenar">${opOrden.map(([v, t]) => `<option value="${esc(v)}"${CQ.orden === v ? ' selected' : ''}>↕️ ${esc(t)}</option>`).join('')}</select>
      <select id="cq-filtro" class="cq-select" aria-label="Filtrar">${opFiltro.map(([v, t]) => `<option value="${esc(v)}"${CQ.filtro === v ? ' selected' : ''}>${v ? '' : '👁️ '}${esc(t)}</option>`).join('')}</select>
      <div class="cq-leyenda">${g.cats.map((c) => `<span style="--cat:${cqColorCat(g, c.id)}"><i></i>${esc(c.nombre)} <b>${c.peso} %</b></span>`).join('')}</div></div>
    ${!fin && !cols.length ? `<div class="cq-vacio-app"><span>📊</span><p>Todavía no hay notas en la ${CQ.tri}.ª evaluación.</p><p class="pista">Crea una columna para cada examen, trabajo o actividad: con número, con iconos o letras, con una rúbrica o calculada con otras.</p><button class="cq-btn principal" type="button" data-cq-col-nueva>＋ Crear la primera columna</button></div>` : `
    <div class="cq-hoja"><table class="cq-grid cq-con-n"><thead><tr><th class="cq-n">#</th><th class="cq-al">Alumno</th>
      ${fin ? CQ_TRIS.map(([, n]) => `<th class="cq-th" style="--cat:var(--acento)"><span class="cq-col"><b>${n}</b></span></th>`).join('') : cols.map(cabCol).join('')}
      <th class="cq-media">${fin ? 'Final' : 'Media'}</th></tr></thead>
      <tbody>${filas.map(({ al, i, m }) => `<tr ${cqFila(al)}><td class="cq-n">${i + 1}</td><th class="cq-al">${cqAlumno(al)}</th>
        ${fin ? CQ_TRIS.map(([t]) => { const x = cqMediaTri(g, al.id, t); return `<td class="cq-c ${cqColor(cqRed(g, x))}">${cqFmtM(g, x) || '—'}</td>`; }).join('') : cols.map((c) => celda(c, al)).join('')}
        <td class="cq-media" data-cq-media="${al.id}">${cqPildora(g, m, fin)}</td></tr>`).join('')}</tbody>
      ${filas.length ? `<tfoot><tr><td class="cq-n"></td><th class="cq-al">Media de la clase</th>${(fin ? CQ_TRIS.map(([t]) => ({ t })) : cols).map((c) => { const ns = g.alumnos.map((al) => (fin ? cqMediaTri(g, al.id, c.t) : cqNotaCol(g, c, al.id))).filter((x) => x != null); return `<td class="cq-num">${cqFmt(cqMediaDe(ns)) || '—'}</td>`; }).join('')}
        <td class="cq-media">${cqPildora(g, cqMediaDe(g.alumnos.map((al) => cqMediaDeTri(g, al.id, CQ.tri)).filter((x) => x != null)))}</td></tr></tfoot>` : ''}</table></div>
    ${!filas.length ? '<p class="pista">Ningún alumno cumple el filtro.</p>' : ''}
    <p class="pista cq-ayuda">${fin ? 'La nota final es la media de las evaluaciones que tienen notas. ' : 'Escribe la nota y pulsa Intro para bajar al siguiente. Toca el nombre de una columna para cambiarla; el de un alumno, para ver su ficha. '}${g.ajustes.redondeo === 0 ? 'Las medias se redondean sin decimales.' : 'Las medias se muestran con un decimal.'}</p>`}`;
}
async function cqColumna(colId) {
  const g = cqGrupo(), c = colId ? g.cols.find((x) => x.id === colId) : null;
  if (CQ.rubricas == null) { try { CQ.rubricas = (await Nube.sala.json('rubricas.json', { lista: [] })).lista || []; } catch { CQ.rubricas = []; } }
  await cargarCurriculo().catch(() => {});
  const crits = criteriosDe(areaDe(g.asig), cicloDe(g.curso)), rubs = CQ.rubricas;
  let tipo = c ? (c.tipo === 'esc' ? `esc:${c.escala}` : c.tipo) : null;
  if (!c) {
    const t = await dialogo({ title: '➕ Nueva columna de notas', html: '<p class="pista">¿Cómo vas a evaluar esta actividad?</p>', fields: [{ name: 'tipo', label: 'Tipo de nota', type: 'select', value: 'num', options: [
      ['num', '🔢 Con un número (sobre 10 o sobre lo que quieras)'],
      ...Object.entries(CQ_ESCALAS).map(([k, [n]]) => [`esc:${k}`, `🏷️ Con iconos o letras: ${n}`]),
      ...rubs.map((r) => [`rub:${r.id}`, `${r.tipo === 'cotejo' ? '☑️ Lista de cotejo' : '📏 Rúbrica'}: ${r.titulo || 'sin título'}`]),
      ['calc', 'ƒ Calculada con otras columnas (media, la más alta o la más baja)']],
      help: rubs.length ? 'Las rúbricas son las de «Rúbricas y listas de cotejo».' : 'Si creas rúbricas en «Rúbricas y listas de cotejo», podrás evaluar con ellas aquí.' }], ok: 'Siguiente' });
    if (!t) return;
    tipo = t.tipo;
  }
  const triAct = String(c?.tri || (CQ.tri === 'final' ? 1 : CQ.tri));
  const otras = cqOrdenCols(g.cols.filter((x) => x.tipo !== 'calc' && x.id !== c?.id));
  const v = await dialogo({
    title: c ? `✏️ ${c.nombre}` : '➕ Nueva columna de notas', ancho: true,
    html: tipo.startsWith('rub') ? `<p class="pista">Se evalúa con la rúbrica «${esc(c ? c.rub.titulo : rubs.find((r) => `rub:${r.id}` === tipo)?.titulo || '')}».</p>` : tipo.startsWith('esc') ? `<p class="pista">Se evalúa con: ${esc(CQ_ESCALAS[tipo.slice(4)][1].map(([s, n, val]) => `${s} ${n} (${String(val).replace('.', ',')})`).join(' · '))}</p>` : '',
    fields: [
      { name: 'nombre', label: 'Nombre', value: c?.nombre || '', placeholder: tipo === 'calc' ? 'Media de los controles' : 'Examen tema 3, Proyecto del agua…' },
      { name: 'tri', label: 'Evaluación', type: 'select', value: triAct, options: CQ_TRIS.map(([t, n]) => [String(t), n]) },
      { name: 'cat', label: 'Categoría (para la media)', type: 'select', value: c?.cat || g.cats[0]?.id, options: g.cats.map((x) => [x.id, `${x.nombre} (${x.peso} %)`]) },
      { name: 'fecha', label: 'Fecha', type: 'date', value: c?.fecha || hoy(), optional: true },
      ...(tipo === 'num' ? [{ name: 'max', label: 'Nota máxima', type: 'number', value: String(c?.max || 10) }] : []),
      ...(tipo === 'calc' ? [
        { name: 'formula', label: 'Cálculo', type: 'select', value: c?.formula || 'media', options: Object.entries(CQ_FORMULAS) },
        { name: 'de', label: 'Con estas columnas', type: 'checks', value: c?.de || [], options: otras.map((x) => [x.id, `${x.tri}.ª · ${x.nombre}`]) }] : []),
      { name: 'cuenta', label: 'Media', type: 'checks', value: c?.cuenta === false ? ['no'] : [], options: [['no', 'No cuenta para la media (actividad «no calificada»)']] },
      ...(crits.length && tipo !== 'calc' ? [{ name: 'crit', label: 'Criterios de evaluación que mide (para las competencias)', type: 'checks', value: c?.crit || [], options: crits.map((x) => [x.cod, `${x.cod} ${x.texto.length > 140 ? x.texto.slice(0, 140) + '…' : x.texto}`]) }] : []),
    ],
    check: c ? 'Quitar esta columna y todas sus notas' : undefined,
    ok: c ? 'Guardar' : 'Crear',
    validate: (x) => (!x.nombre ? 'Ponle un nombre.' : x.max != null && !(cqNum(x.max) > 0) ? 'La nota máxima tiene que ser un número mayor que 0.' : tipo === 'calc' && !x.de.length ? 'Marca al menos una columna para el cálculo.' : ''),
  });
  if (!v) return;
  if (c && v.check) {
    if (!(await dialogo({ title: `¿Quitar «${c.nombre}»?`, html: 'Se borran también todas sus notas. Puedes recuperarla con ↶ Deshacer.', ok: 'Quitar', danger: true }))) return;
    cqCambiar((gg) => { gg.cols = gg.cols.filter((x) => x.id !== c.id); delete gg.notas[c.id]; gg.cols.forEach((x) => { if (x.de) x.de = x.de.filter((y) => y !== c.id); }); });
    if (CQ.orden === `col:${c.id}`) CQ.orden = 'lista';
    toast('Columna quitada.');
    return cqPintar();
  }
  const datos = { nombre: v.nombre, tri: +v.tri, cat: v.cat, fecha: v.fecha || '', cuenta: !v.cuenta.includes('no'), crit: v.crit || [] };
  if (tipo === 'num') datos.max = cqNum(v.max) || 10;
  if (tipo === 'calc') { datos.formula = v.formula; datos.de = v.de; }
  if (!c) {
    if (tipo.startsWith('rub:')) {
      const r = rubs.find((x) => x.id === tipo.slice(4));
      datos.tipo = 'rub';
      datos.rub = { titulo: r.titulo, tipo: r.tipo, niveles: r.tipo === 'cotejo' ? ['Sí', 'No'] : [...r.niveles], criterios: r.criterios.filter((x) => x.texto).map((x) => ({ texto: x.texto })) };
      // Si los criterios de la rúbrica vienen del currículo («1.2 …»), se marcan solos
      if (!datos.crit.length) datos.crit = [...new Set(datos.rub.criterios.map((x) => x.texto.match(/^(\d+\.\d+)\s/)?.[1]).filter((k) => crits.some((y) => y.cod === k)))];
    } else if (tipo.startsWith('esc:')) { datos.tipo = 'esc'; datos.escala = tipo.slice(4); }
    else datos.tipo = tipo;
  }
  cqCambiar((gg) => { if (c) Object.assign(gg.cols.find((x) => x.id === c.id), datos); else gg.cols.push({ id: nuevoId(), ...datos }); });
  CQ.tri = datos.tri;
  cqPintar();
}
function cqGuardarNota($i) {
  const g = cqGrupo(), c = g?.cols.find((x) => x.id === $i.dataset.cqCol);
  if (!c) return;
  const n = cqNum($i.value), max = c.max || 10, previo = g.notas?.[c.id]?.[$i.dataset.al];
  if (Number.isNaN(n) || (n != null && (n < 0 || n > max))) { toast(`La nota tiene que ser un número entre 0 y ${String(max).replace('.', ',')}.`, true); $i.classList.add('cq-error'); return; }
  $i.classList.remove('cq-error');
  if ((previo ?? null) === n) return;
  const gg = cqCambiar((x) => { x.notas[c.id] = x.notas[c.id] || {}; if (n == null) delete x.notas[c.id][$i.dataset.al]; else x.notas[c.id][$i.dataset.al] = n; });
  if (!gg) return;
  // Se repinta lo que depende de la nota sin perder el foco de la casilla
  const al = $i.dataset.al;
  $i.closest('td').className = `cq-c ${cqColor(cqNotaCol(gg, c, al))}`;
  const $fila = $i.closest('tr');
  cqColsTri(gg).forEach((x, k) => { if (x.tipo === 'calc') { const $td = $fila.children[k + 2], nn = cqNotaCol(gg, x, al); if ($td) { $td.className = `cq-c ${cqColor(nn)} cq-calc${x.cuenta === false ? ' cq-nocuenta' : ''}`; $td.textContent = cqFmt(nn) || '—'; } } });
  const $m = document.querySelector(`[data-cq-media="${al}"]`);
  if ($m) $m.innerHTML = cqPildora(gg, cqMediaTri(gg, al, CQ.tri));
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
// Menú flotante para las notas con iconos o letras
function cqMenu($ancla, opciones, alElegir) {
  document.getElementById('cq-menu')?.remove();
  const $m = document.createElement('div');
  $m.id = 'cq-menu'; $m.className = 'cq-menu'; $m.setAttribute('role', 'menu');
  $m.innerHTML = opciones.map((o, i) => `<button type="button" role="menuitem" data-i="${i}" class="${o.on ? 'on' : ''}">${o.html}</button>`).join('');
  document.body.appendChild($m);
  const r = $ancla.getBoundingClientRect(), w = $m.offsetWidth, h = $m.offsetHeight;
  $m.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
  $m.style.top = `${r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
  const cerrar = () => { $m.remove(); document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla, true); };
  const fuera = (e) => { if (!$m.contains(e.target)) cerrar(); };
  const tecla = (e) => { if (e.key === 'Escape') { cerrar(); $ancla.focus(); } };
  setTimeout(() => { document.addEventListener('pointerdown', fuera, true); document.addEventListener('keydown', tecla, true); });
  $m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { cerrar(); alElegir(opciones[+b.dataset.i].valor); } });
  $m.querySelector('button')?.focus();
}
function cqElegirEscala($b) {
  const g = cqGrupo(), c = g.cols.find((x) => x.id === $b.dataset.cqEsc), al = $b.dataset.al, v = g.notas?.[c.id]?.[al];
  cqMenu($b, [...CQ_ESCALAS[c.escala][1].map(([s, n], i) => ({ html: `<b>${esc(s)}</b> ${esc(n)}`, valor: i, on: v === i })), { html: '🧽 Borrar', valor: null }], (val) => {
    cqCambiar((x) => { x.notas[c.id] = x.notas[c.id] || {}; if (val == null) delete x.notas[c.id][al]; else x.notas[c.id][al] = val; });
    cqPintar();
    // Sigue con el siguiente alumno de la misma columna
    const todos = [...document.querySelectorAll(`[data-cq-esc="${c.id}"]`)], i = todos.findIndex((x) => x.dataset.al === al);
    todos[i + 1]?.focus();
  });
}
function cqExportar() {
  const g = cqGrupo(), cols = cqOrdenCols(g.cols);
  const celda = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const cab = ['Alumno', ...cols.map((c) => `${c.tri}.ª · ${c.nombre}`), ...CQ_TRIS.map(([, n]) => `Media ${n}`), 'Final', 'Calificación final'];
  const filas = g.alumnos.map((al) => [al.nombre, ...cols.map((c) => (c.tipo === 'esc' && g.notas?.[c.id]?.[al.id] != null ? CQ_ESCALAS[c.escala][1][g.notas[c.id][al.id]][0] : cqFmt(cqNotaCol(g, c, al.id)))),
    ...CQ_TRIS.map(([t]) => cqFmtM(g, cqMediaTri(g, al.id, t))), cqFmtM(g, cqFinal(g, al.id)), cqTermino(cqRed(g, cqFinal(g, al.id)))]);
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
function cqVistaAsistencia(g, $v) {
  const f = CQ.fecha || hoy(), dia = g.asis[f];
  const dias = cqDiasLista(g);
  const presentes = dia ? g.alumnos.filter((al) => !dia[al.id] || dia[al.id] === 'R').length : 0;
  const clases = cqClasesDia(g, f);
  $v.innerHTML = `<div class="cq-herr"><button class="cq-btn" type="button" data-cq-dia="-1" aria-label="Día anterior">‹</button><label class="cq-fecha"><input type="date" id="cq-fecha" value="${f}" aria-label="Día"></label><button class="cq-btn" type="button" data-cq-dia="1" aria-label="Día siguiente">›</button>
      <button class="cq-btn principal" type="button" data-cq-todos>✓ Todos presentes</button>
      <span class="cq-estado${dia ? ' ok' : ''}">${dia ? `● Lista pasada · ${presentes} de ${g.alumnos.length} en clase` : '○ Sin pasar lista'}${clases.length ? ` · 🕘 ${clases.map((h) => h.ini).join(', ')}` : ''}</span>
      ${cqBuscador()}</div>
    <div class="cq-hoja"><ul class="cq-filas">${g.alumnos.map((al, i) => { const e = dia?.[al.id] || ''; return `<li ${cqFila(al)}><span class="cq-n">${i + 1}</span>${cqAlumno(al)}
      <span class="cq-asis-seg" role="group" aria-label="${esc(al.nombre)}">${CQ_ESTADOS.map(([k, l, t]) => { const on = !!dia && e === k; return `<button type="button" class="cq-a cq-a-${l}${on ? ' on' : ''}" data-cq-asis="${k}" data-al="${al.id}" aria-pressed="${on}" title="${t}">${l}</button>`; }).join('')}</span></li>`; }).join('')}</ul></div>
    <p class="cq-g-ley">${CQ_ESTADOS.map(([, l, t]) => `<span><b class="cq-a cq-a-${l} on mini">${l}</b>${t}</span>`).join('')}<span>También puedes pasar lista tocando a los alumnos en el 🪑 Plano.</span></p>
    <h3 class="cq-sub">📈 Resumen · ${dias.length} día${dias.length === 1 ? '' : 's'} con lista pasada</h3>
    <div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${CQ_ESTADOS.slice(1).map(([, l]) => `<th><span class="cq-a cq-a-${l} on mini">${l}</span> ${{ F: 'Faltas', R: 'Retrasos', J: 'Justificadas' }[l]}</th>`).join('')}<th>Asistencia</th></tr></thead>
      <tbody>${g.alumnos.map((al) => { const a = cqAsisAlumno(g, al.id); return `<tr><th class="cq-al">${cqAlumno(al)}</th><td class="cq-num">${a.F || ''}</td><td class="cq-num">${a.R || ''}</td><td class="cq-num">${a.J || ''}</td><td class="cq-num"><span class="cq-pildora ${a.pct == null ? '' : a.pct < 85 ? 'cq-mal' : a.pct < 95 ? 'cq-medio' : 'cq-bien'}">${a.pct == null ? '—' : a.pct + ' %'}</span></td></tr>`; }).join('')}</tbody></table></div>`;
}

// ---------- Diario de clase: horario de colegio (días × horas) ----------
// Las horas son las mismas para todos tus grupos (como el horario del cole). Cada apunte es de un día y una hora.
const cqFranjas = (d = cqDatos()) => d.franjas || FRANJAS_DEF;
const cqSesiones = (g, f) => g.sesiones.filter((s) => s.fecha === f).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
const cqSesion = (g, f, hora) => g.sesiones.find((s) => s.fecha === f && s.hora === hora);
const cqFechaLarga = (f) => new Date(f + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const cqClaseA = (g, dia, ini) => g.horario.find((h) => h.dia === dia && h.ini === ini);
function cqVistaDiario(g, $v) {
  const f = CQ.dFecha || hoy(), d = cqDatos(), franjas = cqFranjas(d), a = asignatura(g.asig);
  const recs = g.recordatorios.filter((r) => !r.hecho).sort((x, y) => (x.fecha || '9').localeCompare(y.fecha || '9'));
  const hechos = g.recordatorios.filter((r) => r.hecho).length;
  const movil = matchMedia('(max-width: 700px)').matches;
  const modo = CQ.diario === 'mes' ? 'mes' : CQ.diario === 'dia' || (movil && CQ.diario !== 'semana') ? 'dia' : 'semana';
  let cuerpo = '';
  if (modo !== 'mes') {
    const lunes = lunesDe(new Date(f + 'T12:00'));
    const dias = modo === 'dia' ? [f] : CQ_DIAS.map((_, i) => sumarDias(lunes, i));
    // Otras clases tuyas a esa hora (de tus otros grupos del cuaderno), para que se vea el horario completo
    const otros = d.grupos.filter((x) => x.id !== g.id);
    const celda = (iso, fr) => {
      const dia = cqHoyDia(iso), mia = cqClaseA(g, dia, fr.ini), s = cqSesion(g, iso, fr.ini);
      const otro = !mia && otros.find((x) => x.horario.some((h) => h.dia === dia && h.ini === fr.ini));
      const finde = dia > 4;
      if (finde) return '<td class="cq-h-vacia"></td>';
      return `<td class="cq-h-celda${mia ? ' mia' : ''}${s ? ' con' : ''}${otro ? ' otro' : ''}${iso === hoy() ? ' hoy' : ''}">
        <button type="button" class="cq-h-btn" data-cq-hueco="${iso}|${fr.ini}" aria-label="${esc(cqFechaLarga(iso))}, ${fr.ini}">
        ${mia ? `<span class="cq-h-asig">${a?.icono || '📒'} ${esc(g.nombre)}</span>` : otro ? `<span class="cq-h-otro">${asignatura(otro.asig)?.icono || '📒'} ${esc(otro.nombre)}</span>` : ''}
        ${s ? `${s.tema ? `<b class="cq-h-tema">${esc(s.tema)}</b>` : ''}${s.hecho ? `<span class="cq-h-txt">${esc(s.hecho)}</span>` : ''}${s.deberes ? `<span class="cq-h-deb">📝 ${esc(s.deberes)}</span>` : ''}${s.recursos ? '<span class="cq-h-deb">🔗 Recursos</span>' : ''}`
          : `<span class="cq-h-mas" aria-hidden="true">＋</span>`}</button></td>`;
    };
    cuerpo = `<div class="cq-hoja cq-horario-hoja"><table class="cq-horario${modo === 'dia' ? ' uno' : ''}">
      <thead><tr><th class="cq-h-hora">Hora</th>${dias.map((iso) => { const dt = new Date(iso + 'T12:00'); return `<th class="${iso === hoy() ? 'hoy' : ''}"><button type="button" class="cq-h-dia" data-cq-ir-dia="${iso}">${dt.toLocaleDateString('es-ES', { weekday: 'long' })}<small>${dt.getDate()} ${dt.toLocaleDateString('es-ES', { month: 'short' })}${g.asis[iso] ? ' · ✓ lista' : ''}</small></button></th>`; }).join('')}</tr></thead>
      <tbody>${franjas.map((fr) => (fr.recreo
        ? `<tr class="cq-h-recreo"><th class="cq-h-hora">${esc(fr.ini)}<small>${esc(fr.fin)}</small></th><td colspan="${dias.length}">☕ Recreo</td></tr>`
        : `<tr><th class="cq-h-hora">${esc(fr.ini)}<small>${esc(fr.fin)}</small></th>${dias.map((iso) => celda(iso, fr)).join('')}</tr>`)).join('')}</tbody></table></div>
      <p class="cq-g-ley"><span><i class="cq-ley-clase"></i>Tus horas con ${esc(g.nombre)}</span><span><i class="cq-ley-otro"></i>Otros grupos tuyos</span><span>Toca cualquier hueco (＋) para apuntar qué se hace ese día a esa hora.</span></p>`;
  } else {
    const d0 = new Date(f.slice(0, 8) + '01T12:00'), mes = d0.getMonth(), desfase = (d0.getDay() + 6) % 7;
    const celdas = [];
    for (let i = 0; i < desfase; i++) celdas.push('<span></span>');
    for (let x = new Date(d0); x.getMonth() === mes; x.setDate(x.getDate() + 1)) {
      const iso = fechaISO(x), ses = cqSesiones(g, iso), cl = cqClasesDia(g, iso).length, finde = x.getDay() === 0 || x.getDay() === 6;
      celdas.push(`<button type="button" class="cq-mes-dia${iso === hoy() ? ' hoy' : ''}${cl ? ' clase' : ''}${finde ? ' finde' : ''}" data-cq-ir-dia="${iso}"><b>${x.getDate()}</b>${ses.map((s) => `<small>${esc(s.hora || '')} ${esc((s.tema || s.hecho || '📝').slice(0, 26))}</small>`).join('')}${g.asis[iso] ? '<i title="Lista pasada">✓</i>' : ''}</button>`);
    }
    cuerpo = `<div class="cq-mes"><div class="cq-mes-cab">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div><div class="cq-mes-rejilla">${celdas.join('')}</div></div>
      <p class="cq-g-ley"><span><i class="cq-ley-clase"></i>Día con clase según tu horario</span><span>✓ Lista pasada</span><span>Toca un día para verlo por horas.</span></p>`;
  }
  const paso = modo === 'dia' ? 1 : modo === 'semana' ? 7 : 31;
  const titulo = modo === 'mes' ? new Date(f + 'T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) : modo === 'semana' ? textoSemana(lunesDe(new Date(f + 'T12:00'))) : cqFechaLarga(f);
  $v.innerHTML = `<div class="cq-herr"><div class="cq-seg" role="group" aria-label="Vista">${[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(([k, t]) => `<button type="button" class="${modo === k ? 'on' : ''}" data-cq-diario="${k}">${t}</button>`).join('')}</div>
      <button class="cq-btn" type="button" data-cq-dmover="-${paso}" aria-label="Anterior">‹</button><button class="cq-btn" type="button" data-cq-ir-hoy>Hoy</button><button class="cq-btn" type="button" data-cq-dmover="${paso}" aria-label="Siguiente">›</button>
      <b class="cq-dtitulo">${esc(titulo)}</b>
      <span class="cq-herr-fin"><label class="cq-fecha"><input type="date" id="cq-dfecha" value="${f}" aria-label="Ir a un día"></label>
      <button class="cq-btn" type="button" data-cq-horas title="Cambiar las horas del horario">🕘 Horas</button>${g.horario.length ? '' : '<button class="cq-btn" type="button" data-cq-hor-agenda title="Traer tus clases de Mi agenda">📥 Traer de Mi agenda</button>'}</span></div>
    ${g.horario.length ? '' : `<p class="cq-privado">👆 Toca un hueco y marca <b>«Tengo clase con ${esc(g.nombre)} a esta hora todas las semanas»</b> para hacer tu horario. Así se colorean tus horas.</p>`}
    ${cuerpo}
    <section class="cq-tarjeta cq-recs"><h3>🔔 Recordatorios de esta clase</h3>
      <form id="cq-rec-form" class="cq-rec-nuevo"><input name="texto" placeholder="Corregir los cuadernos, pedir la autorización…" aria-label="Nuevo recordatorio"><input type="date" name="fecha" aria-label="Para el día"><button class="cq-btn principal">＋</button></form>
      ${recs.length ? `<ul class="cq-mini">${recs.map((r) => `<li><label><input type="checkbox" data-cq-rec="${r.id}"> ${esc(r.texto)}</label>${r.fecha ? `<small class="${r.fecha < hoy() ? 'cq-mal' : ''}">${esc(fmtCorto(r.fecha))}</small>` : ''}<button type="button" class="cq-x" data-cq-rec-quitar="${r.id}" aria-label="Quitar">✕</button></li>`).join('')}</ul>` : '<p class="pista">No tienes nada pendiente.</p>'}
      ${hechos ? `<p class="pista">${hechos} hecho${hechos === 1 ? '' : 's'}. <button class="boton mini" type="button" data-cq-rec-limpiar>Quitar los hechos</button></p>` : ''}</section>`;
}
// Apuntar qué se hace un día a una hora
async function cqHueco(iso, ini) {
  const g = cqGrupo(), fr = cqFranjas().find((x) => x.ini === ini) || { ini, fin: '' }, dia = cqHoyDia(iso);
  const s = cqSesion(g, iso, ini) || {}, mia = !!cqClaseA(g, dia, ini);
  const anterior = g.sesiones.filter((x) => x.fecha < iso && x.notas).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))[0];
  const faltan = g.asis[iso] ? g.alumnos.filter((al) => ['F', 'J'].includes(g.asis[iso][al.id])).map((al) => al.nombre) : null;
  const v = await dialogo({
    title: `📔 ${cqFechaLarga(iso).replace(/ de \d{4}$/, '')} · ${ini}${fr.fin ? `–${fr.fin}` : ''}`, ancho: true,
    html: `<p class="pista">${esc(g.nombre)}${faltan ? ` · ${faltan.length ? `Faltaron: ${esc(faltan.join(', '))}` : 'Vinieron todos'}` : ''}</p>${anterior && !s.id ? `<p class="cq-privado">📌 Apuntaste para la próxima clase (${esc(fmtCorto(anterior.fecha))}): ${esc(anterior.notas)}</p>` : ''}`,
    fields: [
      { name: 'tema', label: 'Tema o sesión', value: s.tema || '', placeholder: 'Tema 4: las fracciones · sesión 2', optional: true },
      { name: 'hecho', label: 'Qué se hace', type: 'textarea', value: s.hecho || '', placeholder: 'Explicación, actividades, cómo ha ido…', optional: true },
      { name: 'deberes', label: 'Deberes y tareas', value: s.deberes || '', placeholder: 'Ficha 12, ejercicios 3 y 4 de la página 45…', optional: true },
      { name: 'recursos', label: 'Recursos y enlaces', value: s.recursos || '', placeholder: 'Vídeo, presentación, página del libro…', optional: true },
      { name: 'notas', label: 'Para la próxima clase', value: s.notas || '', placeholder: 'Repasar…, terminar…', optional: true },
      { name: 'fija', label: 'Horario', type: 'checks', value: mia ? ['si'] : [], options: [['si', `Tengo clase con ${g.nombre} a esta hora todas las semanas (${CQ_DIAS[dia] || ''})`]] },
    ],
    check: s.id ? 'Borrar lo apuntado en este hueco' : undefined, ok: 'Guardar', validate: () => '',
  });
  if (!v) return;
  cqCambiar((x) => {
    const fija = v.fija.includes('si'), ya = cqClaseA(x, dia, ini);
    if (fija && !ya && dia < 5) x.horario.push({ dia, ini, fin: fr.fin || ini });
    if (!fija && ya) x.horario = x.horario.filter((h) => h !== ya);
    x.horario.sort((p, q) => p.dia - q.dia || p.ini.localeCompare(q.ini));
    x.sesiones = x.sesiones.filter((y) => !(y.fecha === iso && y.hora === ini));
    const datos = { tema: v.tema, hecho: v.hecho, deberes: v.deberes, recursos: v.recursos, notas: v.notas };
    if (!v.check && Object.values(datos).some(Boolean)) x.sesiones.push({ id: s.id || nuevoId(), fecha: iso, hora: ini, ...datos });
  });
  cqPintar();
  toast(v.check ? 'Hueco vaciado.' : 'Guardado en el diario.', false, { texto: 'Deshacer', fn: () => cqDeshacer() });
}
// Horas del horario (iguales para todos tus grupos)
async function cqHoras() {
  const d = cqDatos(), fr = cqFranjas(d);
  const v = await dialogo({ title: '🕘 Horas del horario', html: '<p class="pista">Una franja en cada línea, con la hora de empezar y la de terminar. Escribe «recreo» detrás para el recreo. Sirve para todos tus grupos.</p>',
    fields: [{ name: 't', label: 'Franjas', type: 'textarea', value: fr.map((x) => `${x.ini}-${x.fin}${x.recreo ? ' recreo' : ''}`).join('\n') }], ok: 'Guardar',
    validate: (x) => { const l = cqLeerHoras(x.t); return !l ? 'Escribe cada franja así: 09:00-09:45' : !l.length ? 'Pon al menos una franja.' : ''; } });
  if (!v) return;
  const l = cqLeerHoras(v.t), dd = cqDatos();
  dd.franjas = l;
  if (cqGuardar(dd)) { toast('Horas guardadas.'); cqPintar(); }
}
function cqLeerHoras(t) {
  const l = [];
  for (const linea of t.split(/\n/).map((x) => x.trim()).filter(Boolean)) {
    const m = linea.match(/^(\d{1,2})[:.](\d{2})\s*[-–a]+\s*(\d{1,2})[:.](\d{2})\s*(recreo)?/i);
    if (!m) return null;
    const p = (h, mm) => `${h.padStart(2, '0')}:${mm}`;
    l.push({ ini: p(m[1], m[2]), fin: p(m[3], m[4]), ...(m[5] ? { recreo: true } : {}) });
  }
  return l.sort((a, b) => a.ini.localeCompare(b.ini));
}
async function cqTraerAgenda() {
  const g = cqGrupo();
  const ag = agLeer();
  if (!ag.horario || !Object.keys(ag.horario).length) return toast('Tu agenda de este dispositivo no tiene clases. Ponlas en 🗓️ Mi agenda o toca los huecos del diario.', true);
  const franjas = ag.franjas || FRANJAS_DEF, l = [];
  for (const [k, h] of Object.entries(ag.horario || {})) {
    const [dia, j] = k.split('-').map(Number), fr = franjas[j];
    if (fr && h.curso === g.curso && (!g.asig || !h.asig || h.asig === g.asig)) l.push({ dia, ini: fr.ini, fin: fr.fin });
  }
  if (!l.length) return toast('En tu agenda no hay clases de este curso y área. Toca los huecos del diario para marcar tus horas.', true);
  const d = cqDatos(), x = cqGrupo(d);
  if (ag.franjas) d.franjas = ag.franjas; // mismas horas que tu agenda
  x.horario = l.sort((a, b) => a.dia - b.dia || a.ini.localeCompare(b.ini));
  if (!cqGuardar(d)) return;
  toast(`${l.length} clase${l.length === 1 ? '' : 's'} a la semana traída${l.length === 1 ? '' : 's'} de tu agenda.`);
  cqPintar();
}

// ---------- Resumen y estadísticas ----------
function cqVistaResumen(g, $v) {
  const tri = CQ.tri, medias = g.alumnos.map((al) => ({ al, m: cqMediaDeTri(g, al.id, tri) })).filter((x) => x.m != null);
  const r = (x) => cqRed(g, x);
  const media = cqMediaDe(medias.map((x) => x.m)), aprob = medias.filter((x) => r(x.m) >= 5).length;
  const max = medias.reduce((a, b) => (!a || b.m > a.m ? b : a), null), min = medias.reduce((a, b) => (!a || b.m < a.m ? b : a), null);
  const asis = g.alumnos.map((al) => cqAsisAlumno(g, al.id).pct).filter((x) => x != null);
  const pos = g.obs.filter((o) => o.tipo === '+').length, neg = g.obs.filter((o) => o.tipo === '-').length;
  const dist = Object.keys(CQ_TERMINOS).map((t) => [t, medias.filter((x) => cqTermino(r(x.m)) === t).length]);
  const colsD = { IN: '#ef4444', SU: '#f59e0b', BI: '#eab308', NT: '#10b981', SB: '#047857' };
  const maxD = Math.max(1, ...dist.map(([, n]) => n));
  const cols = cqColsTri(g);
  const comp = cqCompetencias(g, tri);
  const atencion = g.alumnos.map((al) => { const m = cqMediaDeTri(g, al.id, tri), a = cqAsisAlumno(g, al.id), n = g.obs.filter((o) => o.al === al.id && o.tipo === '-').length; const motivos = [m != null && r(m) < 5 ? `media ${cqFmtM(g, m)}` : '', a.pct != null && a.pct < 85 ? `asistencia ${a.pct} %` : '', n >= 3 ? `${n} 👎` : ''].filter(Boolean); return { al, motivos }; }).filter((x) => x.motivos.length);
  // Comparar alumnos (radar por competencias específicas o por categorías)
  CQ.comparar = CQ.comparar.filter((id) => g.alumnos.some((a) => a.id === id));
  const porCE = comp && comp.ces.length >= 3;
  const ejes = porCE ? comp.ces.map((ce) => `CE ${ce.n}`) : g.cats.map((c) => c.nombre.split(' ')[0]);
  const valor = (al, i) => {
    if (porCE) return comp.notaCE(al, comp.ces[i].n);
    const cat = g.cats[i], ns = g.cols.filter((c) => (tri === 'final' || c.tri === tri) && c.cat === cat.id && c.cuenta !== false).map((c) => cqNotaCol(g, c, al)).filter((x) => x != null);
    return cqMediaDe(ns);
  };
  const series = [{ nombre: 'Media de la clase', color: '#94a3b8', discontinua: true, valores: ejes.map((_, i) => cqMediaDe(g.alumnos.map((al) => valor(al.id, i)).filter((x) => x != null))) },
    ...CQ.comparar.map((id, k) => ({ nombre: g.alumnos.find((a) => a.id === id).nombre, color: ['#3b82f6', '#ef4444', '#10b981'][k], valores: ejes.map((_, i) => valor(id, i)) }))];
  $v.innerHTML = `<div class="cq-kpis">
      <div class="cq-kpi"><small>Media de la clase</small>${cqPildora(g, media)}</div>
      <div class="cq-kpi"><small>Aprobados</small><b>${medias.length ? Math.round((aprob / medias.length) * 100) : '—'}${medias.length ? ' %' : ''}</b><small>${aprob} de ${medias.length}</small></div>
      <div class="cq-kpi"><small>Nota más alta</small>${cqPildora(g, max?.m)}<small>${esc(max?.al.nombre || '')}</small></div>
      <div class="cq-kpi"><small>Nota más baja</small>${cqPildora(g, min?.m)}<small>${esc(min?.al.nombre || '')}</small></div>
      <div class="cq-kpi"><small>Asistencia</small><b>${asis.length ? Math.round(cqMediaDe(asis)) + ' %' : '—'}</b><small>${cqDiasLista(g).length} días</small></div>
      <div class="cq-kpi"><small>Observaciones</small><b>👍 ${pos} · 👎 ${neg}</b></div></div>
    <div class="cq-dos">
      <section class="cq-tarjeta"><h3>📊 Reparto de calificaciones</h3>${medias.length ? `<div class="cq-histo">${dist.map(([t, n]) => `<div class="cq-histo-col"><b>${n}</b><span style="height:${Math.round((n / maxD) * 120)}px;background:${colsD[t]}"></span><small title="${CQ_TERMINOS[t]}">${t}</small></div>`).join('')}</div>` : '<p class="pista">Todavía no hay medias.</p>'}</section>
      <section class="cq-tarjeta"><h3>🚩 Necesitan atención</h3>${atencion.length ? `<ul class="cq-mini">${atencion.map(({ al, motivos }) => `<li>${cqAlumno(al)} <small>${esc(motivos.join(' · '))}</small></li>`).join('')}</ul>` : '<p class="pista">Nadie por ahora: ni medias suspensas, ni asistencia por debajo del 85 %, ni 3 o más 👎.</p>'}</section></div>
    ${tri !== 'final' && cols.length ? `<h3 class="cq-sub">📝 Por actividad</h3><div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Actividad</th><th>Media</th><th>Aprobados</th><th>Más alta</th><th>Más baja</th><th>Sin nota</th></tr></thead>
      <tbody>${cols.map((c) => { const ns = g.alumnos.map((al) => cqNotaCol(g, c, al.id)).filter((x) => x != null), ap = ns.filter((x) => x >= 5).length, m = cqMediaDe(ns); return `<tr><th class="cq-al"><span class="cq-al-in"><i class="cq-punto" style="background:${cqColorCat(g, c.cat)}"></i>${esc(c.nombre)}</span></th>
        <td class="cq-c ${cqColor(m)}">${cqFmt(m) || '—'}</td><td class="cq-num">${ns.length ? `${Math.round((ap / ns.length) * 100)} % ${cqBarra(ap, ns.length, '#10b981')}` : '—'}</td><td class="cq-num">${ns.length ? cqFmt(Math.max(...ns)) : '—'}</td><td class="cq-num">${ns.length ? cqFmt(Math.min(...ns)) : '—'}</td><td class="cq-num">${g.alumnos.length - ns.length || ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
    <section class="cq-tarjeta"><h3>🕸️ Comparar alumnos</h3><p class="pista">Elige hasta tres alumnos para compararlos con la media de la clase ${porCE ? 'en cada competencia específica' : 'en cada categoría de notas'}.</p>
      <div class="cq-chips-al">${g.alumnos.map((al) => `<button type="button" class="cq-chip-al${CQ.comparar.includes(al.id) ? ' on' : ''}" data-cq-comparar="${al.id}">${cqAvatar(al)}${esc(al.nombre)}</button>`).join('')}</div>
      ${cqRadar(ejes, series)}</section>`;
}

// ---------- Competencias ----------
function cqVistaCompetencias(g, $v) {
  if (!CURR) { $v.innerHTML = '<div class="cq-vacio-app"><span>📡</span><p>No se ha podido cargar el currículo. Comprueba la conexión y vuelve a entrar.</p></div>'; return; }
  const comp = cqCompetencias(g);
  if (!comp) { $v.innerHTML = '<div class="cq-vacio-app"><span>🎯</span><p>Para ver las competencias, pon el curso y el área del grupo.</p><button class="cq-btn principal" type="button" data-cq-vista="alumnos">⚙️ Ajustes</button></div>'; return; }
  const { area, ciclo, usados, ces, claves, notaCrit, notaCE, notaClave } = comp;
  const td = (x) => `<td class="cq-c ${cqColor(x)}">${cqFmt(x) || '—'}</td>`;
  if (!usados.length) {
    $v.innerHTML = `<div class="cq-vacio-app"><span>🎯</span><p>Ninguna nota de ${CQ.tri === 'final' ? 'este curso' : 'esta evaluación'} está unida a criterios de evaluación.</p><p class="pista">En «📊 Notas», toca el nombre de una columna y marca qué criterios mide. Con las rúbricas hechas desde el currículo se marcan solos.</p><button class="cq-btn principal" type="button" data-cq-vista="notas">📊 Ir a las notas</button></div>`;
    return;
  }
  const tabla = (cab, celdas) => `<div class="cq-hoja"><table class="cq-grid"><thead><tr><th class="cq-al">Alumno</th>${cab}</tr></thead><tbody>${g.alumnos.map((al) => `<tr><th class="cq-al">${cqAlumno(al)}</th>${celdas(al.id)}</tr>`).join('')}</tbody></table></div>`;
  $v.innerHTML = `<p class="pista">${esc(area.nombre)} · ${ciclo}.º ciclo. La nota de cada criterio es la media de las notas que lo miden; la de cada competencia, la media de sus criterios.</p>
    <section class="panel"><h2>🎯 Competencias específicas</h2>
      ${tabla(ces.map((ce) => `<th title="${esc(ce.enunciado)}">CE ${ce.n}<small>${usados.filter((k) => k.ce === ce.n).map((k) => k.cod).join(', ')}</small></th>`).join(''), (al) => ces.map((ce) => td(notaCE(al, ce.n))).join(''))}
      <details class="cq-detalle"><summary>Ver qué dice cada competencia</summary><ul>${ces.map((ce) => `<li><b>CE ${ce.n}.</b> ${esc(ce.enunciado)}</li>`).join('')}</ul></details></section>
    <section class="panel"><h2>🔑 Competencias clave</h2><p class="pista">Media de las competencias específicas que llevan algún descriptor de cada competencia clave.</p>
      ${tabla(claves.map((K) => `<th title="${esc(CURR.competenciasClave[K])}">${K}</th>`).join(''), (al) => claves.map((K) => td(notaClave(al, K))).join(''))}</section>
    <section class="panel"><h2>📋 Criterios de evaluación</h2>
      ${tabla(usados.map((k) => `<th title="${esc(k.texto)}">${k.cod}</th>`).join(''), (al) => usados.map((k) => td(notaCrit(al, k.cod))).join(''))}</section>`;
}

// ---------- Observaciones ----------
function cqVistaObs(g, $v) {
  const n = (al, t) => g.obs.filter((o) => o.al === al && o.tipo === t).length;
  const lista = g.obs.filter((o) => !CQ.alObs || o.al === CQ.alObs).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 100);
  const alumno = (id) => g.alumnos.find((x) => x.id === id) || { id, nombre: '(alumno quitado)' };
  $v.innerHTML = `<div class="cq-herr"><span class="pista">Toca 👍 o 👎 para apuntarlo al momento, o 📝 para escribir una nota.</span>${cqBuscador()}</div>
    <div class="cq-hoja"><ul class="cq-filas">${g.alumnos.map((al, i) => `<li ${cqFila(al)}><span class="cq-n">${i + 1}</span>${cqAlumno(al)}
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
  toast(`${CQ_OBS[tipo][0]} apuntado a ${al.nombre}.`, false, { texto: 'Deshacer', fn: () => cqDeshacer() });
}

// ---------- Plano de clase (varios por grupo) ----------
const cqPlano = (g) => g.planos.find((p) => p.id === g.planoId) || g.planos[0];
function cqVistaPlano(g, $v) {
  const p = cqPlano(g), quien = {};
  for (const [al, s] of Object.entries(p.sitio)) if (g.alumnos.some((x) => x.id === al)) quien[s] = al;
  const alumno = (id) => g.alumnos.find((x) => x.id === id);
  const sinSitio = g.alumnos.filter((al) => !p.sitio[al.id]);
  const obs = (al, t) => g.obs.filter((o) => o.al === al && o.tipo === t).length;
  const f = CQ.fecha || hoy(), dia = g.asis[f], lista = CQ.modoPlano === 'lista';
  $v.innerHTML = `<div class="cq-herr"><select id="cq-plano-sel" class="cq-select" aria-label="Plano">${g.planos.map((x) => `<option value="${x.id}"${x.id === p.id ? ' selected' : ''}>🪑 ${esc(x.nombre)}</option>`).join('')}</select>
      <button class="cq-btn" type="button" data-cq-plano-nuevo title="Nuevo plano">＋</button><button class="cq-btn" type="button" data-cq-plano-editar title="Cambiar nombre y tamaño">✏️</button>
      <div class="cq-seg" role="group" aria-label="Modo">${[['colocar', '🪑 Colocar'], ['lista', '✅ Pasar lista'], ['anotar', '👍 Anotar']].map(([k, t]) => `<button type="button" class="${CQ.modoPlano === k ? 'on' : ''}" data-cq-modo="${k}">${t}</button>`).join('')}</div>
      ${CQ.modoPlano === 'colocar' ? '<button class="cq-btn" type="button" data-cq-azar>🎲 Al azar</button><button class="cq-btn" type="button" data-cq-vaciar>🧹 Vaciar</button>' : ''}
      ${lista ? `<span class="cq-estado${dia ? ' ok' : ''}">📅 ${esc(fmtCorto(f))} · ${dia ? '● Lista pasada' : '○ Sin pasar lista'}</span>` : ''}
      <button class="cq-btn" type="button" data-cq-plano-imprimir title="Imprimir el plano">🖨️</button></div>
    <div class="cq-hoja cq-aula"><div class="cq-pizarra">Pizarra</div>
      <div class="cq-plano" style="--cols:${p.cols}">${Array.from({ length: p.filas * p.cols }, (_, i) => { const s = `${Math.floor(i / p.cols)}-${i % p.cols}`, id = quien[s], al = id && alumno(id), e = dia?.[id] || (dia ? 'P' : '');
        return `<button type="button" class="cq-sitio${al ? ' ocupado' : ''}${al && lista && e ? ` cq-sitio-${e}` : ''}" data-cq-sitio="${s}" aria-label="${al ? esc(al.nombre) : 'Sitio vacío'}">${al ? `${cqAvatar(al, 'grande')}<b>${esc(al.nombre)}</b>${lista && e ? `<span class="cq-a cq-a-${e} on mini">${e}</span>` : obs(id, '+') || obs(id, '-') ? `<small>${obs(id, '+') ? `👍${obs(id, '+')}` : ''} ${obs(id, '-') ? `👎${obs(id, '-')}` : ''}</small>` : ''}` : '<span class="cq-mas" aria-hidden="true">＋</span>'}</button>`; }).join('')}</div></div>
    <p class="pista">${{ colocar: 'Toca un sitio para sentar a un alumno.', lista: 'Toca a un alumno para cambiar: presente → falta → retraso → justificada. La lista es la de hoy (cámbiala en ✅ Asistencia).', anotar: 'Toca a un alumno para apuntarle algo.' }[CQ.modoPlano]}${sinSitio.length ? ` Sin sitio: ${sinSitio.map((al) => esc(al.nombre)).join(', ')}.` : ''}</p>`;
}
async function cqSitio(s) {
  const g = cqGrupo(), p = cqPlano(g), actual = Object.entries(p.sitio).find(([, x]) => x === s)?.[0];
  if (CQ.modoPlano === 'anotar') { if (actual) cqAnotar(actual, '?'); else toast('En ese sitio no hay nadie. Cambia a «🪑 Colocar».'); return; }
  if (CQ.modoPlano === 'lista') {
    if (!actual) return;
    const f = CQ.fecha || hoy(), sig = { '': 'F', F: 'R', R: 'J', J: '' };
    cqCambiar((x) => { x.asis[f] = x.asis[f] || {}; const n = sig[x.asis[f][actual] || '']; if (n) x.asis[f][actual] = n; else delete x.asis[f][actual]; });
    return cqPintar();
  }
  const v = await dialogo({ title: '🪑 ¿Quién se sienta aquí?', fields: [{ name: 'al', label: 'Alumno', type: 'select', value: actual || '',
    options: [['', '— Sitio vacío —'], ...g.alumnos.map((al) => [al.id, `${al.nombre}${p.sitio[al.id] && al.id !== actual ? ' (se cambia de sitio)' : ''}`])] }], ok: 'Guardar', validate: () => '' });
  if (!v) return;
  cqCambiar((x) => { const pp = cqPlano(x); if (actual) delete pp.sitio[actual]; if (v.al) pp.sitio[v.al] = s; });
  cqPintar();
}
async function cqPlanoDatos(p) {
  const v = await dialogo({ title: p ? '✏️ Plano' : '➕ Nuevo plano', fields: [
    { name: 'nombre', label: 'Nombre', value: p?.nombre || '', placeholder: 'En grupos, Examen, Laboratorio…' },
    { name: 'filas', label: 'Filas de mesas', type: 'number', value: String(p?.filas || 5) },
    { name: 'cols', label: 'Mesas por fila', type: 'number', value: String(p?.cols || 6) }],
    check: p && cqGrupo().planos.length > 1 ? 'Borrar este plano' : undefined, ok: p ? 'Guardar' : 'Crear',
    validate: (x) => (!x.nombre ? 'Ponle un nombre.' : !(+x.filas >= 1 && +x.filas <= 12 && +x.cols >= 1 && +x.cols <= 12) ? 'Entre 1 y 12 filas y mesas por fila.' : '') });
  if (!v) return;
  cqCambiar((g) => {
    if (p && v.check) { g.planos = g.planos.filter((x) => x.id !== p.id); g.planoId = g.planos[0].id; return; }
    const datos = { nombre: v.nombre, filas: +v.filas, cols: +v.cols };
    if (p) { const pp = g.planos.find((x) => x.id === p.id); Object.assign(pp, datos); for (const [al, s] of Object.entries(pp.sitio)) { const [f, c] = s.split('-').map(Number); if (f >= pp.filas || c >= pp.cols) delete pp.sitio[al]; } }
    else { if (g.planos.length >= 10) return toast('Como mucho, 10 planos por grupo.', true); const n = { id: nuevoId(), ...datos, sitio: {} }; g.planos.push(n); g.planoId = n.id; }
  });
  cqPintar();
}

// ---------- Ficha del alumno ----------
function cqVistaFicha(g, $v) {
  const i = g.alumnos.findIndex((x) => x.id === CQ.al), al = g.alumnos[i];
  if (!al) { CQ.vista = 'notas'; return cqPintar(); }
  const a = cqAsisAlumno(g, al.id), obs = g.obs.filter((o) => o.al === al.id).sort((x, y) => y.t.localeCompare(x.t));
  const cols = cqOrdenCols(g.cols.filter((c) => c.tipo !== 'calc'));
  const conNota = cols.map((c) => ({ c, n: cqNotaCol(g, c, al.id) })).filter((x) => x.n != null);
  const etiqueta = (c) => `${c.fecha ? fmtCorto(c.fecha) : `${c.tri}.ª`} ${c.nombre}`;
  const serie = [{ nombre: al.nombre, color: 'var(--acento, #3b82f6)', puntos: conNota.map(({ c, n }) => ({ x: etiqueta(c), y: n })) },
    { nombre: 'Media de la clase', color: '#94a3b8', discontinua: true, puntos: conNota.map(({ c }) => ({ x: etiqueta(c), y: cqMediaDe(g.alumnos.map((x) => cqNotaCol(g, c, x.id)).filter((x) => x != null)) })).filter((p) => p.y != null) }];
  const comp = cqCompetencias(g, 'final');
  const prev = g.alumnos[i - 1], sig = g.alumnos[i + 1];
  $v.innerHTML = `<div class="cq-ficha-cab">
      <button class="cq-btn" type="button" data-cq-vista="${CQ.antes}">‹ Volver</button>
      <label class="cq-foto" title="Cambiar la foto">${cqAvatar(al, 'enorme')}<input type="file" accept="image/*" id="cq-foto" hidden><span class="cq-foto-ic" aria-hidden="true">📷</span></label>
      <div class="cq-ficha-nombre"><h2>${esc(al.nombre)} ${cqEtiq(al)}</h2><p class="pista">N.º ${i + 1} de la lista · ${esc(g.nombre)}</p></div>
      <div class="cq-acciones"><button class="cq-btn" type="button" ${prev ? `data-cq-ficha="${prev.id}"` : 'disabled'} aria-label="Alumno anterior">‹</button><button class="cq-btn" type="button" ${sig ? `data-cq-ficha="${sig.id}"` : 'disabled'} aria-label="Alumno siguiente">›</button>
        <button class="cq-btn principal" type="button" data-cq-boletin="${al.id}">🖨️ Boletín</button></div></div>
    <div class="cq-kpis">${CQ_TRIS.map(([t, n]) => `<div class="cq-kpi"><small>${n}</small>${cqPildora(g, cqMediaTri(g, al.id, t), true)}</div>`).join('')}<div class="cq-kpi"><small>Final</small>${cqPildora(g, cqFinal(g, al.id), true)}</div>
      <div class="cq-kpi"><small>Asistencia</small><b>${a.pct == null ? '—' : a.pct + ' %'}</b><small>F ${a.F} · R ${a.R} · J ${a.J}</small></div><div class="cq-kpi"><small>Observaciones</small><b>👍 ${obs.filter((o) => o.tipo === '+').length} · 👎 ${obs.filter((o) => o.tipo === '-').length}</b></div></div>
    <section class="cq-tarjeta"><h3>📈 Evolución de sus notas</h3>${cqGraficoLinea(serie)}</section>
    <div class="cq-dos">
      <section class="cq-tarjeta"><h3>📝 Todas sus notas</h3>${conNota.length ? `<ul class="cq-mini">${conNota.map(({ c, n }) => `<li><i class="cq-punto" style="background:${cqColorCat(g, c.cat)}"></i><span>${esc(c.nombre)} <small>${c.tri}.ª${c.fecha ? ` · ${esc(fmtCorto(c.fecha))}` : ''}</small></span><b class="${cqColor(n)}">${c.tipo === 'esc' ? esc(CQ_ESCALAS[c.escala][1][g.notas[c.id][al.id]][0]) : cqFmt(n)}</b></li>`).join('')}</ul>` : '<p class="pista">Todavía no tiene notas.</p>'}</section>
      <section class="cq-tarjeta"><h3>🎯 Competencias específicas</h3>${comp?.ces.length ? `<ul class="cq-mini">${comp.ces.map((ce) => { const n = comp.notaCE(al.id, ce.n); return `<li title="${esc(ce.enunciado)}"><span>CE ${ce.n}</span>${cqBarra(n || 0, 10, n == null ? '#cbd5e1' : n < 5 ? '#ef4444' : n < 7 ? '#f59e0b' : '#10b981')}<b class="${cqColor(n)}">${cqFmt(n) || '—'}</b></li>`; }).join('')}</ul>` : '<p class="pista">Sin notas unidas a criterios del currículo.</p>'}
        <h3>✅ Faltas y retrasos</h3>${a.fechas.length ? `<ul class="cq-mini">${a.fechas.slice(-8).reverse().map(([d, e]) => `<li><b class="cq-a cq-a-${e} on mini">${e}</b> ${esc(cqFechaLarga(d))}</li>`).join('')}</ul>` : '<p class="pista">Ninguna.</p>'}</section></div>
    <div class="cq-dos">
      <section class="cq-tarjeta"><h3>💬 Observaciones</h3><div class="acciones izq">${Object.entries(CQ_OBS).map(([k, [ic, t]]) => `<button type="button" class="cq-obs-b" data-cq-obs="${k}" data-al="${al.id}" title="${t}">${ic}</button>`).join('')}</div>
        ${obs.length ? `<ul class="cq-mini">${obs.slice(0, 12).map((o) => `<li>${CQ_OBS[o.tipo][0]} <span>${esc(o.texto || CQ_OBS[o.tipo][1])} <small>${esc(new Date(o.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }))}</small></span></li>`).join('')}</ul>` : '<p class="pista">Ninguna todavía.</p>'}</section>
      <form class="cq-tarjeta zp-form" id="cq-ficha-form"><h3>🗂️ Ficha</h3>
        <div class="campo"><span class="cq-label">Etiquetas</span><div class="checks">${CQ_ETIQUETAS.map(([k, ic, t]) => `<label><input type="checkbox" name="etq" value="${k}"${(al.etq || []).includes(k) ? ' checked' : ''}> ${ic} ${t}</label>`).join('')}</div></div>
        <div class="campo"><label for="cq-f-notas">Notas privadas</label><textarea id="cq-f-notas" name="privado" rows="3" placeholder="Lo que necesites recordar (sin datos médicos ni familiares de más)">${esc(al.privado || '')}</textarea></div>
        <div class="campo"><label for="cq-f-com">Comentario para el boletín <button class="boton mini" type="button" data-ia-boletin>✨ Redactar con IA</button></label><textarea id="cq-f-com" name="coment" rows="3" placeholder="Ha avanzado mucho en… Tiene que mejorar…">${esc(al.coment || '')}</textarea></div>
        <div class="acciones izq"><button class="cq-btn principal">💾 Guardar ficha</button>${al.foto ? '<button class="cq-btn" type="button" data-cq-foto-quitar>Quitar la foto</button>' : ''}</div>
        <p class="pista">Apunta solo lo necesario. La foto y la ficha se quedan en este dispositivo.</p></form></div>`;
}
// Foto pequeña (160 px) para que no ocupe casi nada
function cqFotoPeque(archivo) {
  return new Promise((ok, mal) => {
    const img = new Image(), url = URL.createObjectURL(archivo);
    img.onload = () => {
      const t = 160, c = document.createElement('canvas'), s = Math.min(img.width, img.height);
      c.width = c.height = t;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, t, t);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se ha podido abrir la imagen.')); };
    img.src = url;
  });
}

// ---------- Ajustes del grupo ----------
function cqVistaAlumnos(g, $v) {
  const listas = typeof auListas === 'function' ? auListas() : [];
  $v.innerHTML = `<form class="panel zp-form" id="cq-grupo"><h2>📒 El grupo</h2><div class="zp-rejilla">
      ${campoZP({ name: 'nombre', label: 'Nombre', value: g.nombre })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: g.curso, options: opCursos('—') })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: g.asig, options: opAsigs('—') })}
      ${campoZP({ name: 'redondeo', label: 'Medias', type: 'select', value: String(g.ajustes.redondeo ?? 1), options: [['1', 'Con un decimal (6,8)'], ['0', 'Redondeadas sin decimales (7)']] })}</div>
      <div class="acciones izq"><button class="boton principal peque">💾 Guardar</button></div></form>
    <section class="panel"><h2>👧 Alumnos (${g.alumnos.length})</h2>
      <p class="pista">Para cambiar un nombre, escríbelo y sal de la casilla. Pon solo lo necesario para reconocerlos (por ejemplo, nombre y primer apellido).</p>
      <ol class="cq-alumnos">${g.alumnos.map((al) => `<li>${cqAvatar(al)}<input value="${esc(al.nombre)}" data-cq-renombrar="${al.id}" aria-label="Nombre"><button type="button" class="boton mini" data-cq-ficha="${al.id}" aria-label="Ficha de ${esc(al.nombre)}">🗂️</button><button type="button" class="boton mini" data-cq-al-quitar="${al.id}" aria-label="Quitar a ${esc(al.nombre)}">✕</button></li>`).join('')}</ol>
      <div class="acciones izq"><button class="boton principal peque" type="button" data-cq-al-mas>➕ Añadir alumnos</button>
        <label class="boton peque">📥 Importar de Excel (CSV)<input type="file" id="cq-csv-al" accept=".csv,.txt,text/csv" hidden></label>
        ${listas.length ? '<button class="boton peque" type="button" data-cq-al-traer>📋 Traer de «Mis clases»</button>' : ''}
        <button class="boton peque" type="button" data-cq-al-ordenar>🔤 Ordenar por orden alfabético</button></div></section>
    <section class="panel"><h2>🕘 Horario de este grupo</h2><p class="pista">Sirve para el 📔 Diario y para ver tu próxima clase.</p>
      ${g.horario.length ? `<ul class="cq-cats">${g.horario.map((h, i) => `<li><select data-cq-hor="${i}" data-k="dia" class="cq-select" aria-label="Día">${CQ_DIAS.map((d, j) => `<option value="${j}"${h.dia === j ? ' selected' : ''}>${d}</option>`).join('')}</select>
        <input type="time" data-cq-hor="${i}" data-k="ini" value="${esc(h.ini)}" aria-label="Empieza"> – <input type="time" data-cq-hor="${i}" data-k="fin" value="${esc(h.fin)}" aria-label="Termina"><button type="button" class="boton mini" data-cq-hor-quitar="${i}" aria-label="Quitar">✕</button></li>`).join('')}</ul>` : '<p class="pista">Todavía no has puesto el horario.</p>'}
      <div class="acciones izq"><button class="boton peque" type="button" data-cq-hor-mas>➕ Añadir una clase</button><button class="boton peque" type="button" data-cq-hor-agenda>📥 Traer de «Mi agenda»</button></div></section>
    <form class="panel zp-form" id="cq-cats"><h2>⚖️ Categorías y pesos de la media</h2><p class="pista">Lo que cuenta cada tipo de nota. Si en una evaluación una categoría no tiene notas, no cuenta.</p>
      <ul class="cq-cats">${g.cats.map((c) => `<li><i class="cq-punto" style="background:${cqColorCat(g, c.id)}"></i><input name="cn" value="${esc(c.nombre)}" aria-label="Categoría" data-id="${c.id}"><label><input name="cp" type="number" min="0" max="100" value="${c.peso}" class="cq-corto" aria-label="Peso"> %</label>
        ${g.cats.length > 1 ? `<button type="button" class="boton mini" data-cq-cat-quitar="${c.id}" aria-label="Quitar">✕</button>` : ''}</li>`).join('')}</ul>
      <div class="acciones izq"><button class="boton peque" type="button" data-cq-cat-mas>➕ Categoría</button><button class="boton principal peque">💾 Guardar pesos</button></div></form>
    <section class="panel cq-peligro"><h2>🗑️ Borrar el grupo</h2><p class="pista">Se borran sus alumnos, notas, asistencia, diario y observaciones de este dispositivo.</p><button class="boton peligro peque" type="button" data-cq-borrar>🗑️ Borrar «${esc(g.nombre)}»</button></section>`;
}
// Nombres pegados desde Excel o escritos a mano (uno por línea; si vienen en columnas, se juntan)
const cqPartirNombres = (t) => t.split(/\r?\n/).map((x) => x.split('\t').map((y) => y.trim()).filter(Boolean).join(' ').trim().replace(/^\d+[.)-]?\s+/, '')).filter(Boolean);
function cqNombresCsv(texto) {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lineas.length) return [];
  const sep = [';', '\t', ','].find((s) => lineas[0].includes(s)) || ';';
  const filas = lineas.map((l) => l.split(sep).map((x) => x.trim().replace(/^"|"$/g, '')));
  const cab = filas[0].map((x) => norm(x));
  const iN = cab.findIndex((x) => /^nombre/.test(x)), iA = cab.findIndex((x) => /apellido/.test(x)), iC = cab.findIndex((x) => /alumn/.test(x));
  if (iN >= 0 || iC >= 0) return filas.slice(1).map((f) => (iN >= 0 ? [f[iN], iA >= 0 ? f[iA] : ''] : [f[iC]]).filter(Boolean).join(' ').trim()).filter(Boolean);
  return filas.map((f) => f.filter((x) => x && !/^\d+$/.test(x)).slice(0, 2).join(' ').trim()).filter(Boolean);
}

// ---------- Azar y grupos ----------
async function cqAzar() {
  const g = cqGrupo(), hoyDia = g.asis[hoy()] || {};
  const v = await dialogo({ title: '🎲 Al azar', fields: [
    { name: 'que', label: '¿Qué quieres hacer?', type: 'select', value: 'uno', options: [['uno', '🎯 Elegir un alumno (sin repetir hasta que salgan todos)'], ['grupos', '👥 Hacer grupos'], ['parejas', '👫 Hacer parejas']] },
    { name: 'modo', label: 'Grupos', type: 'select', value: 'por', options: [['por', 'Alumnos por grupo'], ['num', 'Número de grupos']] },
    { name: 'n', label: 'Cuántos', type: 'number', value: '4' }],
    check: 'Dejar fuera a los que faltan hoy', ok: 'Vamos', validate: (x) => (x.que === 'grupos' && !(+x.n >= 1) ? 'Pon un número.' : '') });
  if (!v) return;
  const lista = g.alumnos.filter((al) => !(v.check && ['F', 'J'].includes(hoyDia[al.id])));
  if (!lista.length) return toast('No hay alumnos para elegir.', true);
  if (v.que === 'uno') {
    for (;;) {
      let quedan = lista.filter((al) => !(CQ.usados[g.id] || []).includes(al.id));
      if (!quedan.length) { CQ.usados[g.id] = []; quedan = lista; }
      const al = quedan[Math.floor(Math.random() * quedan.length)];
      CQ.usados[g.id] = [...(CQ.usados[g.id] || []), al.id];
      const otra = await dialogo({ title: '🎯 ¡Te toca!', html: `<div class="cq-elegido">${cqAvatar(al, 'enorme')}<b>${esc(al.nombre)}</b><small>Quedan ${quedan.length - 1} por salir</small></div>`, ok: '🎲 Otro', cancel: 'Cerrar' });
      if (!otra) return;
    }
  }
  const b = barajar(lista), n = Math.max(1, +v.n || 1);
  const num = v.que === 'parejas' ? Math.floor(b.length / 2) || 1 : v.modo === 'num' ? Math.min(n, b.length) : Math.max(1, Math.round(b.length / n));
  const grupos = Array.from({ length: num }, () => []);
  b.forEach((al, i) => grupos[i % num].push(al));
  await dialogo({ title: `👥 ${num} grupo${num === 1 ? '' : 's'}`, ancho: true, html: `<div class="cq-grupos-azar">${grupos.map((gr, i) => `<div><b>Grupo ${i + 1}</b><ul>${gr.map((al) => `<li>${cqAvatar(al)} ${esc(al.nombre)}</li>`).join('')}</ul></div>`).join('')}</div>`, ok: 'Hecho', sinCancelar: true });
}

// ---------- Informes (imprimir o guardar en PDF) ----------
const cqCabInforme = (g, der = '') => cabDoc(esc([g.nombre, nomCurso(g.curso), nomAsig(g.asig)].filter(Boolean).join(' · ')), der || `Curso ${cqCursoEscolar()}`);
function cqCursoEscolar() { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 8 ? `${y}-${String(y + 1).slice(2)}` : `${y - 1}-${String(y).slice(2)}`; }
const CSS_INF = '.n{text-align:center;white-space:nowrap}.mal{color:#b91c1c;font-weight:700}.ok{font-weight:700}table.peq{font-size:9.5pt}table.peq th,table.peq td{padding:1mm 1.5mm}.dia{width:6mm;text-align:center;font-size:8.5pt}';
function cqBoletin(g, al, tri) {
  const comp = cqCompetencias(g, tri), a = cqAsisAlumno(g, al.id);
  const cols = cqColsTri(g, tri).filter((c) => c.tipo !== 'calc');
  const fila = ([t, n]) => { const m = cqMediaTri(g, al.id, t), r = cqRed(g, m); return `<tr><td>${n}</td><td class="n${r != null && r < 5 ? ' mal' : ''}">${cqFmtM(g, m) || '—'}</td><td>${r == null ? '' : CQ_TERMINOS[cqTermino(r)]}</td></tr>`; };
  const fin = cqFinal(g, al.id), rf = cqRed(g, fin);
  return `${cqCabInforme(g)}<h1>Informe de evaluación</h1>
    <div class="datos"><div><b>Alumno/a:</b> ${esc(al.nombre)}</div><div><b>Evaluación:</b> ${tri === 'final' ? 'Final' : CQ_TRIS[tri - 1][1]}</div></div>
    <h2>Calificaciones</h2><table><tr><th>Evaluación</th><th class="n">Nota</th><th>Calificación</th></tr>${CQ_TRIS.filter(([t]) => tri === 'final' || t <= tri).map(fila).join('')}
      ${tri === 'final' ? `<tr><th>Final</th><th class="n">${cqFmtM(g, fin) || '—'}</th><th>${rf == null ? '' : CQ_TERMINOS[cqTermino(rf)]}</th></tr>` : ''}</table>
    ${cols.length ? `<h2>Actividades evaluadas</h2><table class="peq"><tr><th>Actividad</th><th>Evaluación</th><th>Fecha</th><th class="n">Nota</th></tr>${cols.map((c) => { const n = cqNotaCol(g, c, al.id); return `<tr><td>${esc(c.nombre)}${c.cuenta === false ? ' <i>(no cuenta)</i>' : ''}</td><td>${c.tri}.ª</td><td>${c.fecha ? esc(fmtCorto(c.fecha)) : ''}</td><td class="n${n != null && n < 5 ? ' mal' : ''}">${c.tipo === 'esc' && n != null ? esc(CQ_ESCALAS[c.escala][1][g.notas[c.id][al.id]][1]) : cqFmt(n) || '—'}</td></tr>`; }).join('')}</table>` : ''}
    ${comp?.ces.length ? `<h2>Competencias específicas</h2><table class="peq"><tr><th>Competencia</th><th class="n">Nota</th><th>Grado</th></tr>${comp.ces.map((ce) => { const n = comp.notaCE(al.id, ce.n); return `<tr><td><b>CE ${ce.n}.</b> ${esc(ce.enunciado.length > 190 ? ce.enunciado.slice(0, 190) + '…' : ce.enunciado)}</td><td class="n">${cqFmt(n) || '—'}</td><td>${n == null ? '' : CQ_TERMINOS[cqTermino(n)]}</td></tr>`; }).join('')}</table>` : ''}
    <h2>Asistencia</h2><p>${a.dias ? `Faltas: <b>${a.F}</b> · Faltas justificadas: <b>${a.J}</b> · Retrasos: <b>${a.R}</b> · Asistencia: <b>${a.pct} %</b> (${a.dias} días con lista)` : 'Sin datos de asistencia.'}</p>
    ${al.coment ? `<h2>Observaciones</h2><div class="marco">${parrafos(al.coment)}</div>` : ''}
    <div class="firma"><span>El maestro / la maestra</span><span>Recibí: la familia</span></div>`;
}
async function cqInformes(alId, directo) {
  const g = cqGrupo();
  const v = alId ? { tipo: 'boletin', al: alId, tri: String(CQ.tri) } : directo ? { tipo: directo, tri: String(CQ.tri), mes: hoy().slice(0, 7) } : await dialogo({ title: '🖨️ Informes', html: '<p class="pista">Se abre la ventana de imprimir: elige tu impresora o «Guardar como PDF».</p>', fields: [
    { name: 'tipo', label: 'Informe', type: 'select', value: 'boletines', options: [['boletin', '📄 Boletín de un alumno'], ['boletines', '📚 Boletines de toda la clase (uno por página)'], ['notas', '📊 Notas de la clase'], ['asistencia', '✅ Asistencia de un mes'], ['diario', '📔 Diario de clase de un mes'], ['plano', '🪑 Plano de clase']] },
    { name: 'al', label: 'Alumno (para el boletín de un alumno)', type: 'select', value: g.alumnos[0]?.id || '', options: g.alumnos.map((x) => [x.id, x.nombre]) },
    { name: 'tri', label: 'Evaluación', type: 'select', value: String(CQ.tri), options: [...CQ_TRIS.map(([t, n]) => [String(t), n]), ['final', 'Final']] },
    { name: 'mes', label: 'Mes (asistencia y diario)', type: 'month', value: hoy().slice(0, 7) }], ok: 'Preparar', validate: () => '' });
  if (!v) return;
  await cargarCurriculo().catch(() => {});
  const tri = v.tri === 'final' ? 'final' : +v.tri;
  let titulo = `${g.nombre}`, cuerpo = '', horizontal = false;
  if (v.tipo === 'boletin' || v.tipo === 'boletines') {
    const l = v.tipo === 'boletin' ? g.alumnos.filter((x) => x.id === v.al) : g.alumnos;
    titulo = v.tipo === 'boletin' ? `Boletín ${l[0]?.nombre}` : `Boletines ${g.nombre}`;
    cuerpo = l.map((al, i) => `<section${i ? ' class="salto"' : ''}>${cqBoletin(g, al, tri)}</section>`).join('');
  } else if (v.tipo === 'notas') {
    horizontal = true;
    const cols = cqColsTri(g, tri);
    titulo = `Notas ${g.nombre}`;
    cuerpo = `${cqCabInforme(g)}<h1>Notas · ${tri === 'final' ? 'Final' : CQ_TRIS[tri - 1][1]}</h1><table class="peq"><tr><th>#</th><th>Alumno</th>${tri === 'final' ? CQ_TRIS.map(([, n]) => `<th class="n">${n}</th>`).join('') : cols.map((c) => `<th class="n">${esc(c.nombre)}</th>`).join('')}<th class="n">Media</th><th>Calif.</th></tr>
      ${g.alumnos.map((al, i) => { const m = cqMediaDeTri(g, al.id, tri), r = cqRed(g, m); return `<tr><td>${i + 1}</td><td>${esc(al.nombre)}</td>${tri === 'final' ? CQ_TRIS.map(([t]) => `<td class="n">${cqFmtM(g, cqMediaTri(g, al.id, t)) || ''}</td>`).join('') : cols.map((c) => { const n = cqNotaCol(g, c, al.id); return `<td class="n${n != null && n < 5 ? ' mal' : ''}">${c.tipo === 'esc' && n != null ? esc(CQ_ESCALAS[c.escala][1][g.notas[c.id][al.id]][0]) : cqFmt(n)}</td>`; }).join('')}<td class="n ok${r != null && r < 5 ? ' mal' : ''}">${cqFmtM(g, m)}</td><td>${r == null ? '' : cqTermino(r)}</td></tr>`; }).join('')}</table>`;
  } else if (v.tipo === 'asistencia') {
    horizontal = true;
    const dias = cqDiasLista(g).filter((d) => d.startsWith(v.mes));
    titulo = `Asistencia ${g.nombre} ${v.mes}`;
    cuerpo = `${cqCabInforme(g)}<h1>Asistencia · ${esc(new Date(v.mes + '-15T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h1>
      ${dias.length ? `<table class="peq"><tr><th>Alumno</th>${dias.map((d) => `<th class="dia">${+d.slice(8)}</th>`).join('')}<th class="n">F</th><th class="n">J</th><th class="n">R</th></tr>
      ${g.alumnos.map((al) => { const e = dias.map((d) => g.asis[d][al.id] || ''); return `<tr><td>${esc(al.nombre)}</td>${e.map((x) => `<td class="dia${x === 'F' ? ' mal' : ''}">${x || '·'}</td>`).join('')}<td class="n">${e.filter((x) => x === 'F').length || ''}</td><td class="n">${e.filter((x) => x === 'J').length || ''}</td><td class="n">${e.filter((x) => x === 'R').length || ''}</td></tr>`; }).join('')}</table>
      <p class="peque">· presente · F falta · J falta justificada · R retraso</p>` : '<p>No se pasó lista ningún día de este mes.</p>'}`;
  } else if (v.tipo === 'diario') {
    const ses = g.sesiones.filter((s) => s.fecha.startsWith(v.mes)).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    titulo = `Diario ${g.nombre} ${v.mes}`;
    cuerpo = `${cqCabInforme(g)}<h1>Diario de clase · ${esc(new Date(v.mes + '-15T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h1>
      ${ses.length ? ses.map((s) => `<h2>${esc(cqFechaLarga(s.fecha))} · ${esc(s.hora || '')}${s.tema ? ` · ${esc(s.tema)}` : ''}</h2>${s.hecho ? parrafos(s.hecho) : ''}${s.deberes ? `<p><b>Deberes:</b> ${esc(s.deberes)}</p>` : ''}${s.recursos ? `<p><b>Recursos:</b> ${esc(s.recursos)}</p>` : ''}${s.notas ? `<p><b>Para la próxima:</b> ${esc(s.notas)}</p>` : ''}`).join('') : '<p>No hay apuntes en el diario este mes.</p>'}`;
  } else if (v.tipo === 'plano') {
    horizontal = true;
    const p = cqPlano(g), quien = Object.fromEntries(Object.entries(p.sitio).map(([al, s]) => [s, g.alumnos.find((x) => x.id === al)?.nombre || '']));
    titulo = `Plano ${g.nombre}`;
    cuerpo = `${cqCabInforme(g)}<h1>Plano de clase · ${esc(p.nombre)}</h1><p style="text-align:center;border:1.5px solid #333;padding:2mm;margin:0 25% 5mm">Pizarra</p>
      <table>${Array.from({ length: p.filas }, (_, f) => `<tr>${Array.from({ length: p.cols }, (_, c) => `<td style="height:16mm;text-align:center;vertical-align:middle;width:${100 / p.cols}%">${esc(quien[`${f}-${c}`] || '')}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  imprimirDoc(docCompleto(titulo, cuerpo, { horizontal, css: CSS_INF }));
}

// ---------- Copia de seguridad cifrada ----------
const cqB64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const cqDeB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function cqClaveDe(pw, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 300000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function cqCopia() {
  const d = cqDatos();
  const v = await dialogo({ title: '💾 Copia de seguridad', html: '<p>Se guardan juntos tu <b>cuaderno</b> y tu <b>agenda</b>. Elige una contraseña para cifrar la copia. <b>Sin ella no se puede abrir</b>, ni tú ni nadie: apúntala en un sitio seguro.</p><p class="pista">Guarda el archivo en tu ordenador, en un pendrive o en la nube del centro.</p>',
    fields: [{ name: 'pw', label: 'Contraseña', type: 'password', value: '' }, { name: 'pw2', label: 'Repite la contraseña', type: 'password', value: '' }], ok: 'Descargar la copia',
    validate: (x) => (x.pw.length < 8 ? 'Usa al menos 8 caracteres.' : x.pw !== x.pw2 ? 'Las dos contraseñas no coinciden.' : '') });
  if (!v) return;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cqClaveDe(v.pw, salt), new TextEncoder().encode(JSON.stringify({ ...d, agenda: agLeer() }))));
  cqDescargar(`cuaderno-${hoy()}.cuaderno`, JSON.stringify({ app: 'cuaderno-mi-cole', v: 1, salt: cqB64(salt), iv: cqB64(iv), data: cqB64(data) }), 'application/json');
  pref.set(cqClave() + '-copia', new Date().toISOString());
  toast('Copia descargada. Guárdala en un sitio seguro.');
  if (location.hash === '#/cuaderno') cqPintarInicio(document.getElementById('zp-cuerpo'));
}
async function cqRestaurar(archivo) {
  let f;
  try { f = JSON.parse(await archivo.text()); if (f.app !== 'cuaderno-mi-cole') throw 0; }
  catch { return toast('Ese archivo no es una copia del cuaderno.', true); }
  let datos = null;
  const v = await dialogo({ title: '📂 Restaurar una copia', html: `<p>Archivo «${esc(archivo.name)}».</p>`, fields: [{ name: 'pw', label: 'Contraseña de la copia', type: 'password', value: '' }], ok: 'Abrir', validate: () => '' });
  if (!v) return;
  try { datos = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cqDeB64(f.iv) }, await cqClaveDe(v.pw, cqDeB64(f.salt)), cqDeB64(f.data)))); }
  catch { return toast('La contraseña no es correcta.', true); }
  if (datos?.v !== 1 || !Array.isArray(datos.grupos)) return toast('La copia está dañada.', true);
  const ahora = cqDatos(), agAhora = agLeer(), agenda = datos.agenda && Object.keys(datos.agenda).length ? datos.agenda : null;
  delete datos.agenda;
  const tiene = [ahora.grupos.length ? `<b>${ahora.grupos.length} grupo${ahora.grupos.length === 1 ? '' : 's'}</b> en el cuaderno` : '', agenda && Object.keys(agAhora).length ? '<b>tu agenda</b>' : ''].filter(Boolean);
  if (tiene.length && !(await dialogo({ title: '¿Sustituir lo que tienes?', html: `<p>En este dispositivo tienes ${tiene.join(' y ')}. Se cambiará por lo de la copia (${datos.grupos.length} grupo${datos.grupos.length === 1 ? '' : 's'}${agenda ? ' y la agenda' : ''}).</p><p class="pista">Si no estás seguro, haz antes una copia de lo que tienes ahora.</p>`, ok: 'Sustituir', danger: true }))) return;
  if (!cqGuardar(datos)) return;
  if (agenda) agEscribir(agenda);
  CQ.deshacer = []; CQ.rehacer = [];
  toast(`Copia restaurada: ${datos.grupos.length} grupo${datos.grupos.length === 1 ? '' : 's'}${agenda ? ' y la agenda' : ''}.`);
  if (location.hash.startsWith('#/cuaderno')) location.hash = '#/cuaderno';
  ruta(true);
}

// ---------- Eventos ----------
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/cuaderno')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-cq-ficha]'))) { if (CQ.vista !== 'ficha') CQ.antes = CQ.vista; CQ.vista = 'ficha'; CQ.al = b.dataset.cqFicha; cqPintar(); window.scrollTo({ top: 0 }); }
  else if ((b = q('[data-cq-vista]'))) { CQ.vista = b.dataset.cqVista; cqPintar(); }
  else if ((b = q('[data-cq-tri]'))) { CQ.tri = b.dataset.cqTri === 'final' ? 'final' : +b.dataset.cqTri; if (CQ.orden.startsWith('col:')) CQ.orden = 'lista'; cqPintar(); }
  else if ((b = q('[data-cq-deshacer]'))) cqDeshacer(b.dataset.cqDeshacer === 're');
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
  else if ((b = q('[data-cq-esc]'))) cqElegirEscala(b);
  else if (q('[data-cq-csv]')) cqExportar();
  else if (q('[data-cq-azar-menu]')) cqAzar();
  else if (q('[data-cq-informes]')) cqInformes();
  else if ((b = q('[data-cq-boletin]'))) cqInformes(b.dataset.cqBoletin);
  else if (q('[data-cq-plano-imprimir]')) cqInformes(null, 'plano');
  else if (q('[data-cq-todos]')) { const f = CQ.fecha || hoy(); cqCambiar((g) => { g.asis[f] = {}; }); cqPintar(); toast('Todos presentes.'); }
  else if ((b = q('[data-cq-dia]'))) { CQ.fecha = sumarDias(CQ.fecha || hoy(), +b.dataset.cqDia); cqPintar(); }
  else if ((b = q('[data-cq-asis]'))) {
    const f = CQ.fecha || hoy(), t = b.dataset.cqAsis, al = b.dataset.al;
    cqCambiar((g) => { g.asis[f] = g.asis[f] || {}; if (t) g.asis[f][al] = t; else delete g.asis[f][al]; });
    cqPintar();
  }
  else if ((b = q('[data-cq-obs]'))) cqAnotar(b.dataset.al, b.dataset.cqObs);
  else if ((b = q('[data-cq-obs-quitar]'))) { cqCambiar((g) => { g.obs = g.obs.filter((o) => o.id !== b.dataset.cqObsQuitar); }); cqPintar(); }
  else if ((b = q('[data-cq-modo]'))) { CQ.modoPlano = b.dataset.cqModo; cqPintar(); }
  else if ((b = q('[data-cq-sitio]'))) cqSitio(b.dataset.cqSitio);
  else if (q('[data-cq-plano-nuevo]')) cqPlanoDatos(null);
  else if (q('[data-cq-plano-editar]')) cqPlanoDatos(cqPlano(cqGrupo()));
  else if (q('[data-cq-azar]')) {
    cqCambiar((g) => { const p = cqPlano(g), s = barajar(Array.from({ length: p.filas * p.cols }, (_, i) => `${Math.floor(i / p.cols)}-${i % p.cols}`)); p.sitio = {}; g.alumnos.forEach((al, i) => { if (s[i]) p.sitio[al.id] = s[i]; }); });
    cqPintar();
  }
  else if (q('[data-cq-vaciar]')) { cqCambiar((g) => { cqPlano(g).sitio = {}; }); cqPintar(); toast('Plano vaciado.', false, { texto: 'Deshacer', fn: () => cqDeshacer() }); }
  else if ((b = q('[data-cq-comparar]'))) {
    const id = b.dataset.cqComparar;
    CQ.comparar = CQ.comparar.includes(id) ? CQ.comparar.filter((x) => x !== id) : [...CQ.comparar, id].slice(-3);
    cqPintar();
  }
  else if ((b = q('[data-cq-diario]'))) { CQ.diario = b.dataset.cqDiario; cqPintar(); }
  else if ((b = q('[data-cq-dmover]'))) { const f = CQ.dFecha || hoy(), n = +b.dataset.cqDmover; CQ.dFecha = Math.abs(n) === 31 ? fechaISO(new Date(new Date(f.slice(0, 8) + '15T12:00').setMonth(new Date(f + 'T12:00').getMonth() + Math.sign(n)))) : sumarDias(f, n); cqPintar(); }
  else if ((b = q('[data-cq-ir-dia]'))) { CQ.dFecha = b.dataset.cqIrDia; CQ.diario = 'dia'; cqPintar(); }
  else if (q('[data-cq-ir-hoy]')) { CQ.dFecha = hoy(); cqPintar(); }
  else if ((b = q('[data-cq-hueco]'))) { const [iso, ini] = b.dataset.cqHueco.split('|'); cqHueco(iso, ini); }
  else if (q('[data-cq-horas]')) cqHoras();
  else if ((b = q('[data-cq-ir-asis]'))) { CQ.fecha = b.dataset.cqIrAsis; CQ.vista = 'asistencia'; cqPintar(); }
  else if ((b = q('[data-cq-rec-quitar]'))) { cqCambiar((g) => { g.recordatorios = g.recordatorios.filter((r) => r.id !== b.dataset.cqRecQuitar); }); cqPintar(); }
  else if (q('[data-cq-rec-limpiar]')) { cqCambiar((g) => { g.recordatorios = g.recordatorios.filter((r) => !r.hecho); }); cqPintar(); }
  else if (q('[data-cq-hor-mas]')) { cqCambiar((g) => g.horario.push({ dia: 0, ini: '09:00', fin: '09:45' })); cqPintar(); }
  else if ((b = q('[data-cq-hor-quitar]'))) { cqCambiar((g) => g.horario.splice(+b.dataset.cqHorQuitar, 1)); cqPintar(); }
  else if (q('[data-cq-hor-agenda]')) cqTraerAgenda();
  else if (q('[data-cq-foto-quitar]')) { cqCambiar((g) => { delete g.alumnos.find((a) => a.id === CQ.al).foto; }); cqPintar(); }
  else if (q('[data-cq-al-mas]')) {
    const v = await dialogo({ title: '➕ Añadir alumnos', html: '<p class="pista">Escribe un alumno en cada línea, o copia la columna de nombres de Excel y pégala aquí.</p>', fields: [{ name: 't', label: 'Alumnos', type: 'textarea', value: '', placeholder: 'Lucía G.\nMarcos P.\n…' }], ok: 'Añadir' });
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
    if (!al || !(await dialogo({ title: `¿Quitar a ${al.nombre}?`, html: 'Se borran también sus notas, asistencia y observaciones de este grupo. Puedes recuperarlo con ↶ Deshacer.', ok: 'Quitar', danger: true }))) return;
    cqCambiar((x) => {
      x.alumnos = x.alumnos.filter((y) => y.id !== al.id);
      for (const c of Object.values(x.notas)) delete c[al.id];
      for (const d of Object.values(x.asis)) delete d[al.id];
      x.obs = x.obs.filter((o) => o.al !== al.id);
      x.planos.forEach((p) => delete p.sitio[al.id]);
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
    if (cqGuardar(d)) { CQ.deshacer = []; CQ.rehacer = []; toast('Grupo borrado.'); location.hash = '#/cuaderno'; }
  }
});
function cqLeerCats() {
  const $f = document.getElementById('cq-cats');
  if (!$f) return;
  const nombres = [...$f.querySelectorAll('[name="cn"]')], pesos = [...$f.querySelectorAll('[name="cp"]')];
  cqCambiar((g) => nombres.forEach(($n, i) => { const c = g.cats.find((x) => x.id === $n.dataset.id); if (c) { c.nombre = $n.value.trim() || c.nombre; c.peso = Math.max(0, Math.min(100, +pesos[i].value || 0)); } }));
}
document.addEventListener('submit', (e) => {
  if (!location.hash.startsWith('#/cuaderno')) return;
  const $f = e.target;
  if ($f.id === 'cq-grupo') {
    e.preventDefault();
    const nombre = valor($f, 'nombre');
    if (!nombre) return toast('Ponle un nombre al grupo.', true);
    cqCambiar((g) => { g.nombre = nombre; g.curso = valor($f, 'curso'); g.asig = valor($f, 'asig'); g.ajustes.redondeo = +valor($f, 'redondeo'); });
    toast('Grupo guardado.'); paginaCuaderno(CQ.gid);
  } else if ($f.id === 'cq-cats') {
    e.preventDefault();
    cqLeerCats();
    const g = cqGrupo(), total = g.cats.reduce((a, c) => a + c.peso, 0);
    toast(total === 100 ? 'Pesos guardados.' : `Pesos guardados. Suman ${total} %: la media se reparte en proporción.`);
    cqPintar();
  } else if ($f.id === 'cq-ficha-form') {
    e.preventDefault();
    cqCambiar((g) => { const al = g.alumnos.find((a) => a.id === CQ.al); al.etq = marcados($f, 'etq'); al.privado = valor($f, 'privado'); al.coment = valor($f, 'coment'); });
    toast('Ficha guardada.'); cqPintar();
  } else if ($f.id === 'cq-rec-form') {
    e.preventDefault();
    const texto = valor($f, 'texto');
    if (!texto) return;
    cqCambiar((g) => g.recordatorios.push({ id: nuevoId(), texto, fecha: valor($f, 'fecha'), hecho: false }));
    cqPintar(); document.querySelector('#cq-rec-form [name=texto]')?.focus();
  }
});
document.addEventListener('change', async (e) => {
  if (!location.hash.startsWith('#/cuaderno')) return;
  const t = e.target;
  if (t.matches('.cq-nota')) cqGuardarNota(t);
  else if (t.id === 'cq-cambiar-grupo') location.hash = `#/cuaderno/${t.value}`;
  else if (t.id === 'cq-fecha') { CQ.fecha = t.value || hoy(); cqPintar(); }
  else if (t.id === 'cq-dfecha') { CQ.dFecha = t.value || hoy(); cqPintar(); }
  else if (t.id === 'cq-orden') { CQ.orden = t.value; cqPintar(); }
  else if (t.id === 'cq-filtro') { CQ.filtro = t.value; cqPintar(); }
  else if (t.id === 'cq-obs-al') { CQ.alObs = t.value; cqPintar(); }
  else if (t.id === 'cq-plano-sel') { cqCambiar((g) => { g.planoId = t.value; }, false); cqPintar(); }
  else if (t.matches('[data-cq-rec]')) { cqCambiar((g) => { const r = g.recordatorios.find((x) => x.id === t.dataset.cqRec); if (r) r.hecho = t.checked; }); cqPintar(); }
  else if (t.matches('[data-cq-hor]')) { cqCambiar((g) => { const h = g.horario[+t.dataset.cqHor]; if (h) h[t.dataset.k] = t.dataset.k === 'dia' ? +t.value : t.value; }); }
  else if (t.matches('[data-cq-renombrar]')) { const n = t.value.trim(); if (n) { cqCambiar((g) => { g.alumnos.find((a) => a.id === t.dataset.cqRenombrar).nombre = n; }); toast('Nombre cambiado.'); } }
  else if (t.id === 'cq-foto' && t.files[0]) {
    try { const foto = await cqFotoPeque(t.files[0]); cqCambiar((g) => { g.alumnos.find((a) => a.id === CQ.al).foto = foto; }); cqPintar(); toast('Foto puesta.'); }
    catch (err) { toast(err.message, true); }
  }
  else if (t.id === 'cq-csv-al' && t.files[0]) {
    const nombres = cqNombresCsv(await t.files[0].text()); t.value = '';
    if (!nombres.length) return toast('No he encontrado nombres en ese archivo.', true);
    if (!(await dialogo({ title: `📥 ¿Añadir ${nombres.length} alumnos?`, html: `<p>${nombres.slice(0, 8).map(esc).join(', ')}${nombres.length > 8 ? '…' : ''}</p>`, ok: 'Añadir' }))) return;
    cqCambiar((g) => { g.alumnos.push(...nombres.map((n) => ({ id: nuevoId(), nombre: n }))); });
    toast(`${nombres.length} alumnos añadidos.`); cqPintar();
  }
  else if (t.id === 'cq-archivo' && t.files[0]) cqRestaurar(t.files[0]);
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'cq-buscar') return;
  CQ.buscar = e.target.value;
  const q = norm(CQ.buscar);
  document.querySelectorAll('[data-cq-fila]').forEach(($r) => { $r.hidden = !!q && !$r.dataset.cqFila.includes(q); });
});
// Intro en una nota: guarda y baja al siguiente alumno. ⌘Z / Ctrl+Z: deshacer
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#/cuaderno/')) return;
  if (e.key === 'Enter' && e.target.matches?.('.cq-nota')) {
    e.preventDefault();
    const $i = e.target, todos = [...document.querySelectorAll(`.cq-nota[data-cq-col="${$i.dataset.cqCol}"]`)].filter((x) => !x.closest('tr').hidden);
    $i.blur();
    const sig = todos[todos.indexOf($i) + (e.shiftKey ? -1 : 1)];
    if (sig) { sig.focus(); sig.select(); }
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.target.matches?.('input, textarea, select') && !document.getElementById('dialog').open) {
    e.preventDefault(); cqDeshacer(e.shiftKey);
  }
});

// La copia de seguridad también se puede hacer y restaurar desde «Mi agenda»
document.addEventListener('click', (e) => {
  if (!location.hash.startsWith('#/agenda')) return;
  if (e.target.closest('[data-cq-copia]')) cqCopia();
  else if (e.target.closest('[data-cq-restaurar]')) {
    const $f = document.getElementById('cq-archivo-ag') || Object.assign(document.createElement('input'), { type: 'file', id: 'cq-archivo-ag', accept: '.cuaderno,application/json', hidden: true });
    if (!$f.isConnected) { document.body.appendChild($f); $f.addEventListener('change', () => { if ($f.files[0]) cqRestaurar($f.files[0]); }); }
    $f.value = ''; $f.click();
  }
});
