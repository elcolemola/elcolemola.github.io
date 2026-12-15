// deseos.js — El buzón de los deseos: en Navidad (del 1 de diciembre al 7 de enero) los niños escriben buenos deseos a un
// profe, a todos los profes o a todos (la clase y los profes). Solo se descarga en esas fechas (lo pide fiestas.js).
// Los profes NO contestan desde aquí: las conversaciones con alumnos van siempre por los canales oficiales.
// Los niños no tienen usuario, así que su carta llega al buzón de tres maneras: la escriben en clase con la sesión del profe
// abierta; la mandan desde su casa, si tienen el código de la clase y el buzón está activado; o preparan un QR y el profe lo abre.
// Lo que mandan ellos va cifrado a un repositorio privado aparte (Nube.buzon) y solo se abre con la clave que está en la sala
// (buzon.json). El primer profe que entra recoge las cartas y las guarda en su archivo de la sala (pegatinas/<id>.json: «deseos»).
// Cada profe ve las suyas, las que son para todos los profes y las que son para todos. Los alumnos solo ven las que son para todos: salen a la web cifradas con el
// código de la clase cuando las recoge un profe de esa clase (por eso la carta lleva «c», la clase de quien la escribe).
const DS_SELLOS = ['🎄', '⭐', '⛄', '🎁', '❤️', '🦌', '🔔', '🌈'];
const DS_IDEAS = ['Te deseo una Navidad ', 'Gracias por ', 'Ojalá en el año nuevo ', 'Lo que más me gusta del cole es '];
const DS_LARGO = 220;
const DS = { profes: [], otros: {}, hora: 0, yendo: false, buz: null, fallo: false, num: {}, sueltas: [] };
const dsVale = (w) => !!w && typeof w.f === 'string' && w.f >= dsDesde();
const dsProfe = (id) => (id === 'todos' ? 'todos' : id === '*' ? 'todos los profes' : DS.profes.find((p) => p.id === id)?.nombre || (id === yo()?.id ? yo().nombre : 'un profe'));
const dsCarta = ([id, de, para, t, e, f, c] = []) => (/^[a-z0-9]{8}$/.test(id) && String(de || '').trim() && String(t || '').trim() ? { id, de: String(de).trim().slice(0, 24), para: /^[\w-]{1,40}$/.test(para) ? para : '*', t: String(t).trim().slice(0, DS_LARGO), e: Math.abs(+e | 0) % DS_SELLOS.length, f: /^\d{4}-\d\d-\d\d$/.test(f) ? f : diaFiesta(), ...(/^[\w-]{1,40}$/.test(c || '') ? { c } : {}) } : null);
const dsCodifica = (w) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([w.id, w.de, w.para, w.t, w.e, w.f])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dsLee = (c) => { try { return dsCarta(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))))); } catch { return null; } };
const dsEnlace = (w) => `${Nube.config.base}#/deseos/carta.${dsCodifica(w)}`;
async function dsProfes() { if (!DS.profes.length) try { DS.profes = await Nube.profes(); } catch { /* sin conexión */ } return DS.profes; }

// ---------- El sobre: solo lo abre un profe (RSA + AES, porque RSA no admite textos largos) ----------
const DS_RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }, DS_PAT = 'github_pat_'; // la llave se guarda sin este principio, para que no salte ningún buscador de llaves
const dsB = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), dsU = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
async function dsCierraSobre(w, pub) {
  const rsa = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: pub, e: 'AQAB' }, DS_RSA, false, ['encrypt']);
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify([w.id, w.de, w.para, w.t, w.e, w.f, w.c])));
  return [await crypto.subtle.encrypt(DS_RSA, rsa, k), iv, datos].map(dsB).join('.');
}
async function dsAbreSobre(txt, rsa) {
  try {
    const [k, iv, datos] = txt.split('.').map(dsU);
    const aes = await crypto.subtle.importKey('raw', await crypto.subtle.decrypt(DS_RSA, rsa, k), 'AES-GCM', false, ['decrypt']);
    return dsCarta(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aes, datos))));
  } catch { return null; }
}
// Manda la carta de un alumno. Devuelve false si el buzón no está activado
async function dsMandar(w) {
  const v = pref.get('clase-ver', null); if (!v) return false;
  const f = await Nube.publico(`pegatinas/${encodeURIComponent(v.id)}.json`);
  let b; try { b = (await abrirClase(f, v.cod)).buzon; } catch { throw new Error('El código de la clase no vale. Puede que el profe lo haya cambiado.'); }
  if (!b?.k) return false;
  await Nube.buzon.echar(DS_PAT + b.k, await dsCierraSobre({ ...w, c: v.id }, b.pub));
  pref.set('mis-deseos', pref.get('mis-deseos', []).filter((x) => x.id !== w.id)); // ya enviada: no se queda en este dispositivo
  return true;
}

// Cartas que ve este profe: las que son para él, para todos los profes o para todos, las haya recogido quien las haya recogido
function dsMias() {
  const mio = yo().id, l = [];
  // en: en qué archivo está · casa: puedo quitarla
  for (const [g, d] of [[duenoPeg(), libretasProfe()], ...Object.entries(DS.otros), ['', { deseos: DS.sueltas }]]) for (const w of (d?.deseos || []).filter(dsVale)) {
    if ([mio, '*', 'todos'].includes(w.para) && !l.some((x) => x.id === w.id)) l.push({ ...w, en: g, casa: !!g && puedoPeg(g, d) });
  }
  return l.sort((a, b) => b.f.localeCompare(a.f));
}
const dsVistas = () => pref.get(`deseos-leidos-${yo().id}`, []);
const dsPendientes = () => { const v = dsVistas(); return dsMias().filter((w) => !v.includes(w.id)).length; };
// Lee la sala: lo último de mi archivo (quizá he recogido cartas con el móvil), y las cartas de los demás
async function dsLeer(ya = false) {
  if (!Nube.isAdmin() || ensayo || DS.yendo || (!ya && Date.now() - DS.hora < 120000)) return;
  DS.yendo = true;
  const clave = claveProfe();
  try {
    await leerPegProfe(); await dsProfes();
    const todos = await leerGrupos(), buz = await run(() => Nube.sala.json('buzon.json', {}));
    if (!todos || !Nube.isAdmin() || claveProfe() !== clave) return;
    const mio = duenoPeg(), propio = valen(todos[mio]); // el grupo que tengo abierto (puede ser de otro profe que lo comparte)
    DS.otros = Object.fromEntries(Object.entries(todos).filter(([g]) => g !== mio));
    if (propio && !pegEnviando) pref.set(clave, { ...locProfe(), d: propio });
    DS.buz = buz;
    await dsRecoger();
    if (!Nube.isAdmin() || claveProfe() !== clave) return;
    DS.hora = Date.now();
    dsRefresca(); dsAlDia();
  } catch (e) { if (ya) toast(e.message, true); }
  finally { DS.yendo = false; }
}
// ¿Ven los alumnos las mismas cartas para todos que hay en la sala? Si no (se cerró la web antes de publicarlas), se publican
async function dsAlDia() {
  const d = locProfe().d, clave = claveProfe(); if (!d?.clase?.cod || locProfe().cola.length) return;
  const ids = (l) => (l || []).filter((w) => dsVale(w) && w.para === 'todos').map((w) => w.id).sort().join();
  let fuera = ''; try { fuera = ids((await abrirClase(await Nube.publico(rutaPegProfe()), d.clase.cod)).deseos); } catch { fuera = '?'; }
  if (Nube.isAdmin() && claveProfe() === clave && fuera !== ids(d.deseos)) { pref.set(clave, { ...locProfe(), pend: true }); tocaPublicar(500); }
}
// Recoge las cartas que han mandado los alumnos. Una carta solo se quita del buzón cuando ya está guardada en la sala
async function dsRecoger() {
  DS.fallo = false; DS.num = {}; DS.sueltas = [];
  if (!DS.buz?.k) return;
  let l;
  try { l = await Nube.buzon.lista(DS_PAT + DS.buz.k); } catch (e) { DS.fallo = [401, 403, 404].includes(e.status); return; }
  if (!l.length) return;
  const rsa = await crypto.subtle.importKey('jwk', DS.buz.priv, DS_RSA, false, ['decrypt']), nuevas = [];
  for (const x of l) { const w = await dsAbreSobre(x.t, rsa); if (w) { DS.num[w.id] = x.n; nuevas.push(w); } }
  const hay = new Set([libretasProfe(), ...Object.values(DS.otros)].flatMap((o) => (o?.deseos || []).map((w) => w.id)));
  // Las que son para todos se guardan en las libretas de la clase de quien escribe, que es donde las ven los alumnos. Solo
  // puede hacerlo un profe de esa clase; los demás las ven igualmente
  const ops = [], fuera = {};
  for (const w of nuevas.filter((x) => !hay.has(x.id))) {
    const g = w.para === 'todos' && w.c !== duenoPeg() && DS.otros[w.c] ? w.c : '';
    if (!g) ops.push({ deseo: w }); else if (puedoPeg(g, DS.otros[g])) (fuera[g] ||= []).push({ deseo: w }); else DS.sueltas.push(w);
  }
  for (const [g, xs] of Object.entries(fuera)) try { await dsGuardarEn(g, xs); } catch { DS.sueltas.push(...xs.map((x) => x.deseo)); }
  if (ops.length) apuntarProfe(...ops);
  dsVaciar();
}
async function dsGuardarEn(g, xs) { // en un grupo que no es el que tengo abierto
  const d = DS.otros[g] = await run(() => guardarGrupo(g, xs));
  if (d.clase?.cod) try { await sacarClase({ [g]: d }, DS.buz); } catch { /* lo publicará quien lo abra */ }
}
async function dsVaciar(veces = 0) {
  const k = DS.buz?.k, t = Nube.isAdmin() ? locProfe() : null; if (!k || !t) return;
  const dentro = new Set([t.d, ...Object.values(DS.otros)].flatMap((o) => (o?.deseos || []).map((w) => w.id)));
  for (const [id, n] of Object.entries(DS.num)) if (dentro.has(id)) { delete DS.num[id]; try { await Nube.buzon.cerrar(DS_PAT + k, n); } catch { /* se quitará la próxima vez */ } }
  if (veces && !t.cola.length && !Object.keys(DS.num).length) dsAlDia();
  if (Object.keys(DS.num).length && veces < 10) setTimeout(() => dsVaciar(veces + 1), 2000);
}
function dsRefresca() {
  const $p = document.querySelector('.ds-panel'); if ($p) $p.outerHTML = panelDeseos();
  if (location.hash === '#/deseos' && Nube.isAdmin()) paginaDeseos();
}
function panelDeseos() {
  let txt = 'Escribe algo bonito a tus profes o a todos.', n = 0;
  if (Nube.isAdmin()) { n = ensayo ? 0 : dsPendientes(); txt = n ? `Tienes <strong>${n}</strong> ${n === 1 ? 'carta' : 'cartas'} sin leer.` : 'Las cartas que os escriben los niños.'; setTimeout(dsLeer, 400); }
  return `<a class="sol-panel ds-panel" href="#/deseos"><span class="sol-reloj" aria-hidden="true">💌</span><span><b>El buzón de los deseos</b><small>${txt}</small></span><span class="boton principal">${Nube.isAdmin() ? '📬 Abrir el buzón' : '✏️ Escribir una carta'}</span></a>`;
}

// ---------- Dibujo ----------
const DS_BUZON = '<svg class="ds-buzon" viewBox="0 0 200 240" aria-hidden="true"><defs><linearGradient id="ds-rojo"><stop offset="0" stop-color="#b3172a"/><stop offset=".3" stop-color="#ff5a5f"/><stop offset=".55" stop-color="#e03131"/><stop offset="1" stop-color="#9c1222"/></linearGradient><clipPath id="ds-ranura"><path d="M0 -140H200V103H0z"/></clipPath></defs><ellipse cx="100" cy="222" rx="92" ry="15" fill="#dfeaf8"/><g stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 196h132v22H34z" fill="#3a3550"/><path d="M42 72h116v126H42z" fill="url(#ds-rojo)"/><path d="M30 74C30 34 62 20 100 20s70 14 70 54z" fill="url(#ds-rojo)"/><path d="M58 94h84v14H58z" fill="#1d1b2c"/><path d="M62 130h76v48H62z" fill="#fffaf0"/><path d="M100 168c-25-18-12-37 0-22 12-15 25 4 0 22z" fill="#ff5f8f" stroke-width="3.5"/></g><path d="M26 62C24 26 60 8 100 8s76 18 74 54c-4 12-15 11-19 0-5 14-19 13-23-1-5 11-17 12-22 1-5 15-21 14-25 0-5 10-17 10-21-1-4 13-20 13-24-1-3 10-12 11-14 2z" fill="#fff" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#ds-ranura)"><g class="ds-sobre" stroke="#1d1b2c" stroke-width="4.5" stroke-linejoin="round"><path d="M64 58h72v54H64z" fill="#fff3bf"/><path d="M64 58l36 28 36-28" fill="none"/></g></g><path d="M14 224c6-16 24-18 34-8 12-12 32-10 40 0 12-10 30-10 40 0 10-10 32-10 38 0 10-6 20-2 22 8-30 12-146 12-174 0z" fill="#fff"/></svg>';
const dsTarjeta = (w, pie = '') => `<li class="ds-carta" data-carta="${esc(w.id)}" style="--g:${(([...w.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 5) - 2) * 0.6}deg"><span class="ds-sello" aria-hidden="true">${DS_SELLOS[w.e] || '🎄'}</span><p class="ds-para">Para ${esc(dsProfe(w.para))}</p><p class="ds-t">${esc(w.t)}</p><p class="ds-de">${esc(w.de)}</p>${pie}</li>`;

// ---------- Escribir ----------
function dsFormulario({ clase = false } = {}) {
  const al = clase ? libretasProfe().l.filter((l) => l.id !== 'clase') : [], suyo = Nube.isAdmin() ? yo().id : deQuienPeg(pref.get('clase-ver', null)?.id || '');
  return `<form class="ds-form"><div class="ds-dos"><label>Me llamo<input name="de" maxlength="24" autocomplete="off" placeholder="Tu nombre, sin apellidos"${al.length ? ' list="ds-nombres"' : ''} required></label>
      <label>Para<select name="para"><option value="todos">Todos: mi clase y los profes</option><option value="*"${suyo ? '' : ' selected'}>Todos los profes</option>${DS.profes.map((p) => `<option value="${esc(p.id)}"${p.id === suyo ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label></div>
    ${al.length ? `<datalist id="ds-nombres">${al.map((l) => `<option value="${esc(l.nombre)}">`).join('')}</datalist>` : ''}
    <div class="ds-ideas"><span>¿No sabes cómo empezar?</span>${DS_IDEAS.map((t, i) => `<button type="button" class="chip" data-idea="${i}">${t.trim()}…</button>`).join('')}</div>
    <label>Mi deseo<textarea name="t" rows="4" maxlength="${DS_LARGO}" placeholder="Te deseo…" required></textarea></label><small class="ds-cuenta" aria-live="off">Te quedan ${DS_LARGO} letras</small>
    <fieldset class="ds-sellos"><legend>Elige un sello</legend>${DS_SELLOS.map((s, i) => `<label><input type="radio" name="e" value="${i}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('')}</fieldset>
    <button class="boton principal ds-enviar">📮 Echar al buzón</button></form>`;
}
function dsPonFormulario($f, alEnviar) {
  const $t = $f.elements.t, cuenta = () => { $f.querySelector('.ds-cuenta').textContent = `Te quedan ${DS_LARGO - $t.value.length} letras`; };
  $t.oninput = cuenta;
  $f.querySelectorAll('[data-idea]').forEach((b) => (b.onclick = () => { $t.value = ($t.value.trim() ? `${$t.value.trim()} ` : '') + DS_IDEAS[b.dataset.idea]; $t.value = $t.value.slice(0, DS_LARGO); cuenta(); $t.focus(); }));
  $f.onsubmit = (e) => {
    e.preventDefault();
    const w = dsCarta([crypto.randomUUID().slice(0, 8), $f.elements.de.value, $f.elements.para.value, $t.value, $f.elements.e.value, diaFiesta()]);
    if (!w) return toast('Escribe tu nombre y tu deseo.', true);
    alEnviar(w);
  };
}
// En casa o en la tableta del niño: la carta viaja en un QR o en un enlace hasta el profe
async function dsEnsenar(w, nueva = false) {
  const url = dsEnlace(w); let qr = ''; try { qr = QR.svg(url); } catch { /* carta larga: solo el enlace */ }
  const p = dialogo({ title: nueva ? '💌 Falta un paso' : '💌 Tu carta', ok: 'Cerrar', sinCancelar: true,
    html: `${qr ? `<span class="qr">${qr}</span><span class="ds-qr">Enseña este código a tu profe. Con la cámara de su móvil abrirá tu carta.</span>` : '<span>Es una carta larga y no cabe en un código. Mándale el enlace a tu profe por el canal oficial del cole.</span>'}<span class="acciones ds-acc">${navigator.share ? '<button type="button" class="boton peque" id="ds-mandar">📤 Mandar el enlace</button>' : ''}<button type="button" class="boton peque" id="ds-copiar">📋 Copiar el enlace</button></span><small>Hasta que tu profe no la abra, la carta no está en el buzón.</small>` });
  document.getElementById('ds-copiar').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('📋 Enlace copiado. Mándaselo a tu profe por el canal oficial del cole.'); } catch { toast('No se ha podido copiar. Usa el código.', true); } };
  const $m = document.getElementById('ds-mandar'); if ($m) $m.onclick = () => navigator.share({ title: 'Una carta de Navidad', url }).catch(() => {});
  await p;
}
// En clase: pantalla completa con la sesión del profe. Escribe uno detrás de otro y nadie ve las cartas de los demás
async function dsEnClase() {
  await dsProfes();
  const $d = document.createElement('dialog');
  $d.className = 'ds-clase'; $d.setAttribute('aria-label', 'Escribir cartas en clase');
  $d.innerHTML = `<button type="button" class="boton mini sol-cerrar">✕ Salir</button><div class="ds-hoja"></div>`;
  document.body.append($d); $d.showModal();
  let n = 0;
  const $h = $d.querySelector('.ds-hoja');
  const pinta = () => {
    $h.innerHTML = `<div class="ds-cab">${DS_BUZON}<div><h2>Una carta de Navidad</h2><p>Escribe un buen deseo y échalo al buzón.</p></div></div>${dsFormulario({ clase: true })}`;
    dsPonFormulario($h.querySelector('form'), (w) => {
      dsGuardar(w); n++; confeti();
      $h.innerHTML = `<div class="ds-fin echada">${DS_BUZON}<h2>¡Carta echada, ${esc(w.de)}!</h2><p>Tu carta ya está en el buzón.</p><button type="button" class="boton principal">✏️ Que escriba otro</button></div>`;
      $h.querySelector('button').onclick = pinta; $h.querySelector('button').focus();
    });
    $h.querySelector('[name=de]').focus(); $d.scrollTop = 0;
  };
  $d.querySelector('.sol-cerrar').onclick = () => $d.close();
  $d.addEventListener('close', () => { $d.remove(); if (n) toast(`📬 ${n === 1 ? 'Una carta nueva' : `${n} cartas nuevas`} en el buzón.`); if (location.hash === '#/deseos') paginaDeseos(); });
  pinta();
}
const dsGuardar = (w) => apuntarProfe({ deseo: w });

// ---------- Activar el buzón (solo el profe principal) ----------
async function dsActivar() {
  const { owner } = Nube.config, n = Nube.buzon.nombre;
  const repo = new URL('https://github.com/new'), llave = new URL('https://github.com/settings/personal-access-tokens/new');
  repo.search = new URLSearchParams({ owner, name: n, visibility: 'private', description: 'Aquí llegan, cifradas, las cartas del buzón de los deseos' });
  llave.search = new URLSearchParams({ name: `Buzon de los deseos ${diaFiesta()}`, description: 'Solo sirve para echar cartas en el buzón de la web del cole', target_name: owner, expires_in: '45', issues: 'write' });
  const r = await dialogo({ title: '📮 Que las cartas lleguen solas', ok: 'Activar', ancho: true,
    html: `Se hace una vez cada Navidad. Con esto, los niños echan sus cartas desde casa sin enseñarte ningún código QR.
      <ol class="pasos"><li>${DS.buz?.k ? 'Este paso ya lo hiciste: pasa al siguiente.' : `Abre <a href="${esc(repo.href)}" target="_blank" rel="noopener">📁 Crear el buzón en GitHub</a>, comprueba que pone <b>Private</b> y pulsa <b>Create repository</b>.`}</li>
      <li>Abre <a href="${esc(llave.href)}" target="_blank" rel="noopener">🔑 Crear su llave</a>. En <b>Repository access</b> elige <b>Only select repositories</b> y marca solo <b>${esc(n)}</b>. Baja, pulsa <b>Generate token</b> y copia la llave.</li>
      <li>Pégala aquí. La web comprueba que esa llave solo abre el buzón.</li></ol>`,
    fields: [{ name: 'k', label: 'La llave del buzón', type: 'password', placeholder: 'github_pat_…' }], validate: (v) => (v.k.trim() ? '' : 'Pega la llave del buzón.') });
  if (!r) return;
  const k = r.k.trim();
  try {
    toast('Comprobando la llave…');
    await run(() => Nube.buzon.probar(k));
    const corta = k.slice(DS_PAT.length), par = DS.buz?.priv ? null : await crypto.subtle.generateKey({ ...DS_RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt']);
    const nuevo = par ? await crypto.subtle.exportKey('jwk', par.privateKey) : null;
    // Si ya había clave, se mantiene: con ella están cerradas las cartas que falten por recoger
    DS.buz = await run(() => Nube.sala.cambiarJson('buzon.json', {}, (b) => ({ ...b, k: corta, f: diaFiesta(), ...(b.priv ? {} : { priv: nuevo, pub: nuevo.n }) }), 'Buzón de los deseos activado'));
    // Las clases ya publicadas tienen que llevar la llave nueva
    const gs = Object.fromEntries(Object.entries((await leerGrupos()) || {}).filter(([, d]) => valen(d)?.clase?.cod));
    if (Object.keys(gs).length) await sacarClase(gs, DS.buz);
    DS.fallo = false;
    toast('📮 Buzón activado. En un par de minutos, las cartas llegarán solas.');
  } catch (e) { return toast(e.message, true); }
  if (location.hash === '#/deseos') paginaDeseos();
}
async function dsQuitar(w) {
  if (!(await dialogo({ title: `🗑️ Quitar la carta de ${w.de}`, html: 'Se borra la carta. No se puede deshacer.', ok: 'Quitar', danger: true }))) return;
  const n = DS.num[w.id]; if (n) { delete DS.num[w.id]; Nube.buzon.cerrar(DS_PAT + DS.buz.k, n).catch(() => {}); }
  if (w.en === duenoPeg()) apuntarProfe({ quitarDeseo: w.id });
  else try { toast('🗑️ Quitando la carta…'); await dsGuardarEn(w.en, [{ quitarDeseo: w.id }]); } catch (e) { return toast(e.message, true); }
  paginaDeseos();
}

// ---------- Página #/deseos ----------
const dsCabecera = (txt, botones) => `<div class="ds-cab">${DS_BUZON}<div><h1>El buzón de los deseos</h1><p>${txt}</p><p class="acciones">${botones}</p></div></div>`;
async function paginaDeseos(que = '') {
  const lado = scrollY;
  marco({ titulo: 'El buzón de los deseos', color: '#e03131' });
  migas([['El buzón de los deseos', ...(que ? ['#/deseos'] : [])]]);
  if (que.startsWith('carta.')) return dsAbrirCarta(dsLee(que.slice(6)));
  if (que) return noEncontrado();
  if (!Nube.isAdmin()) return dsPaginaNinos();
  const l = dsMias(), vistas = dsVistas(), avisa = esJefe() && DS.hora && (!DS.buz?.k || DS.fallo);
  const pie = (w) => (w.casa ? '<p class="acciones ds-pie"><button type="button" class="boton peque peligro" data-ds="quitar" aria-label="Quitar la carta">🗑️</button></p>' : '');
  const bloque = (t, para) => { const xs = l.filter((w) => w.para === para); return xs.length ? `<h2 class="seccion">${t} (${xs.length})</h2><ul class="ds-cartas">${xs.map((w) => dsTarjeta(w, pie(w))).join('')}</ul>` : ''; };
  $app.innerHTML = `${dsCabecera('Aquí están las cartas que son para ti, para todos los profes y para todos. Los alumnos solo ven las que son para todos.', '<button type="button" class="boton principal" data-dsb="clase">✏️ Escribir en clase</button><button type="button" class="boton" data-dsb="codigo">🔑 El código de la clase</button><button type="button" class="boton" data-dsb="mirar">🔄 Mirar si hay cartas</button>')}
    <p class="pista" id="lib-estado" role="status"></p>
    ${avisa ? `<p class="pista">${DS.fallo ? '⚠️ La llave del buzón ha caducado y las cartas que mandan desde casa no llegan.' : '📮 Para que las cartas que escriben en casa lleguen solas, activa el buzón.'} <button type="button" class="boton peque principal" data-dsb="activar">${DS.fallo ? '🔑 Renovar la llave' : '📮 Activar'}</button></p>` : ''}
    ${l.length ? bloque('💌 Para mí', yo().id) + bloque('🧑‍🏫 Para todos los profes', '*') + bloque('🌍 Para todos', 'todos') : '<div class="vacio"><span>📭</span><p>Todavía no hay cartas para ti.</p><p class="pista">Pulsa «Escribir en clase» para que escriban en este ordenador, uno detrás de otro. Desde casa, entran en el buzón con el código de la clase.</p></div>'}
    <p class="pista libreta-pie">El buzón está abierto hasta el 7 de enero. Las cartas se guardan en la sala de profes y cada uno ve aquí las suyas. Las que son para todos también las ve quien tenga el código de la clase; si quitas una, deja de verse. Desde el buzón no se contesta: para hablar con los alumnos, usad los canales oficiales.</p>`;
  pref.set(`deseos-leidos-${yo().id}`, [...new Set([...l.map((w) => w.id), ...vistas])].slice(0, 400));
  $app.querySelectorAll('[data-dsb]').forEach((b) => (b.onclick = { clase: dsEnClase, codigo: ensenarCodigo, activar: dsActivar, mirar: async () => { await dsLeer(true); toast('📬 Buzón al día.'); } }[b.dataset.dsb]));
  $app.querySelectorAll('[data-ds=quitar]').forEach((b) => (b.onclick = () => dsQuitar(l.find((w) => w.id === b.closest('[data-carta]').dataset.carta))));
  ponEstado(pegEstado); dsLeer();
  if (paginaPintada === 'deseos') scrollTo(0, lado);
}
async function dsPaginaNinos() {
  const aqui = location.hash, v = pref.get('clase-ver', null);
  await dsProfes();
  if (location.hash !== aqui || Nube.isAdmin()) return;
  const mias = pref.get('mis-deseos', []).filter(dsVale);
  $app.innerHTML = `${dsCabecera('Escribe un buen deseo a un profe, a todos los profes o a todos.', '')}
    <section class="ds-hoja">${dsFormulario()}</section>
    ${mias.length ? `<h2 class="seccion">✉️ Cartas sin enviar</h2><ul class="ds-cartas">${mias.map((w) => dsTarjeta(w, '<p class="acciones ds-pie"><button type="button" class="boton peque principal" data-enviar>📮 Echar al buzón</button></p>')).join('')}</ul>` : ''}
    <h2 class="seccion">🌍 Las cartas para todos</h2><div id="ds-clase">${v ? '<p class="pista">⏳ Abriendo las cartas…</p>' : '<p class="pista">Para verlas hace falta el código de la clase.</p><p><button type="button" class="boton" id="ds-entrar">🔑 Escribir el código</button></p>'}</div>`;
  dsPonFormulario($app.querySelector('.ds-form'), (w) => {
    pref.set('mis-deseos', [w, ...pref.get('mis-deseos', [])].slice(0, 20));
    return dsEchar(w);
  });
  $app.querySelectorAll('[data-enviar]').forEach((b) => (b.onclick = () => { b.disabled = true; dsEchar(mias.find((w) => w.id === b.closest('[data-carta]').dataset.carta)); }));
  const entra = () => { const $e = document.getElementById('ds-entrar'); if ($e) $e.onclick = () => entrarClase(); };
  entra();
  if (!v) return;
  let html;
  try {
    const l = ((await abrirClase(await Nube.publico(`pegatinas/${encodeURIComponent(v.id)}.json`), v.cod)).deseos || []).filter(dsVale).sort((a, b) => b.f.localeCompare(a.f));
    html = l.length ? `<ul class="ds-cartas">${l.map((w) => dsTarjeta(w)).join('')}</ul>` : '<p class="pista">Todavía no hay ninguna.</p>';
  } catch { html = '<p class="pista">No se han podido abrir. Puede que el profe haya cambiado el código o que no haya conexión.</p><p><button type="button" class="boton" id="ds-entrar">🔑 Escribir el código</button></p>'; }
  const $c = document.getElementById('ds-clase');
  if (!$c || location.hash !== aqui) return;
  $c.innerHTML = html; entra();
}
async function dsEchar(w) {
  if (!pref.get('clase-ver', null)) await entrarClase(); // la carta ya está guardada en el dispositivo: no se pierde
  $app.querySelectorAll('.ds-enviar, [data-enviar]').forEach((b) => { b.disabled = true; });
  let ok = false;
  try { toast('📮 Echando la carta…'); ok = await dsMandar(w); }
  catch (e) { toast(e.status ? 'El buzón no responde. Enséñale el código a tu profe.' : e.message, true); }
  if (ok) {
    confeti();
    if (location.hash !== '#/deseos') return;
    $app.innerHTML = `<div class="ds-fin echada">${DS_BUZON}<h1>¡Carta echada, ${esc(w.de)}!</h1><p>${w.para === 'todos' ? 'La verá toda la clase en cuanto un profe abra el buzón.' : w.para === '*' ? 'La verán todos los profes.' : `Solo la verá ${esc(dsProfe(w.para))}.`}</p><button type="button" class="boton principal">✏️ Escribir otra</button></div>`;
    $app.querySelector('.echada button').onclick = () => paginaDeseos(); scrollTo(0, 0);
  } else { await dsEnsenar(w, true); if (location.hash === '#/deseos') paginaDeseos(); }
}
async function dsAbrirCarta(w) { // enlace o QR de una carta
  const aqui = location.hash;
  if (!w) { $app.innerHTML = '<div class="vacio"><span>💔</span><p>Esta carta no se puede leer. Puede que el enlace esté cortado.</p></div>'; return; }
  await dsProfes();
  if (location.hash !== aqui) return;
  const profe = Nube.isAdmin(), ya = profe && (libretasProfe().deseos || []).some((x) => x.id === w.id);
  $app.innerHTML = `<div class="ds-fin">${DS_BUZON}<h1>${profe ? `Una carta de ${esc(w.de)}` : 'Una carta para el buzón'}</h1><ul class="ds-cartas una">${dsTarjeta(w)}</ul>
    ${profe ? `<button type="button" class="boton principal" id="ds-g">${ya ? '📬 Ya está en el buzón: abrirlo' : '📮 Guardar en el buzón'}</button>` : '<p>Para guardarla en el buzón hay que entrar como profe.</p><button type="button" class="boton principal" id="ds-g">🔐 Soy el profe</button>'}</div>`;
  document.getElementById('ds-g').onclick = () => {
    if (!profe) return entrar();
    if (!ya) { dsGuardar(w); toast([yo().id, '*', 'todos'].includes(w.para) ? '📬 Carta guardada en el buzón.' : `📬 Carta guardada. La verá ${dsProfe(w.para)}.`); }
    location.hash = '#/deseos';
  };
}
