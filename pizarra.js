// pizarra.js — Pizarra para el profe: tiza, rotulador, borrador, formas, texto, varias páginas.
// Se puede descargar como imagen y guardar en la sala de profes (y seguir escribiendo otro día).
// Medidas de la pizarra: apaisada (1920×1200) o, si se empieza en un móvil en vertical, vertical (1200×1920). Se escala a cada pantalla.
const PZ_BORRADOR = 'cole-pizarra-borrador';
const PZ_COLORES = ['#ffffff', '#ffe066', '#ff8fab', '#74c0fc', '#8ce99a', '#ffa94d', '#ff6b6b', '#1d1b2c'];
const PZ_FONDOS = {
  verde: ['#24553f', 'Verde'], negro: ['#1d1f24', 'Negra'], blanco: ['#fdfcf7', 'Blanca'], cuadros: ['#fdfcf7', 'Cuadros'], rayas: ['#fdfcf7', 'Rayas'],
  puntos: ['#fdfcf7', 'Puntos'], milimetrado: ['#fdfcf7', 'Milimetrado'], caligrafia: ['#fdfcf7', 'Pauta de caligrafía'], musica: ['#fdfcf7', 'Pentagramas'],
  recta: ['#fdfcf7', 'Recta numérica'], reloj: ['#fdfcf7', 'Reloj'],
};
// Imágenes de fondo ya cargadas (para no volver a decodificarlas en cada dibujo)
const pzImgs = new Map();
function pzImagen(src) {
  if (!pzImgs.has(src)) pzImgs.set(src, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
  return pzImgs.get(src);
}
// Reduce una foto a un tamaño razonable (JPEG) para que la pizarra no pese demasiado
async function pzLeerImagen(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await pzImagen(url);
    if (!img) throw new Error('No se puede abrir esa imagen.');
    const k = Math.min(1, 1920 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { pzImgs.delete(url); URL.revokeObjectURL(url); }
}
const PZ_GROSOR = { tiza: [4, 8, 16], rotulador: [26, 42, 64], borrador: [34, 70, 140], forma: [4, 8, 16] };
const PZ_HERR = [['tiza', '✏️', 'Tiza'], ['rotulador', '🖍️', 'Subrayador'], ['borrador', '🧽', 'Borrador'], ['linea', '／', 'Línea'], ['flecha', '➜', 'Flecha'], ['rect', '▭', 'Rectángulo'], ['circulo', '◯', 'Círculo'], ['texto', '🔤', 'Texto']];
let PZ = null;      // estado de la pizarra abierta
let pzActiva = null; // limpieza al salir

const pzVertical = () => innerHeight > innerWidth * 1.15 && innerWidth < 760;
const pzNueva = () => ({ id: null, titulo: '', carpeta: '', autor: null, W: pzVertical() ? 1200 : 1920, H: pzVertical() ? 1920 : 1200, paginas: [{ fondo: 'verde', trazos: [], rehacer: [] }], pag: 0, herr: 'tiza', color: '#ffffff', g: 1, cambios: false });
const pzOscuro = (f) => f === 'verde' || f === 'negro';

async function paginaPizarra(id) {
  if (!Nube.isAdmin()) { noEncontrado(); return; }
  if (pzActiva && PZ && (PZ.id || null) === (id || null) && document.querySelector('.pizarra')) return; // ya está abierta
  salirPizarra();
  marco({ titulo: 'Pizarra', color: '#24553f' });
  migas([['🖍️ Pizarra']]);
  if (id) {
    $app.innerHTML = '<div class="vacio"><span class="girar">⏳</span><p>Abriendo la pizarra…</p></div>';
    try {
      const datos = JSON.parse(new TextDecoder().decode(await run(() => Nube.sala.archivo(`pizarras/${id}/datos.json`))));
      PZ = { ...pzNueva(), W: datos.W || 1920, H: datos.H || 1200, ...datos, id, pag: 0, cambios: false, paginas: datos.paginas.map((p) => ({ fondo: p.fondo || 'verde', img: p.img || '', trazos: p.trazos || [], rehacer: [] })) };
      PZ.color = pzOscuro(PZ.paginas[0].fondo) ? '#ffffff' : '#1d1b2c';
    } catch (e) {
      $app.innerHTML = `<div class="vacio"><span>🖍️</span><p>${esc(e.message || 'No se ha podido abrir la pizarra.')}</p><p><a class="boton principal" href="#/sala">🗄️ Ir a la sala</a></p></div>`;
      return;
    }
  } else {
    PZ = pzNueva();
    let b = null;
    try { b = JSON.parse(localStorage.getItem(PZ_BORRADOR) || 'null'); } catch { /* nada */ }
    if (b && b.paginas?.some((p) => p.trazos?.length)) {
      const r = await dialogo({ title: '🖍️ Hay una pizarra sin guardar', html: `Tienes una pizarra${b.titulo ? ` («${esc(b.titulo)}»)` : ''} que no se llegó a guardar. ¿Quieres seguir con ella?`, ok: 'Recuperarla', cancel: 'Empezar de cero' });
      if (r) PZ = { ...pzNueva(), ...b, pag: 0, cambios: true, paginas: b.paginas.map((p) => ({ ...p, rehacer: [] })) };
      else localStorage.removeItem(PZ_BORRADOR);
    }
  }
  pintarPizarra();
}

function pintarPizarra() {
  document.body.classList.add('con-pizarra');
  const herr = PZ_HERR.map(([k, ico, t]) => `<button type="button" class="pz-b" data-pz-herr="${k}" title="${t}" aria-label="${t}"><span>${ico}</span></button>`).join('');
  const colores = PZ_COLORES.map((c) => `<button type="button" class="pz-color" data-pz-color="${c}" style="--c:${c}" title="Color" aria-label="Color ${c}"></button>`).join('');
  $app.innerHTML = `<section class="pizarra" aria-label="Pizarra">
    <div class="pz-barra" role="toolbar" aria-label="Herramientas de la pizarra">
      <span class="pz-grupo"><button type="button" class="pz-b pz-salir" id="pz-salir" title="Salir de la pizarra" aria-label="Salir">✕</button>${herr}</span>
      <span class="pz-grupo">${colores}<label class="pz-color otro" title="Otro color"><input type="color" id="pz-otro" value="#ffffff" aria-label="Otro color"></label></span>
      <span class="pz-grupo">${[0, 1, 2].map((i) => `<button type="button" class="pz-b pz-grosor" data-pz-g="${i}" title="Grosor ${i + 1}" aria-label="Grosor ${i + 1}"><i style="--t:${[5, 9, 15][i]}px"></i></button>`).join('')}</span>
      <span class="pz-grupo">
        <button type="button" class="pz-b" id="pz-deshacer" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">↩️</button>
        <button type="button" class="pz-b" id="pz-rehacer" title="Rehacer" aria-label="Rehacer">↪️</button>
        <button type="button" class="pz-b" id="pz-limpiar" title="Borrar la página" aria-label="Borrar la página">🗑️</button>
        <select id="pz-fondo" title="Fondo" aria-label="Fondo">${Object.entries(PZ_FONDOS).map(([k, [, t]]) => `<option value="${k}">${t}</option>`).join('')}<option value="__img">🖼️ Poner una imagen…</option><option value="__sinimg">✖ Quitar la imagen</option></select>
        <input type="file" id="pz-img" accept="image/*" hidden>
      </span>
      <span class="pz-grupo pz-paginas">
        <button type="button" class="pz-b" id="pz-ant" title="Página anterior" aria-label="Página anterior">◀</button>
        <span id="pz-num" aria-live="polite"></span>
        <button type="button" class="pz-b" id="pz-sig" title="Página siguiente" aria-label="Página siguiente">▶</button>
        <button type="button" class="pz-b" id="pz-mas" title="Página nueva" aria-label="Página nueva"><b>＋</b></button>
      </span>
      <span class="pz-grupo pz-final">
        <button type="button" class="pz-b" id="pz-pantalla" title="Pantalla completa" aria-label="Pantalla completa">⛶</button>
        <button type="button" class="pz-b" id="pz-bajar" title="Descargar esta página como imagen" aria-label="Descargar imagen">⬇️</button>
        <button type="button" class="boton peque principal" id="pz-guardar">💾 Guardar</button>
      </span>
    </div>
    <div class="pz-zona" id="pz-zona">
      <div class="pz-hoja" id="pz-hoja"><canvas id="pz-fondo-c"></canvas><canvas id="pz-tinta"></canvas><canvas id="pz-vista"></canvas></div>
    </div>
    <p class="pz-titulo" id="pz-titulo"></p>
  </section>`;
  activarPizarra();
}

function activarPizarra() {
  const $zona = document.getElementById('pz-zona'), $hoja = document.getElementById('pz-hoja');
  const cF = document.getElementById('pz-fondo-c'), cT = document.getElementById('pz-tinta'), cV = document.getElementById('pz-vista');
  const xF = cF.getContext('2d'), xT = cT.getContext('2d'), xV = cV.getContext('2d');
  const fuente = getComputedStyle(document.documentElement).getPropertyValue('--titulo') || 'sans-serif';
  let esc_ = 1, dpr = 1;
  const pag = () => PZ.paginas[PZ.pag];

  // --- Tamaño: la hoja 16:10 cabe entera en la pantalla ---
  function medir() {
    const cs = getComputedStyle($zona);
    const r = { width: $zona.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), height: $zona.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) };
    const s = Math.min(r.width / PZ.W, r.height / PZ.H);
    const w = Math.max(50, Math.floor(PZ.W * s)), h = Math.max(30, Math.floor(PZ.H * s));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    esc_ = w / PZ.W;
    $hoja.style.width = w + 'px'; $hoja.style.height = h + 'px';
    for (const c of [cF, cT, cV]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    for (const x of [xF, xT, xV]) x.setTransform(esc_ * dpr, 0, 0, esc_ * dpr, 0, 0);
    dibujarTodo();
  }

  // --- Dibujo ---
  function dibujarFondo(x, p, img) {
    const f = p.fondo;
    x.save();
    x.fillStyle = PZ_FONDOS[f]?.[0] || '#24553f';
    x.fillRect(0, 0, PZ.W, PZ.H);
    pzDibujarFondoExtra(x, f, PZ.W, PZ.H, fuente);
    if (img) { const k = Math.min(PZ.W / img.width, PZ.H / img.height); const w = img.width * k, h = img.height * k; x.drawImage(img, (PZ.W - w) / 2, (PZ.H - h) / 2, w, h); }
    if (f === 'cuadros' || f === 'rayas') {
      x.strokeStyle = '#bcd4ee'; x.lineWidth = 2;
      x.beginPath();
      for (let y = 60; y < PZ.H; y += 60) { x.moveTo(0, y); x.lineTo(PZ.W, y); }
      if (f === 'cuadros') for (let xx = 60; xx < PZ.W; xx += 60) { x.moveTo(xx, 0); x.lineTo(xx, PZ.H); }
      x.stroke();
      if (f === 'rayas') { x.strokeStyle = '#f4a6a6'; x.lineWidth = 3; x.beginPath(); x.moveTo(150, 0); x.lineTo(150, PZ.H); x.stroke(); }
    }
    x.restore();
  }
  function trazo(x, t) {
    x.save();
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = x.fillStyle = t.c;
    if (t.t === 'limpiar') { x.clearRect(0, 0, PZ.W, PZ.H); x.restore(); return; }
    if (t.t === 'borrador') x.globalCompositeOperation = 'destination-out';
    if (t.t === 'rotulador') x.globalAlpha = 0.38;
    const p = t.p;
    if (t.t === 'tiza' || t.t === 'borrador') {
      if (p.length === 1) { x.beginPath(); x.arc(p[0][0], p[0][1], (t.w * (0.4 + (p[0][2] ?? 0.5) * 1.2)) / 2, 0, 7); x.fill(); }
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], m0 = i > 1 ? [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        x.lineWidth = t.w * (0.4 + (a[2] ?? 0.5) * 1.2);
        x.beginPath(); x.moveTo(m0[0], m0[1]); x.quadraticCurveTo(a[0], a[1], m1[0], m1[1]); x.stroke();
        if (i === p.length - 1) { x.beginPath(); x.moveTo(m1[0], m1[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      }
    } else if (t.t === 'rotulador') {
      x.lineWidth = t.w; x.beginPath(); x.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]);
      if (p.length === 1) x.lineTo(p[0][0] + 0.1, p[0][1]);
      x.stroke();
    } else if (t.t === 'texto') {
      x.font = `600 ${t.w}px ${fuente}`; x.textBaseline = 'top';
      t.texto.split('\n').forEach((l, i) => x.fillText(l, t.a[0], t.a[1] + i * t.w * 1.2));
    } else {
      const [a, b] = [t.a, t.b];
      x.lineWidth = t.w; x.beginPath();
      if (t.t === 'linea' || t.t === 'flecha') {
        x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
        if (t.t === 'flecha') {
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.max(22, t.w * 4);
          x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45));
          x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); x.stroke();
        }
      } else if (t.t === 'rect') x.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
      else if (t.t === 'circulo') { x.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7); x.stroke(); }
    }
    x.restore();
  }
  function tinta(x, p) { x.clearRect(0, 0, PZ.W, PZ.H); for (const t of p.trazos) trazo(x, t); }
  function dibujarTodo() {
    const p = pag();
    dibujarFondo(xF, p);
    if (p.img) pzImagen(p.img).then((img) => { if (img && pag() === p && p.img) dibujarFondo(xF, p, img); });
    tinta(xT, pag());
    xV.clearRect(0, 0, PZ.W, PZ.H);
    actualizarBarra();
  }
  function actualizarBarra() {
    document.querySelectorAll('[data-pz-herr]').forEach((b) => { const on = b.dataset.pzHerr === PZ.herr; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('[data-pz-color]').forEach((b) => b.classList.toggle('on', b.dataset.pzColor === PZ.color));
    document.querySelectorAll('[data-pz-g]').forEach((b) => b.classList.toggle('on', +b.dataset.pzG === PZ.g));
    document.getElementById('pz-fondo').value = pag().fondo;
    document.getElementById('pz-num').textContent = `${PZ.pag + 1} / ${PZ.paginas.length}`;
    document.getElementById('pz-ant').disabled = PZ.pag === 0;
    document.getElementById('pz-sig').disabled = PZ.pag === PZ.paginas.length - 1;
    document.getElementById('pz-deshacer').disabled = !pag().trazos.length;
    document.getElementById('pz-rehacer').disabled = !pag().rehacer.length;
    document.getElementById('pz-titulo').textContent = PZ.titulo ? `${PZ.titulo}${PZ.cambios ? ' · sin guardar' : ' · guardada'}` : PZ.cambios ? 'Sin guardar' : '';
    document.querySelector('.pizarra').dataset.herr = PZ.herr;
  }
  let guardarBorrador = null;
  function cambio() {
    PZ.cambios = true;
    actualizarBarra();
    clearTimeout(guardarBorrador);
    guardarBorrador = setTimeout(() => {
      if (PZ.id) return; // las guardadas no necesitan borrador
      try { localStorage.setItem(PZ_BORRADOR, JSON.stringify({ titulo: PZ.titulo, carpeta: PZ.carpeta, W: PZ.W, H: PZ.H, paginas: PZ.paginas.map(({ fondo, img, trazos }) => ({ fondo, ...(img ? { img } : {}), trazos })) })); } catch { /* sin sitio */ }
    }, 800);
  }
  const anadir = (t) => { pag().trazos.push(t); pag().rehacer = []; cambio(); };

  // --- Dedo, ratón o lápiz ---
  const grosor = () => PZ_GROSOR[['tiza', 'rotulador', 'borrador'].includes(PZ.herr) ? PZ.herr : 'forma'][PZ.g];
  const punto = (e) => { const r = cV.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * PZ.W * 10) / 10, Math.round(((e.clientY - r.top) / r.height) * PZ.H * 10) / 10, e.pointerType === 'pen' ? Math.round((e.pressure || 0.5) * 100) / 100 : 0.5]; };
  let actual = null, hayLapiz = false;
  cV.addEventListener('pointerdown', async (e) => {
    if (e.pointerType === 'pen') hayLapiz = true;
    if (e.pointerType === 'touch' && hayLapiz) return; // con lápiz, la palma no pinta
    if (e.button > 0 || actual) return;
    e.preventDefault();
    const p = punto(e);
    if (PZ.herr === 'texto') {
      const r = await dialogo({ title: '🔤 Escribir texto', fields: [{ name: 'texto', label: 'Texto', type: 'textarea' }, { name: 'tam', label: 'Tamaño', type: 'select', value: '64', options: [['40', 'Pequeño'], ['64', 'Mediano'], ['96', 'Grande'], ['150', 'Enorme']] }], ok: 'Poner en la pizarra' });
      if (r?.texto?.trim()) { anadir({ t: 'texto', c: PZ.color, w: +r.tam, a: [p[0], p[1]], texto: r.texto.slice(0, 2000) }); tinta(xT, pag()); }
      return;
    }
    cV.setPointerCapture(e.pointerId);
    actual = { id: e.pointerId, t: { t: PZ.herr, c: PZ.color, w: grosor() } };
    if (['linea', 'flecha', 'rect', 'circulo'].includes(PZ.herr)) { actual.t.a = p.slice(0, 2); actual.t.b = p.slice(0, 2); }
    else actual.t.p = [p];
    if (PZ.herr === 'borrador') trazo(xT, actual.t);
  });
  cV.addEventListener('pointermove', (e) => {
    if (!actual || e.pointerId !== actual.id) return;
    const t = actual.t;
    const ps = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    if (t.p) {
      for (const ev of ps.length ? ps : [e]) { const q = punto(ev), u = t.p.at(-1); if (Math.hypot(q[0] - u[0], q[1] - u[1]) >= 1.5) t.p.push(q); }
      if (t.t === 'borrador') { trazo(xT, { ...t, p: t.p.slice(-3) }); return; }
    } else t.b = punto(e).slice(0, 2);
    xV.clearRect(0, 0, PZ.W, PZ.H);
    trazo(xV, t);
  });
  const terminar = (e) => {
    if (!actual || e.pointerId !== actual.id) return;
    const t = actual.t;
    actual = null;
    xV.clearRect(0, 0, PZ.W, PZ.H);
    if (t.a && Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) < 4) return; // un toque sin arrastrar
    anadir(t);
    if (t.t !== 'borrador') trazo(xT, t);
  };
  cV.addEventListener('pointerup', terminar);
  cV.addEventListener('pointercancel', terminar);

  // --- Botones ---
  const $b = document.querySelector('.pz-barra');
  $b.addEventListener('click', (e) => {
    const h = e.target.closest('[data-pz-herr]'), c = e.target.closest('[data-pz-color]'), g = e.target.closest('[data-pz-g]');
    if (h) PZ.herr = h.dataset.pzHerr;
    else if (c) { PZ.color = c.dataset.pzColor; if (PZ.herr === 'borrador') PZ.herr = 'tiza'; }
    else if (g) PZ.g = +g.dataset.pzG;
    else return;
    actualizarBarra();
  });
  document.getElementById('pz-otro').oninput = (e) => { PZ.color = e.target.value; if (PZ.herr === 'borrador') PZ.herr = 'tiza'; actualizarBarra(); };
  const deshacer = () => { const t = pag().trazos.pop(); if (t) { pag().rehacer.push(t); cambio(); tinta(xT, pag()); } };
  const rehacer = () => { const t = pag().rehacer.pop(); if (t) { pag().trazos.push(t); cambio(); tinta(xT, pag()); } };
  document.getElementById('pz-deshacer').onclick = deshacer;
  document.getElementById('pz-rehacer').onclick = rehacer;
  document.getElementById('pz-limpiar').onclick = () => { if (pag().trazos.length && pag().trazos.at(-1).t !== 'limpiar') { anadir({ t: 'limpiar' }); tinta(xT, pag()); toast('Página borrada.', false, { texto: '↩️ Deshacer', fn: deshacer }); } };
  document.getElementById('pz-img').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { pag().img = await pzLeerImagen(f); cambio(); dibujarTodo(); toast('🖼️ Imagen puesta de fondo. Puedes escribir encima.'); }
    catch (err) { toast(err.message, true); }
  };
  document.getElementById('pz-fondo').onchange = (e) => {
    if (e.target.value === '__img') { e.target.value = pag().fondo; document.getElementById('pz-img').click(); return; }
    if (e.target.value === '__sinimg') { e.target.value = pag().fondo; if (pag().img) { pag().img = ''; cambio(); dibujarTodo(); } return; }
    const antes = pzOscuro(pag().fondo);
    pag().fondo = e.target.value;
    if (antes !== pzOscuro(pag().fondo) && (PZ.color === '#ffffff' || PZ.color === '#1d1b2c')) PZ.color = pzOscuro(pag().fondo) ? '#ffffff' : '#1d1b2c';
    cambio(); dibujarTodo();
  };
  const irA = (i) => { PZ.pag = Math.max(0, Math.min(PZ.paginas.length - 1, i)); dibujarTodo(); };
  document.getElementById('pz-ant').onclick = () => irA(PZ.pag - 1);
  document.getElementById('pz-sig').onclick = () => irA(PZ.pag + 1);
  document.getElementById('pz-mas').onclick = () => {
    if (PZ.paginas.length >= 30) return toast('Como mucho, 30 páginas por pizarra.', true);
    PZ.paginas.splice(PZ.pag + 1, 0, { fondo: pag().fondo, trazos: [], rehacer: [] });
    cambio(); irA(PZ.pag + 1);
  };
  const $piz = document.querySelector('.pizarra');
  document.getElementById('pz-pantalla').hidden = !document.fullscreenEnabled;
  document.getElementById('pz-pantalla').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $piz.requestFullscreen()).catch(() => {});
  document.getElementById('pz-bajar').onclick = async () => bajarBlob(await pngPagina(PZ.pag), `${limpiarNombre(PZ.titulo || 'Pizarra ' + new Date().toLocaleDateString('es-ES').replace(/\//g, '-'))}${PZ.paginas.length > 1 ? ` - ${PZ.pag + 1}` : ''}.png`);
  document.getElementById('pz-guardar').onclick = guardarPizarra;
  document.getElementById('pz-salir').onclick = async () => {
    if (PZ.cambios && pag() && PZ.paginas.some((p) => p.trazos.length)) {
      const r = await dialogo({ title: '¿Salir de la pizarra?', html: 'Hay cosas sin guardar. Si sales ahora, se pierden.', ok: 'Salir sin guardar', danger: true, cancel: 'Seguir en la pizarra' });
      if (!r) return;
      localStorage.removeItem(PZ_BORRADOR);
      PZ.cambios = false;
    }
    location.hash = '#/sala';
  };
  const teclas = (e) => {
    if (e.target.closest('input,textarea,select') || document.querySelector('dialog[open]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); rehacer(); }
  };
  const avisoSalir = (e) => { if (PZ?.cambios) { e.preventDefault(); e.returnValue = ''; } };
  const ro = new ResizeObserver(() => medir());
  ro.observe($zona);
  document.addEventListener('keydown', teclas);
  window.addEventListener('beforeunload', avisoSalir);
  pzActiva = () => { ro.disconnect(); document.removeEventListener('keydown', teclas); window.removeEventListener('beforeunload', avisoSalir); };
  medir();

  // --- Imagen de una página (fondo + tinta) ---
  async function pngPagina(i) {
    const c = document.createElement('canvas'); c.width = PZ.W; c.height = PZ.H;
    const x = c.getContext('2d'), tc = document.createElement('canvas'); tc.width = PZ.W; tc.height = PZ.H;
    const p = PZ.paginas[i];
    dibujarFondo(x, p, p.img ? await pzImagen(p.img) : null);
    tinta(tc.getContext('2d'), PZ.paginas[i]);
    x.drawImage(tc, 0, 0);
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  // --- Guardar en la sala ---
  async function guardarPizarra() {
    let estado;
    try { estado = await Nube.sala.estado(); } catch (e) { toast(e.message, true); return; }
    if (estado !== 'ok') {
      await dialogo({ title: 'No se puede guardar todavía', html: `Tu llave aún no tiene acceso a la sala de profes, que es donde se guardan las pizarras. ${esJefe() ? 'En 🗄️ Sala de profes te explico cómo darle acceso.' : 'Pide al profe principal que te dé acceso.'}<br><br>Mientras tanto, puedes descargarla como imagen con ⬇️.`, ok: 'Entendido', sinCancelar: true });
      return;
    }
    if (!SALA) { try { SALA = await Nube.sala.indice(); } catch { SALA = []; } }
    const existente = PZ.id && SALA.find((d) => d.id === PZ.id);
    const mia = !existente || puedeDoc(existente);
    const r = await dialogo({
      title: '💾 Guardar la pizarra',
      html: `Se guarda en la 🗄️ <b>sala de profes</b> (solo la ven los profes), con sus ${PZ.paginas.length} ${PZ.paginas.length > 1 ? 'páginas' : 'página'}. Luego podrás seguir escribiendo en ella.${existente && !mia ? '<br><small>Esta pizarra es de otro profe: se guardará una copia tuya.</small>' : ''}`,
      fields: [
        { name: 'titulo', label: 'Nombre', value: PZ.titulo || `Pizarra del ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` },
        { name: 'carpeta', label: 'Carpeta', value: PZ.carpeta || '', optional: true, list: carpetasSala() },
      ],
      check: existente && mia ? 'Guardarla como una pizarra nueva (y no cambiar la anterior)' : undefined,
      ok: '💾 Guardar',
      validate: (v) => (!v.titulo.trim() ? 'Ponle un nombre.' : ''),
    });
    if (!r) return;
    const nueva = !existente || !mia || r.check;
    const id = nueva ? crypto.randomUUID().slice(0, 8) : PZ.id;
    const titulo = r.titulo.trim().slice(0, 100), carpeta = (r.carpeta || '').trim().slice(0, 60);
    const $g = document.getElementById('pz-guardar');
    $g.disabled = true; $g.textContent = '⏳ Guardando…';
    try {
      const files = [];
      const datos = { v: 1, titulo, carpeta, W: PZ.W, H: PZ.H, paginas: PZ.paginas.map(({ fondo, img, trazos }) => ({ fondo, ...(img ? { img } : {}), trazos })) };
      files.push({ path: `pizarras/${id}/datos.json`, bytes: new TextEncoder().encode(JSON.stringify(datos)) });
      for (let i = 0; i < PZ.paginas.length; i++) files.push({ path: `pizarras/${id}/pagina-${i + 1}.png`, bytes: new Uint8Array(await (await pngPagina(i)).arrayBuffer()) });
      const tam = files.reduce((n, f) => n + f.bytes.length, 0);
      if (tam > 90 * 1048576) throw new Error('La pizarra es demasiado grande para guardarla. Prueba con menos páginas.');
      const doc = { id, nombre: titulo, archivo: 'pagina-1.png', ruta: `pizarras/${id}/pagina-1.png`, pizarra: true, paginas: PZ.paginas.length, carpeta, tam, fecha: ahoraISO() };
      await cambiarSala(nueva ? `Guarda la pizarra «${titulo}»` : `Actualiza la pizarra «${titulo}»`,
        (l) => (nueva ? [...l, { ...doc, autor: yo().id, por: yo().nombre, creado: ahoraISO() }] : l.map((x) => (x.id === id ? { ...x, ...doc, publicado: x.publicado } : x))),
        { files, remove: nueva ? [] : [`pizarras/${id}/`] });
      Object.assign(PZ, { id, titulo, carpeta, cambios: false, autor: yo().id });
      localStorage.removeItem(PZ_BORRADOR);
      history.replaceState(null, '', `#/pizarra/${id}`);
      paginaPintada = `pizarra/${id}`;
      actualizarBarra();
      toast(`💾 Guardada en la sala de profes: «${titulo}».`);
    } catch (e) { toast(e.message, true); }
    finally { $g.disabled = false; $g.textContent = '💾 Guardar'; }
  }
}
// Al ir a otra página
function salirPizarra() {
  if (pzActiva) { pzActiva(); pzActiva = null; }
  if (document.fullscreenElement?.classList.contains('pizarra')) document.exitFullscreen().catch(() => {});
  document.body.classList.remove('con-pizarra');
}

// ---------- Fondos especiales (en medidas de la pizarra) ----------
function pzDibujarFondoExtra(x, f, W, H, fuente) {
  const linea = (x1, y1, x2, y2) => { x.moveTo(x1, y1); x.lineTo(x2, y2); };
  if (f === 'puntos') {
    x.fillStyle = '#9fb7d4';
    for (let y = 60; y < H; y += 60) for (let xx = 60; xx < W; xx += 60) { x.beginPath(); x.arc(xx, y, 3.5, 0, 7); x.fill(); }
  } else if (f === 'milimetrado') {
    x.strokeStyle = '#f2c3a5'; x.lineWidth = 1; x.beginPath();
    for (let y = 12; y < H; y += 12) linea(0, y, W, y);
    for (let xx = 12; xx < W; xx += 12) linea(xx, 0, xx, H);
    x.stroke();
    x.strokeStyle = '#e49a70'; x.lineWidth = 2.5; x.beginPath();
    for (let y = 60; y < H; y += 60) linea(0, y, W, y);
    for (let xx = 60; xx < W; xx += 60) linea(xx, 0, xx, H);
    x.stroke();
  } else if (f === 'caligrafia') {
    // Pauta Montessori: cuatro líneas por renglón y la zona central sombreada
    for (let y = 70; y + 150 < H; y += 200) {
      x.fillStyle = '#e6f0fb'; x.fillRect(0, y + 50, W, 50);
      x.strokeStyle = '#8fb3dc'; x.lineWidth = 2; x.beginPath();
      [0, 50, 100, 150].forEach((d) => linea(0, y + d, W, y + d));
      x.stroke();
      x.strokeStyle = '#3f7fc4'; x.lineWidth = 3; x.beginPath(); linea(0, y + 100, W, y + 100); x.stroke();
    }
    x.strokeStyle = '#f4a6a6'; x.lineWidth = 3; x.beginPath(); linea(130, 0, 130, H); x.stroke();
  } else if (f === 'musica') {
    x.strokeStyle = '#555a66'; x.lineWidth = 2.5; x.beginPath();
    for (let y = 120; y + 100 < H; y += 190) for (let i = 0; i < 5; i++) linea(80, y + i * 24, W - 80, y + i * 24);
    x.stroke();
  } else if (f === 'recta') {
    const y = H / 2, m = 90, n = 20, paso = (W - 2 * m) / n;
    x.strokeStyle = '#1d1b2c'; x.fillStyle = '#1d1b2c'; x.lineWidth = 5; x.beginPath(); linea(m - 50, y, W - m + 50, y); x.stroke();
    for (const [x0, d] of [[W - m + 60, 1], [m - 60, -1]]) { x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 - d * 26, y - 16); x.lineTo(x0 - d * 26, y + 16); x.fill(); }
    x.font = `600 40px ${fuente}`; x.textAlign = 'center'; x.textBaseline = 'top';
    for (let i = 0; i <= n; i++) {
      const xx = m + i * paso, alto = i % 5 === 0 ? 34 : 20;
      x.lineWidth = i % 5 === 0 ? 5 : 3; x.beginPath(); linea(xx, y - alto, xx, y + alto); x.stroke();
      x.fillText(String(i), xx, y + 46);
    }
  } else if (f === 'reloj') {
    const cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.4;
    x.fillStyle = '#ffffff'; x.strokeStyle = '#1d1b2c'; x.lineWidth = 12;
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, larga = i % 5 === 0, r1 = r - (larga ? 46 : 22);
      x.lineWidth = larga ? 8 : 3; x.beginPath(); x.moveTo(cx + Math.sin(a) * (r - 10), cy - Math.cos(a) * (r - 10)); x.lineTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1); x.stroke();
    }
    x.fillStyle = '#1d1b2c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${Math.round(r * 0.17)}px ${fuente}`;
    for (let h = 1; h <= 12; h++) { const a = (h / 12) * Math.PI * 2; x.fillText(String(h), cx + Math.sin(a) * r * 0.72, cy - Math.cos(a) * r * 0.72); }
    x.fillStyle = '#8a8798'; x.font = `600 ${Math.round(r * 0.075)}px ${fuente}`;
    for (let m = 5; m <= 60; m += 5) { const a = (m / 60) * Math.PI * 2; x.fillText(String(m === 60 ? 0 : m), cx + Math.sin(a) * (r + 44), cy - Math.cos(a) * (r + 44)); }
    x.fillStyle = '#1d1b2c'; x.beginPath(); x.arc(cx, cy, 14, 0, Math.PI * 2); x.fill();
  }
}
