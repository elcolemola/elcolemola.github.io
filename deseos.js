// deseos.js — El buzón de los deseos: en Navidad (del 1 de diciembre al 7 de enero) los niños escriben buenos deseos a un
// profe, a todos los profes o a todos (la clase y los profes). Solo se descarga en esas fechas (lo pide fiestas.js).
// Los profes NO contestan desde aquí: las conversaciones con alumnos van siempre por los canales oficiales.
// Los niños no tienen usuario, así que su carta llega al buzón de dos maneras: la escriben en clase con la sesión del profe
// abierta, o la preparan en casa y el profe abre su QR o su enlace. Cada carta se guarda en la sala privada, dentro del archivo
// del profe que la recoge (pegatinas/<id>.json: «deseos»). A la web solo
// salen las cartas para todos que un profe ha leído y enseñado («ver»), cifradas con el código de la clase (como las libretas).
const DS_SELLOS = ['🎄', '⭐', '⛄', '🎁', '❤️', '🦌', '🔔', '🌈'];
const DS_IDEAS = ['Te deseo una Navidad ', 'Gracias por ', 'Ojalá en el año nuevo ', 'Lo que más me gusta del cole es '];
const DS_LARGO = 220;
const DS = { profes: [], otros: {}, hora: 0, yendo: false, vista: null };
const dsVale = (w) => !!w && typeof w.f === 'string' && w.f >= dsDesde();
const dsProfe = (id) => (id === 'todos' ? 'todos' : id === '*' ? 'todos los profes' : DS.profes.find((p) => p.id === id)?.nombre || (id === yo()?.id ? yo().nombre : 'un profe'));
const dsCarta = ([id, de, para, t, e, f] = []) => (/^[a-z0-9]{8}$/.test(id) && String(de || '').trim() && String(t || '').trim() ? { id, de: String(de).trim().slice(0, 24), para: /^[\w-]{1,40}$/.test(para) ? para : '*', t: String(t).trim().slice(0, DS_LARGO), e: Math.abs(+e | 0) % DS_SELLOS.length, f: /^\d{4}-\d\d-\d\d$/.test(f) ? f : diaFiesta() } : null);
const dsCodifica = (w) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([w.id, w.de, w.para, w.t, w.e, w.f])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dsLee = (c) => { try { return dsCarta(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))))); } catch { return null; } };
const dsEnlace = (w) => `${Nube.config.base}#/deseos/carta.${dsCodifica(w)}`;
async function dsProfes() { if (!DS.profes.length) try { DS.profes = await Nube.profes(); } catch { /* sin conexión */ } return DS.profes; }

// Cartas que ve este profe: las que ha recogido él y las que otros profes han recogido para él o para todos
function dsMias() {
  const mio = yo().id, d = libretasProfe(), l = (d.deseos || []).filter(dsVale).map((w) => ({ ...w, casa: true }));
  for (const o of Object.values(DS.otros)) for (const w of (o?.deseos || []).filter(dsVale)) {
    if ((w.para !== mio && w.para !== '*' && w.para !== 'todos') || l.some((x) => x.id === w.id)) continue;
    l.push({ ...w });
  }
  return l.sort((a, b) => b.f.localeCompare(a.f));
}
const dsMeToca = (w) => w.casa && w.para === 'todos' && !w.ver; // falta que un profe la lea y la enseñe
const dsPendientes = () => dsMias().filter(dsMeToca).length;
// Lee la sala: lo último de mi archivo (quizá he recogido cartas con el móvil), y las cartas de los demás
async function dsLeer(ya = false) {
  if (!Nube.isAdmin() || ensayo || DS.yendo || (!ya && Date.now() - DS.hora < 120000)) return;
  DS.yendo = true;
  const clave = claveProfe();
  try {
    await leerPegProfe(); await saberDueno();
    const mio = duenoPeg(); // el archivo que uso (puede ser el de otro profe, si comparto las libretas)
    const ids = (await dsProfes()).map((p) => p.id);
    const r = await run(() => Nube.sala.varios(Object.fromEntries([...new Set([mio, ...ids])].map((id) => [`pegatinas/${id}.json`, {}]))));
    if (!Nube.isAdmin() || claveProfe() !== clave) return;
    DS.otros = Object.fromEntries(ids.filter((id) => id !== mio).map((id) => [id, r[`pegatinas/${id}.json`]]));
    const propio = valen(r[`pegatinas/${mio}.json`]);
    if (propio && !pegEnviando) pref.set(clave, { ...locProfe(), d: propio });
    DS.hora = Date.now();
    dsRefresca();
  } catch (e) { if (ya) toast(e.message, true); }
  finally { DS.yendo = false; }
}
function dsRefresca() {
  const $p = document.querySelector('.ds-panel'); if ($p) $p.outerHTML = panelDeseos();
  if (location.hash === '#/deseos' && Nube.isAdmin()) paginaDeseos();
}
function panelDeseos() {
  let txt = 'Escribe algo bonito a tus profes o a todos.', n = 0;
  if (Nube.isAdmin()) { n = ensayo ? 0 : dsPendientes(); txt = n ? `Hay <strong>${n}</strong> ${n === 1 ? 'carta' : 'cartas'} para todos sin enseñar a la clase.` : 'Las cartas de los niños a los profes y a la clase.'; setTimeout(dsLeer, 400); }
  return `<a class="sol-panel ds-panel" href="#/deseos"><span class="sol-reloj" aria-hidden="true">💌</span><span><b>El buzón de los deseos</b><small>${txt}</small></span><span class="boton principal">${Nube.isAdmin() ? '📬 Abrir el buzón' : '✏️ Escribir una carta'}</span></a>`;
}

// ---------- Dibujo ----------
const DS_BUZON = '<svg class="ds-buzon" viewBox="0 0 200 240" aria-hidden="true"><defs><linearGradient id="ds-rojo"><stop offset="0" stop-color="#b3172a"/><stop offset=".3" stop-color="#ff5a5f"/><stop offset=".55" stop-color="#e03131"/><stop offset="1" stop-color="#9c1222"/></linearGradient><clipPath id="ds-ranura"><path d="M0 -140H200V103H0z"/></clipPath></defs><ellipse cx="100" cy="222" rx="92" ry="15" fill="#dfeaf8"/><g stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 196h132v22H34z" fill="#3a3550"/><path d="M42 72h116v126H42z" fill="url(#ds-rojo)"/><path d="M30 74C30 34 62 20 100 20s70 14 70 54z" fill="url(#ds-rojo)"/><path d="M58 94h84v14H58z" fill="#1d1b2c"/><path d="M62 130h76v48H62z" fill="#fffaf0"/><path d="M100 168c-25-18-12-37 0-22 12-15 25 4 0 22z" fill="#ff5f8f" stroke-width="3.5"/></g><path d="M26 62C24 26 60 8 100 8s76 18 74 54c-4 12-15 11-19 0-5 14-19 13-23-1-5 11-17 12-22 1-5 15-21 14-25 0-5 10-17 10-21-1-4 13-20 13-24-1-3 10-12 11-14 2z" fill="#fff" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#ds-ranura)"><g class="ds-sobre" stroke="#1d1b2c" stroke-width="4.5" stroke-linejoin="round"><path d="M64 58h72v54H64z" fill="#fff3bf"/><path d="M64 58l36 28 36-28" fill="none"/></g></g><path d="M14 224c6-16 24-18 34-8 12-12 32-10 40 0 12-10 30-10 40 0 10-10 32-10 38 0 10-6 20-2 22 8-30 12-146 12-174 0z" fill="#fff"/></svg>';
const dsTarjeta = (w, pie = '') => `<li class="ds-carta" data-carta="${esc(w.id)}" style="--g:${(([...w.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 5) - 2) * 0.6}deg"><span class="ds-sello" aria-hidden="true">${DS_SELLOS[w.e] || '🎄'}</span><p class="ds-para">Para ${esc(dsProfe(w.para))}</p><p class="ds-t">${esc(w.t)}</p><p class="ds-de">${esc(w.de)}</p>${pie}</li>`;

// ---------- Escribir ----------
function dsFormulario({ clase = false } = {}) {
  const al = clase ? libretasProfe().l.filter((l) => l.id !== 'clase') : [], suyo = Nube.isAdmin() ? yo().id : pref.get('clase-ver', null)?.id;
  return `<form class="ds-form"><div class="ds-dos"><label>Me llamo<input name="de" maxlength="24" autocomplete="off" placeholder="Tu nombre, sin apellidos"${al.length ? ' list="ds-nombres"' : ''} required></label>
      <label>Para<select name="para"><option value="todos">Todos: mi clase y los profes</option><option value="*"${suyo ? '' : ' selected'}>Todos los profes</option>${DS.profes.map((p) => `<option value="${esc(p.id)}"${p.id === suyo ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label></div>
    ${al.length ? `<datalist id="ds-nombres">${al.map((l) => `<option value="${esc(l.nombre)}">`).join('')}</datalist>` : ''}
    <div class="ds-ideas"><span>¿No sabes cómo empezar?</span>${DS_IDEAS.map((t, i) => `<button type="button" class="chip" data-idea="${i}">${t.trim()}…</button>`).join('')}</div>
    <label>Mi deseo<textarea name="t" rows="4" maxlength="${DS_LARGO}" placeholder="Te deseo…" required></textarea></label><small class="ds-cuenta" aria-live="off">Te quedan ${DS_LARGO} letras</small>
    <fieldset class="ds-sellos"><legend>Elige un sello</legend>${DS_SELLOS.map((s, i) => `<label><input type="radio" name="e" value="${i}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('')}</fieldset>
    <button class="boton principal ds-enviar">${clase ? '📮 Echar al buzón' : '✉️ Preparar mi carta'}</button></form>`;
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
  const p = dialogo({ title: nueva ? '💌 ¡Tu carta está lista!' : '💌 Tu carta', ok: 'Cerrar', sinCancelar: true,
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
      $h.innerHTML = `<div class="ds-fin echada">${DS_BUZON}<h2>¡Carta echada, ${esc(w.de)}!</h2><p>${w.para === 'todos' ? 'Cuando tu profe la lea, la verá toda la clase en el buzón de la web.' : 'Tu carta ya está en el buzón de los profes.'}</p><button type="button" class="boton principal">✏️ Que escriba otro</button></div>`;
      $h.querySelector('button').onclick = pinta; $h.querySelector('button').focus();
    });
    $h.querySelector('[name=de]').focus(); $d.scrollTop = 0;
  };
  $d.querySelector('.sol-cerrar').onclick = () => $d.close();
  $d.addEventListener('close', () => { $d.remove(); if (n) toast(`📬 ${n === 1 ? 'Una carta nueva' : `${n} cartas nuevas`} en el buzón.`); if (location.hash === '#/deseos') paginaDeseos(); });
  pinta();
}
const dsGuardar = (w) => apuntarProfe({ deseo: w });

// ---------- Enseñar a la clase ----------
// Las cartas «para todos» las lee antes un profe: hasta que no pulsa «Enseñar a la clase» no salen de la sala
function dsVer(ws, ver = true) {
  if (!ws.length) return;
  apuntarProfe(...(ver && !libretasProfe().clase?.cod ? [{ clase: { cod: LETRAS_CLASE() } }] : []), ...ws.map((w) => ({ verDeseo: w.id, v: ver })));
  paginaDeseos();
  toast(ver ? `🌍 La clase ${ws.length === 1 ? 'la' : 'las'} verá en un par de minutos.` : '🙈 La clase dejará de verla en un par de minutos.');
}
async function dsQuitar(w) {
  if (!(await dialogo({ title: `🗑️ Quitar la carta de ${w.de}`, html: 'Se borra la carta. No se puede deshacer.', ok: 'Quitar', danger: true }))) return;
  apuntarProfe({ quitarDeseo: w.id }); paginaDeseos();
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
  const l = dsMias(), mio = yo().id, tocan = l.filter(dsMeToca), vistas = l.filter((w) => w.para === 'todos' && !dsMeToca(w)), mias = l.filter((w) => w.para === '*' || w.para === mio), otros = l.filter((w) => !['todos', '*', mio].includes(w.para));
  const pie = (w) => (w.casa ? `<p class="acciones ds-pie">${w.para !== 'todos' ? '' : w.ver ? '<button type="button" class="boton peque" data-ds="ocultar">🙈 Dejar de enseñarla</button>' : '<button type="button" class="boton peque principal" data-ds="ver">🌍 Enseñar a la clase</button>'}<button type="button" class="boton peque peligro" data-ds="quitar" aria-label="Quitar la carta">🗑️</button></p>` : '');
  const bloque = (t, xs, antes = '') => (xs.length ? `<h2 class="seccion">${t}</h2>${antes}<ul class="ds-cartas">${xs.map((w) => dsTarjeta(w, pie(w))).join('')}</ul>` : '');
  $app.innerHTML = `${dsCabecera('Los niños escriben buenos deseos a un profe, a todos los profes o a todos. La clase solo ve las cartas para todos que enseñéis.', '<button type="button" class="boton principal" data-dsb="clase">✏️ Escribir en clase</button><button type="button" class="boton" data-dsb="codigo">🔑 Que lo vea la clase</button><button type="button" class="boton" data-dsb="mirar">🔄 Mirar si hay cartas</button>')}
    <p class="pista" id="lib-estado" role="status"></p>
    ${l.length ? bloque(`👀 Para todos, sin enseñar (${tocan.length})`, tocan, tocan.length > 1 ? '<p><button type="button" class="boton" data-dsb="todas">🌍 Enseñarlas todas a la clase</button></p>' : '') + bloque('🌍 Para todos', vistas) + bloque('💌 Para los profes', mias) + bloque('📨 Para otros profes', otros) : '<div class="vacio"><span>📭</span><p>Todavía no hay cartas.</p><p class="pista">Pulsa «Escribir en clase» para que escriban en este ordenador, uno detrás de otro. Desde casa, entran en el buzón, preparan su carta y te enseñan el código.</p></div>'}
    <p class="pista libreta-pie">El buzón está abierto hasta el 7 de enero. Las cartas se guardan en la sala de profes: las ven los profes. Las que son para todos, cuando las enseñáis, también las ve quien tenga el código de la clase. Desde el buzón no se contesta: para hablar con los alumnos, usad los canales oficiales.</p>`;
  $app.querySelectorAll('[data-dsb]').forEach((b) => (b.onclick = { clase: dsEnClase, codigo: ensenarCodigo, todas: () => dsVer(tocan), mirar: async () => { await dsLeer(true); toast('📬 Buzón al día.'); } }[b.dataset.dsb]));
  $app.querySelectorAll('[data-carta]').forEach((c) => c.querySelectorAll('[data-ds]').forEach((b) => (b.onclick = () => ({ ver: (w) => dsVer([w]), ocultar: (w) => dsVer([w], false), quitar: dsQuitar })[b.dataset.ds](l.find((w) => w.id === c.dataset.carta)))));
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
    ${mias.length ? `<h2 class="seccion">✉️ Mis cartas</h2><p class="pista">Toca una para volver a ver su código.</p><ul class="ds-cartas">${mias.map((w) => dsTarjeta(w, '<p class="acciones ds-pie"><button type="button" class="boton peque" data-ver>🔳 Ver el código</button></p>')).join('')}</ul>` : ''}
    <h2 class="seccion">💌 Las cartas de mi clase</h2><div id="ds-clase"><p class="pista">${v ? '⏳ Abriendo las cartas…' : 'Para ver las cartas que son para todos hace falta el código de la clase.'}</p>${v ? '' : '<p><button type="button" class="boton" id="ds-entrar">🔑 Escribir el código</button></p>'}</div>`;
  dsPonFormulario($app.querySelector('.ds-form'), async (w) => {
    pref.set('mis-deseos', [w, ...pref.get('mis-deseos', [])].slice(0, 20)); confeti();
    await dsEnsenar(w, true); if (location.hash === '#/deseos') paginaDeseos();
  });
  $app.querySelectorAll('[data-ver]').forEach((b) => (b.onclick = () => dsEnsenar(mias.find((w) => w.id === b.closest('[data-carta]').dataset.carta))));
  const $e = document.getElementById('ds-entrar'); if ($e) $e.onclick = () => entrarClase();
  if (!v) return;
  let html;
  try {
    const f = await Nube.publico(`pegatinas/${encodeURIComponent(v.id)}.json`), d = await abrirClase(f, v.cod), l = (d.deseos || []).filter((w) => dsVale(w) && w.para === 'todos');
    html = l.length ? `<ul class="ds-cartas">${l.map((w) => dsTarjeta(w)).join('')}</ul>` : '<p class="pista">Todavía no hay cartas para todos.</p>';
  } catch { html = '<p class="pista">No se han podido abrir. Puede que el profe haya cambiado el código o que no haya conexión.</p><p><button type="button" class="boton" id="ds-entrar">🔑 Escribir el código</button></p>'; }
  const $c = document.getElementById('ds-clase');
  if (!$c || location.hash !== aqui) return;
  $c.innerHTML = html;
  const $o = document.getElementById('ds-entrar'); if ($o) $o.onclick = () => entrarClase();
}
async function dsAbrirCarta(w) { // enlace o QR de una carta
  const aqui = location.hash;
  if (!w) { $app.innerHTML = '<div class="vacio"><span>💔</span><p>Esta carta no se puede leer. Puede que el enlace esté cortado.</p></div>'; return; }
  await dsProfes();
  if (location.hash !== aqui) return;
  const profe = Nube.isAdmin(), ya = profe && dsMias().some((x) => x.id === w.id);
  $app.innerHTML = `<div class="ds-fin">${DS_BUZON}<h1>${profe ? `Una carta de ${esc(w.de)}` : 'Una carta para el buzón'}</h1><ul class="ds-cartas una">${dsTarjeta(w)}</ul>
    ${profe ? `<button type="button" class="boton principal" id="ds-g">${ya ? '📬 Ya está en el buzón: abrirlo' : '📮 Guardar en el buzón'}</button>` : '<p>Para guardarla en el buzón hay que entrar como profe.</p><button type="button" class="boton principal" id="ds-g">🔐 Soy el profe</button>'}</div>`;
  document.getElementById('ds-g').onclick = () => {
    if (!profe) return entrar();
    if (!ya) { dsGuardar(w); toast(w.para === 'todos' ? '📬 Carta guardada. Ya puedes enseñarla a la clase.' : '📬 Carta guardada en el buzón.'); }
    location.hash = '#/deseos';
  };
}
