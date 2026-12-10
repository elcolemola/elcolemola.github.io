// aula.js — Zona del profe: herramientas para usar en clase (y proyectar).
// Temporizador, cronómetro, semáforo de ruido, elegir alumno al azar, hacer grupos y dados.
// Las listas de alumnos se guardan SOLO en este dispositivo: nunca se suben a Internet.

const AU_HERR = { temporizador: ['⏱️', 'Temporizador'], cronometro: ['⏲️', 'Cronómetro'], ruido: ['🚦', 'Semáforo de ruido'], elegir: ['🎯', '¿Quién sale?'], grupos: ['👥', 'Hacer grupos'], dados: ['🎲', 'Dados y moneda'], clases: ['📋', 'Mis clases'] };
const AU = { herr: 'temporizador', limpiar: null, usados: {}, tempo: { total: 300000, resta: 300000, fin: 0, va: false }, crono: { base: 0, desde: 0, va: false, vueltas: [] } };
const auListas = () => pref.get('aula-listas', []);
const auNombres = (sel) => { if (!sel || sel.startsWith('n:')) { const n = Math.max(1, Math.min(60, +(sel || 'n:25').slice(2) || 25)); return Array.from({ length: n }, (_, i) => String(i + 1)); } return auListas().find((l) => l.id === sel)?.alumnos || []; };
const auSelector = (id) => { const l = auListas(), sel = pref.get('aula-lista', l[0]?.id || 'n:25'); return `<label class="orden">Clase <select id="${id}">${l.map((x) => `<option value="${esc(x.id)}"${x.id === sel ? ' selected' : ''}>${esc(x.nombre)} (${x.alumnos.length})</option>`).join('')}
  ${[10, 15, 20, 25, 30].map((n) => `<option value="n:${n}"${sel === `n:${n}` ? ' selected' : ''}>Números del 1 al ${n}</option>`).join('')}</select></label>`; };
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

let auAudio = null;
function auPitido(veces = 3) {
  try {
    auAudio = auAudio || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < veces; i++) {
      const o = auAudio.createOscillator(), g = auAudio.createGain(), t = auAudio.currentTime + i * 0.45;
      o.type = 'sine'; o.frequency.value = i % 2 ? 660 : 880;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      o.connect(g).connect(auAudio.destination); o.start(t); o.stop(t + 0.4);
    }
  } catch { /* sin sonido */ }
}
function salirAula() { AU.limpiar?.(); AU.limpiar = null; }

async function paginaAula() {
  await paginaZP('aula', { sala: false, pintar: async ($c) => {
    $c.innerHTML = `<div class="chips au-chips">${Object.entries(AU_HERR).map(([k, [e, t]]) => `<button class="chip${k === AU.herr ? ' on' : ''}" type="button" data-au="${k}">${e} ${t}</button>`).join('')}</div>
      <section class="aula-panel" id="au-panel"></section>`;
    pintarHerramienta();
  } });
}
function pintarHerramienta() {
  salirAula();
  const $p = document.getElementById('au-panel');
  if (!$p) return;
  const [e, t] = AU_HERR[AU.herr];
  $p.innerHTML = `<div class="au-cab"><h2>${e} ${t}</h2>${AU.herr !== 'clases' ? '<button class="boton peque" type="button" data-au-pantalla>⛶ Pantalla completa</button>' : ''}</div><div class="au-cuerpo" id="au-cuerpo"></div>`;
  ({ temporizador: auTemporizador, cronometro: auCronometro, ruido: auRuido, elegir: auElegir, grupos: auGrupos, dados: auDados, clases: auClases })[AU.herr](document.getElementById('au-cuerpo'));
}

// ⏱️ Temporizador
function auTemporizador($c) {
  const T = AU.tempo;
  $c.innerHTML = `<div class="au-reloj" id="au-t">${mmss(T.resta)}</div><div class="au-barra"><i id="au-tb"></i></div>
    <div class="acciones au-centro"><button class="boton principal grande" type="button" id="au-t-go">▶️ Empezar</button><button class="boton grande" type="button" id="au-t-reset">↺ Reiniciar</button></div>
    <div class="chips au-centro">${[1, 2, 3, 5, 10, 15, 20, 30].map((m) => `<button class="chip" type="button" data-au-min="${m}">${m} min</button>`).join('')}</div>
    <div class="acciones au-centro au-poner"><label>Minutos <input type="number" id="au-m" min="0" max="180" value="${Math.floor(T.total / 60000)}"></label><label>Segundos <input type="number" id="au-s" min="0" max="59" value="${Math.floor(T.total / 1000) % 60}"></label><button class="boton" type="button" id="au-poner">Poner</button></div>`;
  const $t = document.getElementById('au-t'), $b = document.getElementById('au-tb'), $go = document.getElementById('au-t-go'), $panel = document.getElementById('au-panel');
  const pinta = () => {
    if (T.va) T.resta = Math.max(0, T.fin - Date.now());
    $t.textContent = mmss(T.resta);
    $b.style.width = `${T.total ? (T.resta / T.total) * 100 : 0}%`;
    $panel.classList.toggle('au-poco', T.va && T.resta <= 10000);
    $go.textContent = T.va ? '⏸️ Pausa' : T.resta < T.total && T.resta > 0 ? '▶️ Seguir' : '▶️ Empezar';
    if (T.va && T.resta <= 0) { T.va = false; $panel.classList.add('au-fin'); $t.textContent = '¡Tiempo!'; auPitido(4); $go.textContent = '▶️ Empezar'; }
  };
  const poner = (ms) => { T.total = T.resta = ms; T.va = false; $panel.classList.remove('au-fin', 'au-poco'); pinta(); };
  $go.onclick = () => { if (T.va) { T.va = false; T.resta = Math.max(0, T.fin - Date.now()); } else { if (T.resta <= 0) T.resta = T.total; $panel.classList.remove('au-fin'); T.fin = Date.now() + T.resta; T.va = true; auPitido(0); } pinta(); };
  document.getElementById('au-t-reset').onclick = () => poner(T.total);
  $c.querySelectorAll('[data-au-min]').forEach((b) => { b.onclick = () => poner(+b.dataset.auMin * 60000); });
  document.getElementById('au-poner').onclick = () => { const ms = ((+document.getElementById('au-m').value || 0) * 60 + (+document.getElementById('au-s').value || 0)) * 1000; if (ms > 0) poner(ms); };
  const i = setInterval(pinta, 200);
  pinta();
  AU.limpiar = () => clearInterval(i);
}

// ⏲️ Cronómetro
function auCronometro($c) {
  const C = AU.crono, ahora = () => C.base + (C.va ? Date.now() - C.desde : 0);
  const fmt = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}<small>,${Math.floor((ms % 1000) / 100)}</small>`;
  $c.innerHTML = `<div class="au-reloj" id="au-c"></div>
    <div class="acciones au-centro"><button class="boton principal grande" type="button" id="au-c-go"></button><button class="boton grande" type="button" id="au-c-vuelta">🏁 Vuelta</button><button class="boton grande" type="button" id="au-c-reset">↺ A cero</button></div>
    <ol class="au-vueltas" id="au-v"></ol>`;
  const pinta = () => {
    const ms = ahora();
    document.getElementById('au-c').innerHTML = fmt(ms);
    document.getElementById('au-c-go').textContent = C.va ? '⏸️ Parar' : ms ? '▶️ Seguir' : '▶️ Empezar';
  };
  const vueltas = () => { document.getElementById('au-v').innerHTML = C.vueltas.map((v, i) => `<li>Vuelta ${i + 1}: <b>${fmt(v)}</b></li>`).join(''); };
  document.getElementById('au-c-go').onclick = () => { if (C.va) { C.base = ahora(); C.va = false; } else { C.desde = Date.now(); C.va = true; } pinta(); };
  document.getElementById('au-c-vuelta').onclick = () => { if (ahora()) { C.vueltas.push(ahora()); vueltas(); } };
  document.getElementById('au-c-reset').onclick = () => { Object.assign(C, { base: 0, desde: Date.now(), va: false, vueltas: [] }); pinta(); vueltas(); };
  const i = setInterval(pinta, 100);
  pinta(); vueltas();
  AU.limpiar = () => clearInterval(i);
}

// 🚦 Semáforo de ruido (usa el micrófono; el sonido no se graba ni se envía)
function auRuido($c) {
  const lim = pref.get('aula-ruido', 55);
  $c.innerHTML = `<div class="au-semaforo" id="au-sem" data-luz="apagado"><i class="r"></i><i class="a"></i><i class="v"></i></div>
    <div class="au-medidor"><i id="au-nivel"></i><b id="au-limite" style="left:${lim}%"></b></div>
    <p class="au-centro au-dato" id="au-dato">Pulsa «Empezar» y deja que la web use el micrófono.</p>
    <div class="acciones au-centro"><button class="boton principal grande" type="button" id="au-r-go">🎤 Empezar</button></div>
    <label class="au-centro au-poner">Ruido permitido <input type="range" id="au-lim" min="15" max="90" value="${lim}"> <span class="pista">(muévelo hasta que con la clase trabajando en voz baja salga verde)</span></label>
    <p class="pista au-centro">🔒 El sonido no se graba ni se envía a ningún sitio: solo se mide aquí, en este dispositivo.</p>`;
  let stream = null, ctx = null, raf = 0, media = 0, rojoDesde = 0, veces = 0, verde = 0, total = 0, ultimo = 0, estado = 'v';
  const $sem = document.getElementById('au-sem'), $n = document.getElementById('au-nivel'), $d = document.getElementById('au-dato'), $go = document.getElementById('au-r-go');
  document.getElementById('au-lim').oninput = (e) => { pref.set('aula-ruido', +e.target.value); document.getElementById('au-limite').style.left = `${e.target.value}%`; };
  const parar = () => { cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); stream = ctx = null; $sem.dataset.luz = 'apagado'; $go.textContent = '🎤 Empezar'; };
  $go.onclick = async () => {
    if (stream) return parar();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch { $d.textContent = 'No se puede usar el micrófono. Revisa el permiso del navegador.'; return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    $go.textContent = '⏹️ Parar';
    veces = verde = total = 0; ultimo = performance.now();
    const paso = (t) => {
      an.getFloatTimeDomainData(buf);
      let s = 0; for (const x of buf) s += x * x;
      const db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-8);
      const nivel = Math.max(0, Math.min(100, (db + 70) * 1.6));
      media = media * 0.9 + nivel * 0.1;
      const limite = +document.getElementById('au-lim').value, dt = t - ultimo; ultimo = t;
      const nuevo = media > limite ? 'r' : media > limite - 12 ? 'a' : 'v';
      if (nuevo === 'r') { if (!rojoDesde) rojoDesde = t; } else rojoDesde = 0;
      const luz = nuevo === 'r' && t - rojoDesde < 600 ? 'a' : nuevo;
      if (luz === 'r' && estado !== 'r') veces++;
      estado = luz; total += dt; if (luz === 'v') verde += dt;
      $sem.dataset.luz = luz;
      $n.style.width = `${media}%`; $n.dataset.luz = luz;
      $d.textContent = `${luz === 'r' ? '🔴 ¡Demasiado ruido!' : luz === 'a' ? '🟡 Cuidado' : '🟢 Muy bien'} · En verde el ${Math.round((verde / Math.max(1, total)) * 100)} % del tiempo · Veces en rojo: ${veces}`;
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
  };
  AU.limpiar = parar;
}

// 🎯 ¿Quién sale? (al azar, sin repetir)
function auElegir($c) {
  $c.innerHTML = `<div class="acciones au-centro">${auSelector('au-lista')}<label class="dlg-check"><input type="checkbox" id="au-norep" checked> Sin repetir</label></div>
    <div class="au-nombre" id="au-nombre">?</div>
    <div class="acciones au-centro"><button class="boton principal grande" type="button" id="au-e-go">🎯 ¡Elegir!</button><button class="boton" type="button" id="au-e-reset">↺ Empezar de nuevo</button></div>
    <p class="au-centro pista" id="au-quedan"></p>`;
  const $sel = document.getElementById('au-lista'), $n = document.getElementById('au-nombre');
  const quedan = () => { const t = auNombres($sel.value), u = AU.usados[$sel.value] || []; return t.filter((x) => !u.includes(x)); };
  const info = () => { const t = auNombres($sel.value), q = quedan(); document.getElementById('au-quedan').textContent = document.getElementById('au-norep').checked ? `Quedan ${q.length} de ${t.length}${q.length < t.length ? `. Ya han salido: ${t.filter((x) => !q.includes(x)).join(', ')}` : ''}` : `${t.length} en la lista`; };
  $sel.onchange = () => { pref.set('aula-lista', $sel.value); info(); };
  document.getElementById('au-norep').onchange = info;
  document.getElementById('au-e-reset').onclick = () => { AU.usados[$sel.value] = []; $n.textContent = '?'; info(); };
  let girando = false;
  document.getElementById('au-e-go').onclick = () => {
    if (girando) return;
    const todos = auNombres($sel.value), norep = document.getElementById('au-norep').checked;
    let pool = norep ? quedan() : todos;
    if (!todos.length) return toast('Esa lista está vacía. Añade alumnos en 📋 Mis clases.', true);
    if (!pool.length) { AU.usados[$sel.value] = []; pool = todos; toast('Ya habían salido todos: empezamos de nuevo.'); }
    const elegido = pool[azar(0, pool.length - 1)];
    girando = true; $n.classList.add('gira');
    let n = 0;
    const paso = () => {
      if (!$n.isConnected) { girando = false; return; }
      $n.textContent = todos[azar(0, todos.length - 1)];
      if (++n < 16) setTimeout(paso, 40 + n * 9);
      else { $n.textContent = elegido; $n.classList.remove('gira'); girando = false; if (norep) (AU.usados[$sel.value] = AU.usados[$sel.value] || []).push(elegido); info(); }
    };
    paso();
  };
  info();
}

// 👥 Hacer grupos al azar
function auGrupos($c) {
  const prev = pref.get('aula-grupos', { modo: 'n', n: 4 });
  $c.innerHTML = `<div class="acciones au-centro">${auSelector('au-lista')}
      <label class="orden"><select id="au-g-modo"><option value="n"${prev.modo === 'n' ? ' selected' : ''}>Número de grupos</option><option value="t"${prev.modo === 't' ? ' selected' : ''}>Alumnos por grupo</option></select></label>
      <input type="number" id="au-g-n" min="1" max="30" value="${prev.n}" aria-label="Cuántos"><button class="boton principal" type="button" id="au-g-go">👥 Hacer grupos</button>
      <button class="boton" type="button" id="au-g-copiar" hidden>📋 Copiar</button></div>
    <div class="au-grupos" id="au-g"></div>`;
  const $sel = document.getElementById('au-lista');
  $sel.onchange = () => pref.set('aula-lista', $sel.value);
  let texto = '';
  document.getElementById('au-g-go').onclick = () => {
    const l = barajar(auNombres($sel.value)), modo = document.getElementById('au-g-modo').value, n = Math.max(1, +document.getElementById('au-g-n').value || 1);
    pref.set('aula-grupos', { modo, n });
    if (!l.length) return toast('Esa lista está vacía. Añade alumnos en 📋 Mis clases.', true);
    const k = Math.max(1, Math.min(l.length, modo === 'n' ? n : Math.ceil(l.length / n)));
    const g = Array.from({ length: k }, () => []);
    l.forEach((x, i) => g[i % k].push(x));
    const colores = ['#ef476f', '#3b8fe6', '#06a77d', '#f3722c', '#9b5de5', '#e9a800', '#00a6d6', '#f15bb5'];
    document.getElementById('au-g').innerHTML = g.map((x, i) => `<div class="au-grupo" style="--a:${colores[i % colores.length]}"><h3>Grupo ${i + 1}</h3><ul>${x.map((y) => `<li>${esc(y)}</li>`).join('')}</ul></div>`).join('');
    texto = g.map((x, i) => `Grupo ${i + 1}: ${x.join(', ')}`).join('\n');
    document.getElementById('au-g-copiar').hidden = false;
  };
  document.getElementById('au-g-copiar').onclick = () => navigator.clipboard?.writeText(texto).then(() => toast('📋 Copiado.'), () => toast('No se ha podido copiar.', true));
}

// 🎲 Dados y moneda
function auDados($c) {
  const caras = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  $c.innerHTML = `<div class="acciones au-centro"><label class="orden">Dados <select id="au-d-n">${[1, 2, 3, 4, 5, 6].map((n) => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="orden">Caras <select id="au-d-c"><option value="6">6</option><option value="10">10</option><option value="12">12</option><option value="20">20</option></select></label></div>
    <div class="au-dados" id="au-d"></div><p class="au-centro au-dato" id="au-d-suma"></p>
    <div class="acciones au-centro"><button class="boton principal grande" type="button" id="au-d-go">🎲 Tirar</button><button class="boton grande" type="button" id="au-m-go">🪙 Cara o cruz</button></div>`;
  const $d = document.getElementById('au-d');
  document.getElementById('au-d-go').onclick = () => {
    const n = +document.getElementById('au-d-n').value, c = +document.getElementById('au-d-c').value, r = Array.from({ length: n }, () => azar(1, c));
    $d.innerHTML = r.map((x) => `<span class="au-dado${c === 6 ? ' seis' : ''}">${c === 6 ? caras[x - 1] : x}</span>`).join('');
    $d.classList.remove('tira'); void $d.offsetWidth; $d.classList.add('tira');
    document.getElementById('au-d-suma').textContent = n > 1 ? `Suman ${r.reduce((a, b) => a + b, 0)}` : '';
  };
  document.getElementById('au-m-go').onclick = () => {
    $d.innerHTML = `<span class="au-moneda">${Math.random() < 0.5 ? '👑<small>Cara</small>' : '🔰<small>Cruz</small>'}</span>`;
    $d.classList.remove('tira'); void $d.offsetWidth; $d.classList.add('tira');
    document.getElementById('au-d-suma').textContent = '';
  };
}

// 📋 Mis clases (listas solo en este dispositivo)
function auClases($c) {
  const l = auListas();
  $c.innerHTML = `<p class="pista">🔒 Las listas se guardan <b>solo en este dispositivo</b> (no se suben a Internet). Basta con el nombre de pila, o un número.</p>
    ${l.length ? `<ul class="filas">${l.map((x) => `<li><span class="fila-txt"><b>${esc(x.nombre)}</b><small>${x.alumnos.length} alumnos</small></span><span class="fila-ops"><button class="boton mini" type="button" data-au-editar="${esc(x.id)}">✏️ Cambiar</button><button class="boton mini peligro" type="button" data-au-borrar="${esc(x.id)}">🗑️</button></span></li>`).join('')}</ul>` : ''}
    <p><button class="boton principal" type="button" data-au-nueva>➕ Nueva clase</button></p>`;
}
async function auEditarClase(x) {
  const r = await dialogo({ title: x ? '✏️ Cambiar clase' : '➕ Nueva clase', fields: [{ name: 'nombre', label: 'Nombre de la clase', value: x?.nombre || '' }, { name: 'alumnos', label: 'Alumnos (uno por línea)', type: 'textarea', value: (x?.alumnos || []).join('\n') }], ok: 'Guardar',
    validate: (v) => (!v.nombre ? 'Escribe el nombre de la clase.' : !v.alumnos ? 'Escribe al menos un alumno.' : '') });
  if (!r) return;
  const alumnos = [...new Set(r.alumnos.split('\n').map((s) => s.trim()).filter(Boolean))].slice(0, 60);
  const l = auListas();
  if (x) pref.set('aula-listas', l.map((y) => (y.id === x.id ? { ...y, nombre: r.nombre.slice(0, 40), alumnos } : y)));
  else { const id = nuevoId(); pref.set('aula-listas', [...l, { id, nombre: r.nombre.slice(0, 40), alumnos }]); pref.set('aula-lista', id); }
  pintarHerramienta(); toast('📋 Clase guardada en este dispositivo.');
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/aula')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-au]'))) { AU.herr = b.dataset.au; document.querySelectorAll('[data-au]').forEach((x) => x.classList.toggle('on', x === b)); pintarHerramienta(); }
  else if (q('[data-au-pantalla]')) { const p = document.getElementById('au-panel'); if (document.fullscreenElement) document.exitFullscreen(); else (p.requestFullscreen || p.webkitRequestFullscreen)?.call(p); }
  else if (q('[data-au-nueva]')) auEditarClase();
  else if ((b = q('[data-au-editar]'))) auEditarClase(auListas().find((x) => x.id === b.dataset.auEditar));
  else if ((b = q('[data-au-borrar]'))) {
    const x = auListas().find((y) => y.id === b.dataset.auBorrar);
    if (x && (await dialogo({ title: '¿Borrar esta clase?', html: `<b>${esc(x.nombre)}</b> (solo de este dispositivo).`, ok: 'Borrar', danger: true }))) { pref.set('aula-listas', auListas().filter((y) => y.id !== x.id)); pintarHerramienta(); }
  }
});
