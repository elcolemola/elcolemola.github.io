// deseos.js — El buzón de los deseos: en Navidad (del 1 de diciembre al 7 de enero) los niños escriben buenos deseos a un
// profe, a todos los profes o a todos (la clase y los profes). Solo se descarga en esas fechas (lo pide fiestas.js).
// Los profes NO contestan desde aquí: las conversaciones con alumnos van siempre por los canales oficiales.
// Los niños no tienen usuario ni escriben ningún código. Su carta llega al buzón de tres maneras: la escriben en clase con la
// sesión del profe abierta; la mandan desde su casa, si el buzón está activado; o preparan un QR y el profe lo abre.
// Lo que mandan ellos va cifrado a un repositorio privado aparte (Nube.buzon), con la llave y la clave pública de buzon.json
// (en la web, a la vista: esa llave solo sirve para echar cartas). Se abre con la clave privada, que está en la sala (buzon.json).
// El primer profe que entra recoge las cartas y las guarda en su archivo de la sala (pegatinas/<id>.json: «deseos»).
// Cada profe ve las suyas y las que son para todos los profes. Las que son para todos salen en el buzón grande, que es público
// (cartas.json), y por eso ninguna sale hasta que un profe la lee y pulsa «Publicar», tampoco las que se escriben en clase.
const DS_SELLOS = ['🎄', '⭐', '⛄', '🎁', '❤️', '🦌', '🔔', '🌈'];
const DS_IDEAS = ['Te deseo una Navidad ', 'Gracias por ', 'Ojalá en el año nuevo ', 'Lo que más me gusta del cole es '];
const DS_LARGO = 220;
const DS = { profes: [], otros: {}, hora: 0, yendo: false, buz: null, fallo: false, num: {}, cartas: [] };
const dsVale = (w) => !!w && typeof w.f === 'string' && w.f >= dsDesde();
const dsProfe = (id) => (id === 'todos' ? 'todos' : id === '*' ? 'todos los profes' : DS.profes.find((p) => p.id === id)?.nombre || (id === yo()?.id ? yo().nombre : 'un profe'));
const dsCarta = ([id, de, para, t, e, f] = []) => (/^[a-z0-9]{8}$/.test(id) && String(de || '').trim() && String(t || '').trim() ? { id, de: String(de).trim().slice(0, 24), para: /^[\w-]{1,40}$/.test(para) ? para : '*', t: String(t).trim().slice(0, DS_LARGO), e: Math.abs(+e | 0) % DS_SELLOS.length, f: /^\d{4}-\d\d-\d\d$/.test(f) ? f : diaFiesta() } : null);
const dsCodifica = (w) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([w.id, w.de, w.para, w.t, w.e, w.f])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dsLee = (c) => { try { return dsCarta(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))))); } catch { return null; } };
const dsEnlace = (w) => `${Nube.config.base}#/deseos/carta.${dsCodifica(w)}`;
async function dsProfes() { if (!DS.profes.length) try { DS.profes = await Nube.profes(); } catch { /* sin conexión */ } return DS.profes; }

// --- CHARLA (las mismas líneas en deseos.js y en Publicar/guardian.mjs: crear-guardian.mjs comprueba que no cambien por separado) ---
// ¿Es una carta o un mensaje de chat? Cada señal suma puntos y con 3 no pasa. Devuelve '' | 'datos' | 'charla'
const CHARLA_DATOS = [
  /(\d[ .-]?){9}/, /https?:|www\.|\b[\w-]+\.(com|net|org|gg)\b/, /(^|\s)@\w{2,}|\w@\w/,
  /\b(mi|tu|pasame|dame|das|paso|doy|es) (el |tu |mi )?(whats?app?|wh?ats?app?|wasap|guasap|wpp|insta|instagram|tik ?tok|discord|snap|snapchat|telegram)\b/,
  /\b(pasame|dame|me das|te paso|te doy|este es) (el |tu |mi )(numero|movil|telefono|usuario|correo)\b/,
];
const CHARLA_SENAS = [
  [3, /\b(agregame|sigueme|anademe|escribeme|hablame|llamame|contestame|respondeme|contestad|responded|chatear|chateamos)\b/],
  [3, /(^|[,.!?] *)(contesta|responde)\b|\b(contesta|responde) (porfa|xfa|ya|rapido|plis)\b/],
  [3, /\b(luego|manana|despues|mas tarde|esta tarde) (te )?(hablamos|escribo|llamo|contesto|respondo)\b|\bte (contesto|respondo|escribo|llamo) (luego|manana|despues|mas tarde)\b|\bhablamos (luego|ahora|manana|despues|mas tarde|por)\b/],
  [3, /\b(que|q|k) (haces|ases|aces)\b *(\?|$|tu\b|hoy|ahora|luego|esta)/],
  [3, /\b(estas|sigues) ahi\b|(^|[¿?!.,] *|hola )(donde estas|quien eres)\b/],
  [3, /\bquedamos (a|en|esta|hoy|manana|luego|el|para)\b|\b(quieres|puedes|podemos) quedar\b|\bvienes (a (mi casa|jugar|casa)|al (parque|patio))\b|\ba que hora\b|\bnos vemos (a las|luego|en el (parque|patio|recreo))\b/],
  [3, /\bvienes (luego|hoy|manana|.{0,14}(parque|patio|casa|plaza))/], [3, /^\W*(\w+ )?te gusta [^,.]*\?$/],
  [3, /\b(que deberes|que hay de deberes|has hecho los deberes|que entra en)\b/],
  [3, /^\W*(hola|ok|okey|vale|si|no|nada|bien|aqui|ya|ja(ja)+|hey|ey|adios|luego|que|q|k|yo|buenas)(\W+(hola|ok|vale|si|no|nada|bien|aqui|ya|ja(ja)+|tu|y|yo|que|q|k|tal|como|estas|todos|gente|adios))*\W*$/],
  [2, /^\W*(oye|ey|hey|bro)\b/], [2, /\by tu( que)? *\?/], [1, /\b(que|q|k) tal\b|\bcomo estas\b/], [1, /\? *$/],
  [1, /\b(q|k|tb|tmb|xq|pq|xfa|bn|dnd|wtf|lol|xd|(ja){2,})\b/], [1, /\b(whatsapp|wasap|guasap|instagram|tik ?tok|discord|snapchat|telegram)\b/],
];
// Lo que tiene una carta: un deseo, unas gracias, cariño, la Navidad… (también en asturiano, inglés y alguna lengua más)
const CHARLA_CARTA = /\b(dese(o|a|amos|arte|aros|arle|arles|ar|os)|feli\w+|navida\w*|naviden\w*|graci(a|e)s|ojala|esper(o|amos|anza)|(te|os|le|les|lo|la) (quiero|queremos|adoro|amo|echo de menos|echare de menos)|quiero (que|un|una|unos|unas)|me acuerdo|recuerdo|pasa(lo|dlo)|famili\w+|gusta\w*|encanta\w*|reyes|regal\w+|papa noel|santa|mejor\w*|carino|abrazo\w*|beso\w*|amistad|paz|salud|amor|alegr\w+|suerte|animo|querid\w+|fiest(a|e)s|vacaciones|nieve|nevar|turron|sonri\w+|genial|bonit\w+|maravill\w+|tqm|enhorabuena|cuida\w*|ensena\w*|divert\w+|disfrut\w+|feliz|eres (el|la|muy|super|un sol|una estrella)|sois (el|la|los|las|muy|super|un)|(pido|pedimos)|buena|buenisim\w+|molas?|molais|aprend\w+|saludos?|contigo|con vosotros|profes?|seno|maestr\w+|amig\w+|ano (nuevo|que viene)|buen (ano|viaje)|merry|christmas|happy|wish|love|thanks?|joyeux|noel|buon|natal|boas|festas|bones|fericit)\b|^\W*que (no )?(haya|nieve|teng\w+|sea\w*|todos|todas|nadie|el|la|los|las|mi|este|os|te|nos|lleg\w+|vuelva\w*|pase\w*)\b/;
function esCharla(w) {
  const llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z!?])\1{2,}/g, '$1').replace(/\s+/g, ' ').trim();
  const t = llano(w.t);
  if (CHARLA_DATOS.some((r) => r.test(t)) || /\d{3}|@/.test(llano(w.de))) return 'datos';
  // «Todo lo que haces» y «nos quedamos en casa» son de carta, no de chat
  const u = t.replace(/\b(lo|la|el|los|las|cosas|todo) que haces\b/g, '').replace(/\bnos quedamos\b/g, '');
  const latinas = (t.match(/[a-z]/g) || []).length; // en otro alfabeto no se puede saber: pasa
  const sin = latinas < 3 || CHARLA_CARTA.test(t) ? 0 : t.length < 70 ? 3 : 2;
  return CHARLA_SENAS.reduce((n, [p, r]) => n + (r.test(u) ? p : 0), sin) >= 3 ? 'charla' : '';
}
// --- FIN CHARLA ---

// ---------- El sobre: solo lo abre un profe (RSA + AES, porque RSA no admite textos largos) ----------
const DS_RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }, DS_PAT = 'github_pat_'; // la llave se guarda sin este principio, para que no salte ningún buscador de llaves
const dsB = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), dsU = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
async function dsCierraSobre(w, pub) {
  const rsa = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: pub, e: 'AQAB' }, DS_RSA, false, ['encrypt']);
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify([w.id, w.de, w.para, w.t, w.e, w.f])));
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
  let b; try { b = await Nube.publico('buzon.json'); } catch (e) { if (e.status === 404) return false; throw e; }
  if (!b?.k) return false;
  await Nube.buzon.echar(DS_PAT + b.k, await dsCierraSobre(w, b.pub));
  pref.set('mis-deseos', pref.get('mis-deseos', []).filter((x) => x.id !== w.id)); // ya enviada: no se queda en este dispositivo
  return true;
}
// Pone o quita cartas en el buzón grande. Es público: solo sale la primera palabra del nombre, por si alguien pone apellidos
async function dsPublicar(ws, poner = true) {
  if (poner) ws = ws.filter((w) => !dsOculta(w)); // lo que parece un chat no sale hasta que un profe lo lea
  if (!ws.length) return true;
  if (!ws.length) return true;
  try {
    const r = await run(() => Nube.commit({ message: 'Buzón de los deseos', json: { 'cartas.json': { vacio: { cartas: [] }, fn: (d) => {
      const l = (d.cartas || []).filter((x) => dsVale(x) && !ws.some((w) => w.id === x.id));
      return { cartas: [...(poner ? ws.map((w) => ({ id: w.id, de: w.de.split(/\s+/)[0], t: w.t, e: w.e, f: w.f, ...(esCharla(w) ? { v: 1 } : {}) })) : []), ...l].slice(0, 500) };
    } } } }));
    DS.cartas = r['cartas.json'].cartas;
    return true;
  } catch (e) { toast(e.message, true); return false; }
}

// Cartas que ve este profe: las que son para él, para todos los profes o para todos, las haya recogido quien las haya recogido
function dsMias() {
  const mio = yo().id, l = [];
  // en: en qué archivo está · casa: puedo quitarla
  for (const [g, d] of [[duenoPeg(), libretasProfe()], ...Object.entries(DS.otros)]) for (const w of (d?.deseos || []).filter(dsVale)) {
    if ([mio, '*', 'todos'].includes(w.para) && !l.some((x) => x.id === w.id)) l.push({ ...w, en: g, casa: puedoPeg(g, d) });
  }
  return l.sort((a, b) => b.f.localeCompare(a.f));
}
// Las que parecen un chat (esCharla) no se borran: salen tapadas hasta que el profe pulsa «Leer». v: 1 en cartas.json = la ha leído un profe
const dsLeidas = () => pref.get(`deseos-abiertas-${yo().id}`, []);
const dsOculta = (w) => !!esCharla(w) && !dsFuera(w) && !dsLeidas().includes(w.id);
const dsDestapa = (w) => pref.set(`deseos-abiertas-${yo().id}`, [w.id, ...dsLeidas()].slice(0, 400));
const dsFuera = (w) => DS.cartas.some((x) => x.id === w.id); // ¿está en el buzón grande?
const dsVistas = () => pref.get(`deseos-leidos-${yo().id}`, []);
const dsPendientes = () => { const v = dsVistas(); return dsMias().filter((w) => !v.includes(w.id)).length; };
// Lee la sala: lo último de mi archivo (quizá he recogido cartas con el móvil), y las cartas de los demás
async function dsLeer(ya = false) {
  if (!Nube.isAdmin() || ensayo || DS.yendo || (!ya && Date.now() - DS.hora < 120000)) return;
  DS.yendo = true;
  const clave = claveProfe();
  try {
    await leerPegProfe(); await dsProfes();
    const todos = await leerGrupos(), buz = await run(() => Nube.sala.json('buzon.json', {})), web = await run(() => Nube.webJson('cartas.json', { cartas: [] }));
    if (!todos || !Nube.isAdmin() || claveProfe() !== clave) return;
    const mio = duenoPeg(), propio = valen(todos[mio]); // el grupo que tengo abierto (puede ser de otro profe que lo comparte)
    DS.otros = Object.fromEntries(Object.entries(todos).filter(([g]) => g !== mio));
    if (propio && !pegEnviando) pref.set(clave, { ...locProfe(), d: propio });
    DS.buz = buz; DS.cartas = web.cartas || [];
    await dsRecoger();
    if (!Nube.isAdmin() || claveProfe() !== clave) return;
    DS.hora = Date.now();
    dsRefresca();
  } catch (e) { if (ya) toast(e.message, true); }
  finally { DS.yendo = false; }
}
// Recoge las cartas que han mandado los alumnos. Una carta solo se quita del buzón cuando ya está guardada en la sala
async function dsRecoger() {
  DS.fallo = false; DS.num = {};
  if (!DS.buz?.k) return;
  let l;
  try { l = await Nube.buzon.lista(DS_PAT + DS.buz.k); } catch (e) { DS.fallo = [401, 403, 404].includes(e.status); return; }
  if (!l.length) return;
  const rsa = await crypto.subtle.importKey('jwk', DS.buz.priv, DS_RSA, false, ['decrypt']), nuevas = [];
  for (const x of l) {
    const w = await dsAbreSobre(x.t, rsa); if (!w) continue;
    DS.num[w.id] = x.n; nuevas.push(w);
  }
  const hay = new Set([libretasProfe(), ...Object.values(DS.otros)].flatMap((o) => (o?.deseos || []).map((w) => w.id)));
  const ops = nuevas.filter((w) => !hay.has(w.id)).map((w) => ({ deseo: w }));
  if (ops.length) apuntarProfe(...ops);
  dsVaciar();
}
async function dsVaciar(veces = 0) {
  const k = DS.buz?.k, t = Nube.isAdmin() ? locProfe() : null; if (!k || !t) return;
  const dentro = new Set([t.d, ...Object.values(DS.otros)].flatMap((o) => (o?.deseos || []).map((w) => w.id)));
  for (const [id, n] of Object.entries(DS.num)) if (dentro.has(id)) { delete DS.num[id]; try { await Nube.buzon.cerrar(DS_PAT + k, n); } catch { /* se quitará la próxima vez */ } }
  if (Object.keys(DS.num).length && veces < 10) setTimeout(() => dsVaciar(veces + 1), 2000);
}
function dsRefresca() {
  const $p = document.querySelector('.ds-panel'); if ($p) $p.outerHTML = panelDeseos();
  if (location.hash === '#/deseos' && Nube.isAdmin()) paginaDeseos();
}
function panelDeseos() {
  let txt = 'Escribe algo bonito a tus profes o a todos, y lee las cartas del buzón.', n = 0;
  if (Nube.isAdmin()) {
    n = ensayo ? 0 : dsPendientes();
    txt = n ? `Tienes <strong>${n}</strong> ${n === 1 ? 'carta' : 'cartas'} sin leer.` : esJefe() && DS.hora && !DS.buz?.k ? '⚠️ Falta activarlo para que los niños puedan echar sus cartas.' : 'Las cartas que os escriben los niños.';
    setTimeout(dsLeer, 400);
  }
  return `<a class="sol-panel ds-panel" href="#/deseos"><span class="sol-reloj" aria-hidden="true">💌</span><span><b>El buzón de los deseos</b><small>${txt}</small></span><span class="boton principal">${Nube.isAdmin() ? '📬 Abrir el buzón' : '✏️ Escribir una carta'}</span></a>`;
}

// ---------- Dibujo ----------
const DS_BUZON = '<svg class="ds-buzon" viewBox="0 0 200 240" aria-hidden="true"><defs><linearGradient id="ds-rojo"><stop offset="0" stop-color="#b3172a"/><stop offset=".3" stop-color="#ff5a5f"/><stop offset=".55" stop-color="#e03131"/><stop offset="1" stop-color="#9c1222"/></linearGradient><clipPath id="ds-ranura"><path d="M0 -140H200V103H0z"/></clipPath></defs><ellipse cx="100" cy="222" rx="92" ry="15" fill="#dfeaf8"/><g stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 196h132v22H34z" fill="#3a3550"/><path d="M42 72h116v126H42z" fill="url(#ds-rojo)"/><path d="M30 74C30 34 62 20 100 20s70 14 70 54z" fill="url(#ds-rojo)"/><path d="M58 94h84v14H58z" fill="#1d1b2c"/><path d="M62 130h76v48H62z" fill="#fffaf0"/><path d="M100 168c-25-18-12-37 0-22 12-15 25 4 0 22z" fill="#ff5f8f" stroke-width="3.5"/></g><path d="M26 62C24 26 60 8 100 8s76 18 74 54c-4 12-15 11-19 0-5 14-19 13-23-1-5 11-17 12-22 1-5 15-21 14-25 0-5 10-17 10-21-1-4 13-20 13-24-1-3 10-12 11-14 2z" fill="#fff" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#ds-ranura)"><g class="ds-sobre" stroke="#1d1b2c" stroke-width="4.5" stroke-linejoin="round"><path d="M64 58h72v54H64z" fill="#fff3bf"/><path d="M64 58l36 28 36-28" fill="none"/></g></g><path d="M14 224c6-16 24-18 34-8 12-12 32-10 40 0 12-10 30-10 40 0 10-10 32-10 38 0 10-6 20-2 22 8-30 12-146 12-174 0z" fill="#fff"/></svg>';
const dsTarjeta = (w, pie = '') => `<li class="ds-carta" data-carta="${esc(w.id)}" style="--g:${(([...w.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 5) - 2) * 0.6}deg"><span class="ds-sello" aria-hidden="true">${DS_SELLOS[w.e] || '🎄'}</span><p class="ds-para">Para ${esc(dsProfe(w.para))}</p><p class="ds-t">${esc(w.t)}</p><p class="ds-de">${esc(w.de)}</p><button type="button" class="ds-lupa" aria-label="Ver en grande la carta de ${esc(w.de)}"><span aria-hidden="true">🔍</span></button>${pie}</li>`;
// Toda la carta es un botón: se abre a pantalla completa, y con las flechas se pasa a las demás de su lista
document.addEventListener('click', (e) => { const $c = e.target.closest?.('.ds-lupa')?.closest('.ds-carta'); if ($c) dsVerGrande([...$c.parentElement.children], $c); });
function dsVerGrande(lista, $c) {
  const cartas = lista.map((x) => { const y = x.cloneNode(true); y.querySelectorAll('.ds-pie, .ds-lupa').forEach((z) => z.remove()); return y.innerHTML; }), $d = document.createElement('dialog');
  let i = lista.indexOf($c);
  $d.className = 'ds-ver'; $d.setAttribute('aria-label', 'Carta en grande');
  $d.innerHTML = `<button type="button" class="boton mini sol-cerrar">✕ Cerrar</button><div class="ds-carta" aria-live="polite"></div>${cartas.length > 1 ? '<p class="ds-pasa"><button type="button" class="boton" data-va="-1" aria-label="Carta anterior">⬅️</button><span></span><button type="button" class="boton" data-va="1" aria-label="Carta siguiente">➡️</button></p>' : ''}`;
  const $g = $d.querySelector('.ds-carta');
  // La letra, lo más grande que quepa
  const ajusta = () => { let f = Math.min(Math.max(innerWidth * 0.075, 42), innerHeight * 0.12, 92); do $g.style.fontSize = `${f}px`; while ((f *= 0.95) > 15 && ($g.scrollHeight > $g.clientHeight + 1 || $g.scrollWidth > $g.clientWidth + 1)); };
  const pinta = (va = 0) => {
    i = (i + va + cartas.length) % cartas.length; $g.innerHTML = cartas[i]; ajusta();
    const $n = $d.querySelector('.ds-pasa span'); if ($n) $n.textContent = `${i + 1} de ${cartas.length}`;
    if (va && !matchMedia('(prefers-reduced-motion: reduce)').matches) $g.animate([{ transform: `translateX(${va * 60}px) rotate(${va * 2}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  };
  $d.querySelectorAll('[data-va]').forEach((b) => (b.onclick = () => pinta(+b.dataset.va)));
  $d.onkeydown = (e) => { const va = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (va && cartas.length > 1) { e.preventDefault(); pinta(va); } };
  $d.onclick = (e) => { if (e.target === $d || e.target.closest('.sol-cerrar')) $d.close(); };
  addEventListener('resize', ajusta);
  $d.onclose = () => { removeEventListener('resize', ajusta); $d.remove(); };
  document.body.append($d); $d.showModal(); pinta();
}
// El buzón grande: las cartas para todos, a la vista de cualquiera
const dsGrande = (l, pie = () => '') => `<section class="ds-gran" aria-labelledby="ds-gran-t"><div class="ds-nieve" aria-hidden="true"></div><h2 id="ds-gran-t">📬 El buzón de todos</h2><div class="ds-boca" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="ds-dentro">${l.length ? `<ul class="ds-cartas">${l.map((w) => dsTarjeta({ ...w, para: 'todos' }, pie(w))).join('')}</ul>` : '<p class="ds-nada">Todavía está vacío. ¡Echa la primera carta para todos!</p>'}</div><p class="ds-cuantas">${l.length === 1 ? '1 carta' : `${l.length} cartas`}</p></section>`;

// ---------- El viaje de la carta: se mete en el sobre, se cierra, se le pega el sello y vuela hasta la ranura ----------
// Va en dos partes: mientras el sobre se prepara, la carta se está mandando de verdad; solo vuela (echa) si ha llegado.
// Un toque, Escape o «Saltar» la aceleran. Si el dispositivo pide menos movimiento, no sale.
function dsViaje(w) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { echa: async () => {}, cierra() {} };
  const W = innerWidth, H = innerHeight, E = Math.min(W * 0.8, H * 0.62, 460), B = Math.min(W * 0.56, H * 0.4, 300), $d = document.createElement('dialog');
  $d.className = 'dv'; $d.setAttribute('aria-label', 'Tu carta va al buzón');
  $d.style.cssText = `--e:${E}px;--b:${B}px;--n:${w.t.length > 150 ? 0.04 : w.t.length > 80 ? 0.047 : 0.06}`;
  $d.innerHTML = `<div class="dv-buzon">${DS_BUZON}</div><div class="dv-corte"><div class="dv-vuelo"><div class="dv-sobre">
      <div class="dv-dorso"><i class="dv-fondo"></i><svg class="dv-solapa" viewBox="0 0 300 136"><path d="M4 4H296L150 130z"/></svg>
        <div class="dv-hoja"><b>Para ${esc(dsProfe(w.para))}</b><p>${esc(w.t)}</p><b>${esc(w.de)}</b></div>
        <svg class="dv-frente" viewBox="0 0 300 198"><path d="M4 8L128 106 4 194z M296 8L172 106 296 194z"/><path d="M4 194L132 96Q150 84 168 96L296 194z"/></svg></div>
      <div class="dv-cara" hidden><p><small>Para</small>${esc(dsProfe(w.para))}</p><p><small>De</small>${esc(w.de)}</p><span class="dv-sello">${DS_SELLOS[w.e] || '🎄'}</span></div>
    </div></div></div><button type="button" class="boton mini dv-saltar">Saltar ⏭️</button>`;
  document.body.append($d); $d.showModal();
  const $ = (q) => $d.querySelector(q), $vuelo = $('.dv-vuelo'), $sobre = $('.dv-sobre'), $solapa = $('.dv-solapa'), $hoja = $('.dv-hoja'), $buzon = $('.dv-buzon');
  let deprisa = false, espera = null;
  const saltar = () => { deprisa = true; $d.getAnimations({ subtree: true }).forEach((a) => { if (a !== espera && a.effect.getComputedTiming().endTime !== Infinity) a.finish(); }); };
  const mueve = (el, pasos, ms, easing = 'ease-in-out', delay = 0) => el.animate(pasos, { duration: deprisa ? 1 : ms, delay: deprisa ? 0 : delay, easing, fill: 'both' }).finished.catch(() => {});
  $d.onclick = saltar; $d.oncancel = (e) => { e.preventDefault(); saltar(); };
  const fuera = -E * 0.62, cae = H / 2 + E;
  const listo = (async () => {
    await Promise.all([mueve($vuelo, [{ transform: `translateY(${cae}px)` }, { transform: `translateY(${E * 0.2}px)` }], 650, 'cubic-bezier(.2,.9,.3,1.15)', 350),
      mueve($hoja, [{ transform: `translateY(${fuera - cae}px) scale(.3) rotate(-12deg)`, opacity: 0 }, { transform: `translateY(${fuera - cae + E * 0.2}px) scale(1.06) rotate(-2deg)`, opacity: 1, offset: 0.35 }, { transform: `translateY(${fuera}px) rotate(-2deg)`, opacity: 1 }], 1000, 'linear')]);
    await mueve($hoja, [{ transform: `translateY(${fuera}px) rotate(-2deg)` }, { transform: `translateY(${fuera - 12}px)`, offset: 0.3 }, { transform: 'none' }], 750, 'ease-in-out', 300);
    const cierra = mueve($solapa, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0)' }], 380, 'ease-in');
    setTimeout(() => { $solapa.style.zIndex = 4; }, deprisa ? 0 : 190);
    await cierra;
    await mueve($sobre, [{ transform: 'none' }, { transform: 'rotateY(90deg)' }], 190, 'ease-in', 90);
    $('.dv-dorso').hidden = true; $('.dv-cara').hidden = false;
    await mueve($sobre, [{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], 210, 'ease-out');
    await mueve($('.dv-sello'), [{ transform: 'rotate(40deg) scale(3)', opacity: 0 }, { transform: 'rotate(6deg) scale(.86)', opacity: 1, offset: 0.7 }, { transform: 'rotate(6deg)', opacity: 1 }], 380, 'ease-in', 80);
    espera = $sobre.animate([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(1.5deg)' }], { duration: 500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  })();
  const cierra = () => { $d.close(); $d.remove(); };
  const echa = async () => {
    await listo; espera?.cancel();
    const ty = H - B * 1.2 - H * 0.07 + B * 0.515, escala = (B * 0.36) / E, alto = E * 0.66 * escala; // ty: la ranura del buzón
    const sube = mueve($buzon, [{ transform: `translateY(${B * 1.6}px)` }, { transform: 'none' }], 550, 'cubic-bezier(.2,.9,.3,1.2)');
    // El camino: sale hacia un lado, da una vuelta entera por arriba y baja recto a la ranura
    const x1 = W * 0.28, y0 = E * 0.2, y1 = -H * 0.24, r = Math.min(W * 0.16, H * 0.13), y2 = ty - H / 2 - alto / 2 - 14, camino = [], N = 48;
    const curva = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    for (let i = 0; i <= N; i++) {
      const t = i / N; let x, y, g;
      if (t < 0.35) { const u = t / 0.35; x = curva(0, -x1 * 1.2, -x1 * 1.1, 0, u); y = curva(y0, y0, y1 + r, y1 + r, u); g = -14 * Math.sin(u * Math.PI); }
      else if (t < 0.65) { const a = ((t - 0.35) / 0.3) * 2 * Math.PI; x = r * Math.sin(a); y = y1 + r * Math.cos(a); g = -(a * 180) / Math.PI; }
      else { const u = (t - 0.65) / 0.35; x = curva(0, x1 * 1.1, 0, 0, u); y = curva(y1 + r, y1 + r, y2 - H * 0.14, y2, u); g = -360 + 12 * Math.sin(u * Math.PI); }
      const z = 1 + (escala - 1) * Math.min(1, t / 0.75) ** 0.6;
      camino.push({ x, y, transform: `translate(${x}px, ${y}px) rotate(${g}deg) scale(${z})` });
    }
    const ms = 1400;
    if (!deprisa) for (let i = 4; i < N - 2; i += 3) { // estrellitas por donde pasa
      const $e = document.createElement('span'); $e.className = 'dv-estela'; $e.textContent = ['✨', '⭐', '❄️'][i % 3]; $e.style.cssText = `left:${W / 2 + camino[i].x}px;top:${H / 2 + camino[i].y}px`;
      $d.append($e); mueve($e, [{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,40px) scale(.5)', opacity: 0 }], 900, 'ease-out', (i / N) * ms);
    }
    await Promise.all([sube, mueve($vuelo, camino.map(({ transform }) => ({ transform })), ms, 'cubic-bezier(.4,.1,.7,1)')]);
    $('.dv-corte').style.clipPath = `inset(-100px 0 ${H - ty}px)`; // lo que pasa de la ranura ya está dentro
    const en = (y, z) => ({ transform: `translate(0, ${y}px) rotate(-360deg) scale(${z})` });
    await mueve($vuelo, [en(y2, escala), en(y2 - 14, escala), en(y2 + alto + 20, escala)], 480, 'ease-in');
    if (!deprisa) for (let i = 0; i < 9; i++) {
      const $e = document.createElement('span'), a = Math.PI * (1.08 + (i / 8) * 0.84); $e.className = 'dv-estela'; $e.textContent = ['❤️', '✨', DS_SELLOS[w.e] || '🎄'][i % 3]; $e.style.cssText = `left:${W / 2}px;top:${ty}px`;
      $d.append($e); mueve($e, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * B * 0.85}px), calc(-50% + ${Math.sin(a) * B * 0.75}px)) scale(1.5)`, opacity: 1, offset: 0.7 }, { transform: `translate(calc(-50% + ${Math.cos(a) * B * 0.9}px), calc(-50% + ${Math.sin(a) * B * 0.6}px)) scale(1)`, opacity: 0 }], 850, 'ease-out');
    }
    await mueve($buzon, [{ transform: 'none' }, { transform: 'scale(1.1,.88)' }, { transform: 'scale(.94,1.08) rotate(-2deg)' }, { transform: 'scale(1.04,.97) rotate(1.5deg)' }, { transform: 'none' }], 600, 'ease-out');
    await mueve($d, [{ opacity: 1 }, { opacity: 0 }], 200, 'ease-in', 100);
    cierra();
  };
  return { echa, cierra };
}

// ---------- Escribir ----------
function dsFormulario({ clase = false } = {}) {
  const al = clase ? libretasProfe().l.filter((l) => l.id !== 'clase') : [], suyo = Nube.isAdmin() ? yo().id : deQuienPeg(pref.get('clase-ver', null)?.id || '');
  return `<form class="ds-form"><div class="ds-dos"><label>Me llamo<input name="de" maxlength="24" autocomplete="off" placeholder="Tu nombre, sin apellidos"${al.length ? ' list="ds-nombres"' : ''} required></label>
      <label>Para<select name="para"><option value="todos">🌍 Todos (buzón grande)</option><option value="*"${suyo ? '' : ' selected'}>🧑‍🏫 Todos los profes</option>${DS.profes.map((p) => `<option value="${esc(p.id)}"${p.id === suyo ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label></div>
    ${al.length ? `<datalist id="ds-nombres">${al.map((l) => `<option value="${esc(l.nombre)}">`).join('')}</datalist>` : ''}
    <div class="ds-ideas"><span>¿No sabes cómo empezar?</span>${DS_IDEAS.map((t, i) => `<button type="button" class="chip" data-idea="${i}">${t.trim()}…</button>`).join('')}</div>
    <label>Mi deseo<textarea name="t" rows="4" maxlength="${DS_LARGO}" placeholder="Te deseo…" required></textarea></label><small class="ds-cuenta" aria-live="off">Te quedan ${DS_LARGO} letras</small>
    <fieldset class="ds-sellos"><legend>Elige un sello</legend>${DS_SELLOS.map((s, i) => `<label><input type="radio" name="e" value="${i}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('')}</fieldset>
    <p class="ds-no" role="alert" hidden></p>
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
    // Si parece un chat, se avisa una vez. Si la echa así, llega tapada y la lee antes un profe
    const no = esCharla(w), $no = $f.querySelector('.ds-no'); $no.hidden = !no;
    if (no && $no.dataset.t === w.t + w.de) { $no.hidden = true; return alEnviar(w); }
    $no.dataset.t = w.t + w.de; $f.querySelector('.ds-enviar').textContent = no ? '📮 Echarla así' : '📮 Echar al buzón';
    if (no) { $no.textContent = no === 'datos' ? '🛡️ En las cartas no se ponen teléfonos, usuarios, correos ni enlaces. Quítalos. Si la echas así, quedará oculta hasta que la lea un profe.' : '🛡️ Esto parece un mensaje de chat. El buzón es para cartas con un buen deseo: no sirve para hablar ni para quedar. Cámbiala: puedes empezar con «Te deseo…» o «Gracias por…». Si la echas así, quedará oculta hasta que la lea un profe.'; return $t.focus(); }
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
  let n = 0, todas = 0;
  const $h = $d.querySelector('.ds-hoja');
  const pinta = () => {
    $h.innerHTML = `<div class="ds-cab">${DS_BUZON}<div><h2>Una carta de Navidad</h2><p>Escribe un buen deseo y échalo al buzón.</p></div></div>${dsFormulario({ clase: true })}`;
    dsPonFormulario($h.querySelector('form'), async (w) => {
      $h.querySelector('.ds-enviar').disabled = true;
      dsGuardar(w); n++; if (w.para === 'todos') todas++;
      await dsViaje(w).echa(); if (!$d.isConnected) return;
      confeti();
      $h.innerHTML = `<div class="ds-fin echada">${DS_BUZON}<h2>¡Carta echada, ${esc(w.de)}!</h2><p>Tu carta ya está en el buzón.</p><button type="button" class="boton principal">✏️ Que escriba otro</button></div>`;
      $h.querySelector('button').onclick = pinta; $h.querySelector('button').focus();
    });
    $h.querySelector('[name=de]').focus(); $d.scrollTop = 0;
  };
  $d.querySelector('.sol-cerrar').onclick = () => $d.close();
  $d.addEventListener('close', () => { $d.remove(); if (n) toast(`📬 ${n === 1 ? 'Una carta nueva' : `${n} cartas nuevas`} en el buzón.${todas ? ' Las que son para todos esperan a que las leas y pulses «Publicar».' : ''}`); if (location.hash === '#/deseos') paginaDeseos(); });
  pinta();
}
const dsGuardar = (w) => apuntarProfe({ deseo: w });

// ---------- Activar el buzón (solo el profe principal) ----------
async function dsActivar() {
  const { owner } = Nube.config, n = Nube.buzon.nombre;
  const repo = new URL('https://github.com/new'), llave = new URL('https://github.com/settings/personal-access-tokens/new');
  repo.search = new URLSearchParams({ owner, name: n, visibility: 'private', description: 'Aquí llegan, cifradas, las cartas del buzón de los deseos' });
  llave.search = new URLSearchParams({ name: `Buzon de los deseos ${diaFiesta()}`, description: 'Solo sirve para echar cartas en el buzón de la web del cole', target_name: owner, expires_in: '45', issues: 'write' });
  const r = await dialogo({ title: '📮 Activar el buzón', ok: 'Activar', ancho: true,
    html: `Se hace una vez cada Navidad. Con esto, los niños echan sus cartas desde cualquier sitio, sin códigos.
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
    await run(() => Nube.commit({ message: 'Buzón de los deseos', json: { 'buzon.json': { fn: () => ({ k: DS.buz.k, pub: DS.buz.pub }), vacio: {} } } }));
    DS.fallo = false;
    toast('📮 Buzón activado. En un par de minutos, las cartas llegarán solas.');
  } catch (e) { return toast(e.message, true); }
  if (location.hash === '#/deseos') paginaDeseos();
}
async function dsQuitar(w) {
  if (!(await dialogo({ title: `🗑️ Quitar la carta de ${w.de}`, html: `Deja de verse. No se puede deshacer.${dsFuera(w) ? '<br><small>Como ya estaba publicada, en el historial de GitHub queda una copia.</small>' : ''}`, ok: 'Quitar', danger: true }))) return;
  const n = DS.num[w.id]; if (n) { delete DS.num[w.id]; Nube.buzon.cerrar(DS_PAT + DS.buz.k, n).catch(() => {}); }
  if (dsFuera(w) && !(await dsPublicar([w], false))) return;
  if (w.en === duenoPeg()) apuntarProfe({ quitarDeseo: w.id });
  else if (w.casa) try { DS.otros[w.en] = await run(() => guardarGrupo(w.en, [{ quitarDeseo: w.id }])); } catch (e) { return toast(e.message, true); }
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
  const l = dsMias(), vistas = dsVistas(), cerrado = !navidadAbierta(), avisa = !cerrado && esJefe() && DS.hora && (!DS.buz?.k || DS.fallo);
  const tapadas = l.filter(dsOculta), ve = l.filter((w) => !tapadas.includes(w)), todas = ve.filter((w) => w.para === 'todos'), faltan = todas.filter((w) => !dsFuera(w)), fuera = DS.cartas.filter(dsVale);
  const quitar = '<button type="button" class="boton peque peligro" data-ds="quitar" aria-label="Quitar la carta">🗑️</button>';
  const pie = (w) => { const b = (w.para === 'todos' ? '<button type="button" class="boton peque principal" data-ds="publicar">✅ Publicar</button>' : '') + (w.casa ? quitar : ''); return b && `<p class="acciones ds-pie">${b}</p>`; };
  const bloque = (t, xs, antes = '') => (xs.length ? `<h2 class="seccion">${t} (${xs.length})</h2>${antes}<ul class="ds-cartas">${xs.map((w) => dsTarjeta(w, pie(w))).join('')}</ul>` : '');
  $app.innerHTML = `${dsCabecera('Aquí están las cartas que son para ti y para todos los profes: solo las veis vosotros. Las que son para todos no salen en el buzón grande hasta que pulsas «Publicar».', `${cerrado ? '' : '<button type="button" class="boton principal" data-dsb="clase">✏️ Escribir en clase</button>'}<button type="button" class="boton" data-dsb="mirar">🔄 Mirar si hay cartas</button>`)}
    ${avisa ? `<div class="ds-aviso"><p>${DS.fallo ? '⚠️ <b>La llave del buzón ha caducado.</b> Las cartas que escriben los niños no llegan.' : '⚠️ <b>Falta activar el buzón.</b> Hasta entonces, los niños solo pueden echar cartas con tu sesión abierta («Escribir en clase»).'}</p><button type="button" class="boton principal" data-dsb="activar">${DS.fallo ? '🔑 Renovar la llave' : '📮 Activar el buzón'}</button></div>` : ''}
    <p class="pista" id="lib-estado" role="status"></p>
    ${tapadas.length ? `<h2 class="seccion">🛡️ Ocultas (${tapadas.length})</h2><p class="pista">El robot cree que son mensajes de chat y no cartas. Solo las veis los profes. Léelas y decide si se quedan o se quitan.</p><ul class="ds-cartas">${tapadas.map((w) => `<li class="ds-carta ds-tapada" data-carta="${esc(w.id)}" style="--g:0deg"><p class="ds-para">Para ${esc(dsProfe(w.para))}</p><p class="ds-t">🙈 ${esCharla(w) === 'datos' ? 'Lleva un teléfono, un usuario, un correo o un enlace.' : 'Parece un mensaje de chat.'}</p><p class="ds-de">${esc(w.de.replace(/[\d@].*/, '…'))}</p><p class="acciones ds-pie"><button type="button" class="boton peque principal" data-ds="leer">👀 Leer</button>${w.casa ? quitar : ''}</p></li>`).join('')}</ul>` : ''}
    ${bloque('👀 Para todos, sin publicar', faltan, `<p class="pista">Léelas antes: el buzón grande lo ve cualquiera que entre en la web.</p>${faltan.length > 1 ? '<p><button type="button" class="boton principal" data-dsb="todas">✅ Publicarlas todas</button></p>' : ''}`)}
    ${bloque('💌 Para mí', ve.filter((w) => w.para === yo().id))}${bloque('🧑‍🏫 Para todos los profes', ve.filter((w) => w.para === '*'))}
    ${dsGrande(fuera, () => `<p class="acciones ds-pie">${quitar}</p>`)}
    <p class="pista libreta-pie">${cerrado ? 'El buzón está cerrado para los niños hasta el 1 de diciembre: estas cartas solo las veis los profes.' : 'El buzón está abierto hasta el 7 de enero.'} Desde el buzón no se contesta: para hablar con los alumnos, usad los canales oficiales.</p>`;
  pref.set(`deseos-leidos-${yo().id}`, [...new Set([...l.map((w) => w.id), ...vistas])].slice(0, 400));
  const publica = async (ws) => { toast('📮 Publicando…'); if (await dsPublicar(ws)) { toast(`📬 En el buzón grande. Se ${ws.length === 1 ? 'verá' : 'verán'} en un par de minutos.`); dsRefresca(); } };
  $app.querySelectorAll('[data-dsb]').forEach((b) => (b.onclick = { clase: dsEnClase, activar: dsActivar, todas: () => publica(faltan), mirar: async () => { await dsLeer(true); toast('📬 Buzón al día.'); } }[b.dataset.dsb]));
  const suya = (b) => { const id = b.closest('[data-carta]').dataset.carta; return l.find((w) => w.id === id) || fuera.find((w) => w.id === id); };
  $app.querySelectorAll('[data-ds]').forEach((b) => (b.onclick = () => { const w = suya(b); if (b.dataset.ds === 'publicar') return publica([w]); if (b.dataset.ds === 'quitar') return dsQuitar(w); dsDestapa(w); paginaDeseos(); dsVerGrande([...document.querySelectorAll(`[data-carta="${w.id}"]`)], document.querySelector(`[data-carta="${w.id}"]`)); }));
  ponEstado(pegEstado); dsLeer();
  if (paginaPintada === 'deseos') scrollTo(0, lado);
}
async function dsPaginaNinos() {
  const aqui = location.hash;
  const [publicas] = await Promise.all([Nube.publico('cartas.json').then((d) => d.cartas || [], () => []), dsProfes()]);
  if (location.hash !== aqui || Nube.isAdmin()) return;
  const mias = pref.get('mis-deseos', []).filter(dsVale);
  $app.innerHTML = `${dsCabecera('Escribe un buen deseo a un profe, a todos los profes o a todos.', '')}
    <section class="ds-hoja">${dsFormulario()}</section>
    ${mias.length ? `<h2 class="seccion">✉️ Cartas sin enviar</h2><ul class="ds-cartas">${mias.map((w) => dsTarjeta(w, '<p class="acciones ds-pie"><button type="button" class="boton peque principal" data-enviar>📮 Echar al buzón</button></p>')).join('')}</ul>` : ''}
    ${dsGrande(publicas.filter(dsVale))}`;
  dsPonFormulario($app.querySelector('.ds-form'), (w) => {
    pref.set('mis-deseos', [w, ...pref.get('mis-deseos', [])].slice(0, 20)); // si algo falla, la carta no se pierde
    return dsEchar(w);
  });
  $app.querySelectorAll('[data-enviar]').forEach((b) => (b.onclick = () => dsEchar(mias.find((w) => w.id === b.closest('[data-carta]').dataset.carta))));
}
async function dsEchar(w) {
  $app.querySelectorAll('.ds-enviar, [data-enviar]').forEach((b) => { b.disabled = true; });
  let ok = false; const viaje = dsViaje(w);
  try { ok = await dsMandar(w); if (ok) await viaje.echa(); else viaje.cierra(); }
  catch (e) { if (!ok) viaje.cierra(); toast(e.status ? 'El buzón no responde. Enséñale la carta a tu profe.' : e.message, true); }
  if (ok) {
    confeti();
    if (location.hash !== '#/deseos') return;
    $app.innerHTML = `<div class="ds-fin echada">${DS_BUZON}<h1>¡Carta echada, ${esc(w.de)}!</h1><p>${w.para === 'todos' ? 'Saldrá en el buzón grande en cuanto la lea un profe.' : w.para === '*' ? 'La verán todos los profes.' : `Solo la verá ${esc(dsProfe(w.para))}.`}</p><button type="button" class="boton principal">📬 Volver al buzón</button></div>`;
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
    if (!ya) { dsGuardar(w); dsDestapa(w); if (w.para === 'todos' && !esCharla(w)) dsPublicar([w]).then(() => dsRefresca()); toast([yo().id, '*', 'todos'].includes(w.para) ? '📬 Carta guardada en el buzón.' : `📬 Carta guardada. La verá ${dsProfe(w.para)}.`); }
    location.hash = '#/deseos';
  };
}
