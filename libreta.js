// libreta.js — Libreta de pegatinas de 5.º. Las pegatinas se ganan con los retos del árbol de Navidad, con logros de la
// web (repasos, juegos, panda) o con un código que da el profe. La del alumno se guarda solo en su dispositivo; las del
// profe, en la sala de profes (privada), cada una con su usuario.
// Los códigos se calculan con el nombre, la pegatina y el día, así que no hace falta publicar nada ni salen nombres a internet.
// (Son para clase: alguien que sepa programar podría fabricarlos.)
'use strict';

// ---------- Retos del árbol, uno por cada luz: [dibujo, pegatina, color, pregunta, [la buena, otras tres], explicación] ----------
const RETOS_ARBOL = [
  ['⛄', 'Muñeco de nieve', '#a5d8ff', 'Un triángulo tiene un ángulo de 50° y otro de 60°. ¿Cuánto mide el tercero?', ['70°', '80°', '60°', '90°'], 'Los tres ángulos de un triángulo suman 180°: 180 − 50 − 60 = 70.'],
  ['🔔', 'Campana', '#ffe066', '¿Cuál de estas palabras es un adjetivo?', ['Brillante', 'Brillo', 'Brillar', 'Brillantemente'], '«Brillante» dice cómo es algo: una estrella brillante.'],
  ['🦌', 'Reno', '#ffc9a3', 'En una clase hay 24 alumnos y un tercio ha traído gorro. ¿Cuántos llevan gorro?', ['8', '6', '12', '3'], 'Un tercio es dividir entre 3: 24 : 3 = 8.'],
  ['❄️', 'Copo de nieve', '#c5f6fa', '¿A qué temperatura se congela el agua?', ['0 °C', '10 °C', '100 °C', '−10 °C'], 'A 0 °C se hace hielo y a 100 °C hierve.'],
  ['🕯️', 'Vela', '#ffec99', '¿Qué órgano, además de servir para oír, nos ayuda a mantener el equilibrio?', ['El oído', 'La nariz', 'La lengua', 'La piel'], 'Dentro del oído hay unos conductos con líquido que avisan al cerebro de cómo se mueve la cabeza.'],
  ['🧦', 'Calcetín', '#ffa8a8', 'Un jersey costaba 40 € y lo han rebajado una cuarta parte. ¿Cuánto cuesta ahora?', ['30 €', '10 €', '36 €', '35 €'], 'La cuarta parte de 40 es 10, y 40 − 10 = 30.'],
  ['🍬', 'Caramelo', '#fcc2d7', '¿Cuál está bien escrita?', ['Turrón', 'Turron', 'Túrron', 'Turrrón'], 'Es aguda y acaba en «n», por eso lleva tilde.'],
  ['🎁', 'Regalo', '#d0bfff', 'Una caja de regalo tiene forma de prisma rectangular. ¿Cuántas caras tiene?', ['6', '4', '8', '12'], 'Tiene 6 caras, 8 vértices y 12 aristas.'],
  ['🦉', 'Búho', '#e8c39e', '¿Qué sentido usa una persona ciega para leer en braille?', ['El tacto', 'El oído', 'El olfato', 'El gusto'], 'Lee los puntos en relieve con las yemas de los dedos.'],
  ['🧤', 'Guantes', '#96f2d7', '¿Cómo se llama el triángulo que tiene los tres lados iguales?', ['Equilátero', 'Isósceles', 'Escaleno', 'Rectángulo'], 'El isósceles tiene dos lados iguales y el escaleno, ninguno.'],
  ['☕', 'Chocolate caliente', '#e0c3a8', 'Tres tazas de chocolate cuestan 4,50 €. ¿Cuánto cuesta una?', ['1,50 €', '1,25 €', '1,75 €', '2 €'], '4,50 : 3 = 1,50.'],
  ['🐧', 'Pingüino', '#bac8ff', '¿Por qué lleva diéresis la palabra «pingüino»?', ['Para que suene la «u»', 'Porque es aguda', 'Porque es un animal', 'Para que no suene la «u»'], 'En «gue» y «gui» la «u» no suena. Con los dos puntos, sí.'],
  ['🧣', 'Bufanda', '#ffc9c9', '¿Qué hicieron Magallanes y Elcano entre 1519 y 1522?', ['La primera vuelta al mundo', 'El primer viaje a América', 'La conquista de México', 'El primer viaje a la Luna'], 'Magallanes salió al mando en 1519. Murió por el camino y fue Elcano quien terminó la vuelta en 1522.'],
  ['⭐', 'Estrella', '#ffe066', '¿Cuál de estas fracciones es la mayor?', ['3/4', '1/2', '1/4', '2/4'], '1/2 y 2/4 son lo mismo, la mitad. 3/4 es más de la mitad.'],
  ['🍪', 'Galleta', '#f0d0a0', 'Haces 5 bandejas de 12 galletas y entre todos os coméis 15. ¿Cuántas quedan?', ['45', '60', '55', '47'], '5 × 12 = 60, y 60 − 15 = 45.'],
  ['🎶', 'Villancico', '#b2f2bb', '¿En qué lengua está escrito «Bones Navidaes»?', ['En asturiano', 'En gallego', 'En francés', 'En catalán'], 'Así se felicita la Navidad en asturiano.'],
  ['🛷', 'Trineo', '#ffa8a8', '¿Cómo se dice «trineo» en inglés?', ['Sledge', 'Snow', 'Sleeve', 'Slide'], '«Snow» es nieve, «sleeve» es manga y «slide» es tobogán.'],
  ['🏔️', 'Cumbre nevada', '#a5d8ff', '¿Cuál es la montaña más alta de Asturias?', ['Torrecerredo', 'El Naranjo de Bulnes', 'Peña Ubiña', 'El Angliru'], 'Torrecerredo está en los Picos de Europa y pasa de los 2.600 metros.'],
  ['⏳', 'Reloj de arena', '#ffd8a8', '¿Cuántas horas hay en tres días?', ['72', '36', '48', '24'], '3 × 24 = 72.'],
  ['🍊', 'Mandarina', '#ffc078', '¿Cuántos gramos son un kilo y medio de mandarinas?', ['1.500 g', '150 g', '1.050 g', '15.000 g'], 'Un kilo son 1.000 gramos y medio kilo, 500.'],
  ['🌙', 'Luna', '#d0bfff', '¿Qué tiene de especial el día en que empieza el invierno?', ['Es el que tiene menos horas de luz', 'Es el más caluroso', 'Dura 25 horas', 'Siempre hay luna llena'], 'Es el solsticio de invierno. A partir de ese día las tardes empiezan a alargarse.'],
  ['🧩', 'Puzle', '#99e9f2', 'Un puzle tiene 500 piezas y ya has puesto 365. ¿Cuántas faltan?', ['135', '145', '235', '165'], '500 − 365 = 135.'],
  ['🥁', 'Tambor', '#ffa8a8', '¿Cuál es el sujeto de «Los niños de quinto cantan un villancico»?', ['Los niños de quinto', 'Cantan', 'Un villancico', 'De quinto'], 'Pregunta quién canta: los niños de quinto.'],
  ['🏠', 'Casa con nieve', '#eebefa', 'Una mesa rectangular mide 2 metros de largo y 1 de ancho. ¿Cuál es su perímetro?', ['6 m', '3 m', '2 m', '4 m'], 'El perímetro es la suma de los cuatro lados: 2 + 1 + 2 + 1 = 6.'],
  ['🎄', 'Árbol de Navidad', '#b2f2bb', '¿Cómo se escribe el 25 en números romanos?', ['XXV', 'XXIIIII', 'VXX', 'XVX'], 'X vale 10 y V vale 5: 10 + 10 + 5.'],
  ['🚂', 'Tren', '#ffc9c9', 'Un tren sale a las 10:45 y llega a las 12:20. ¿Cuánto dura el trayecto?', ['1 h 35 min', '2 h 25 min', '1 h 25 min', '2 h 35 min'], 'De 10:45 a 11:45 va una hora, y de 11:45 a 12:20, 35 minutos.'],
  ['🎨', 'Paleta de colores', '#ffec99', '¿Qué dos colores mezclas para conseguir el verde?', ['Azul y amarillo', 'Rojo y amarillo', 'Azul y rojo', 'Blanco y negro'], 'Rojo y amarillo dan naranja. Azul y rojo, morado.'],
  ['🧭', 'Brújula', '#96f2d7', '¿Por qué punto cardinal sale el sol?', ['Por el este', 'Por el oeste', 'Por el norte', 'Por el sur'], 'Sale por el este y se pone por el oeste.'],
  ['🎭', 'Teatro', '#fcc2d7', '¿Cuál es un sinónimo de «alegre»?', ['Contento', 'Triste', 'Alegría', 'Enfadado'], 'Un sinónimo significa lo mismo. «Triste» es el antónimo.'],
  ['⏰', 'Despertador', '#ffa8a8', '¿Cuántos minutos son tres cuartos de hora?', ['45', '30', '34', '75'], 'Un cuarto de hora son 15 minutos: 15 × 3 = 45.'],
  ['🍇', 'Uvas', '#d0bfff', 'En Nochevieja cada persona toma 12 uvas. ¿Cuántas hacen falta para 24 personas?', ['288', '248', '268', '36'], '24 × 12 = 288.'],
].map(([e, n, c, p, o, x], i) => ({ id: `a${i + 1}`, e, n, c, p, o, x, d: i + 1 }));

// ---------- Logros de la web ----------
const progLengua = () => { // estrellas guardadas por Misión Lengua
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('cole-juego-')) { const t = JSON.parse(localStorage[k])?.['mision-lengua-5-v1']; if (t) return JSON.parse(t).prog || {}; } } catch { /* sin datos */ }
  return {};
};
const finalesHistorias = () => {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('cole-juego-')) { const t = JSON.parse(localStorage[k])?.['elige-tu-camino-5p-v1']; if (t) return Object.values(JSON.parse(t)).reduce((s, l) => s + (Array.isArray(l) ? l.length : 0), 0); } } catch { /* sin datos */ }
  return 0;
};
const retosUnidad = (u) => Object.entries(progLengua()).filter(([k, v]) => k.startsWith(u + '-') && v > 0).length;
const retosArbolHechos = () => RETOS_ARBOL.filter((r) => tengo(r.id)).length;
// [id, dibujo, nombre, color, cómo se consigue, cuánto llevo, cuánto hace falta]
const LOGROS = [
  ['l-nombre', '✏️', 'Mi libreta', '#ffec99', 'Pon tu nombre en la libreta.', () => (libreta().nombre ? 1 : 0), 1],
  ['l-panda', '🐼', 'Amigo del panda', '#dee2e6', 'Encuentra al panda que se esconde por la web.', () => pref.get('pandas', []).length, 1],
  ['l-panda5', '🎋', 'Rastreador de pandas', '#b2f2bb', 'Encuentra al panda cinco días distintos.', () => pref.get('pandas', []).length, 5],
  ['l-repaso', '🎯', 'Listo para el examen', '#ffc9c9', 'Termina un repaso entero.', () => Math.max(0, ...repasos().map((r) => { const { h, n } = hechosRepaso(r); return n ? h.length / n : 0; })), 1],
  ['l-curioso', '🔎', 'Curioso', '#99e9f2', 'Abre ocho materiales distintos.', () => pref.get('vistos', []).length, 8],
  ['l-u1', '📔', 'Guardián de la memoria', '#ffa8a8', 'Supera ocho retos de la unidad 1 en Misión Lengua.', () => retosUnidad('u1'), 8],
  ['l-u2', '🐒', 'Voz de la selva', '#b2f2bb', 'Supera ocho retos de la unidad 2 en Misión Lengua.', () => retosUnidad('u2'), 8],
  ['l-u3', '🎪', 'Artista de La Barraca', '#eebefa', 'Supera ocho retos de la unidad 3 en Misión Lengua.', () => retosUnidad('u3'), 8],
  ['l-u4', '📰', 'Corresponsal', '#a5d8ff', 'Supera ocho retos de la unidad 4 en Misión Lengua.', () => retosUnidad('u4'), 8],
  ['l-hist', '📖', 'Cuentacuentos', '#ffd8a8', 'Descubre cinco finales en Elige tu camino.', finalesHistorias, 5],
  ['l-hist37', '🏰', 'Todos los finales', '#d0bfff', 'Descubre los 37 finales de Elige tu camino.', finalesHistorias, 37],
  ['l-arbol10', '💡', 'Diez luces', '#ffe066', 'Supera diez retos del árbol.', retosArbolHechos, 10],
  ['l-arbol31', '👑', 'Rey o reina del árbol', '#ffd43b', 'Supera los 31 retos del árbol.', retosArbolHechos, 31],
].map(([id, e, n, c, como, va, meta]) => ({ id, e, n, c, como, va, meta }));
const logrosVisibles = () => LOGROS.filter((l) => l.id !== 'l-u4' || tengo('l-u4') || parteAbierta('u4'));

// ---------- Pegatinas que da el profe ----------
const DEL_PROFE = [
  ['p-companero', '🤝', 'Buen compañero', '#b2f2bb'], ['p-esfuerzo', '💪', 'Gran esfuerzo', '#ffd8a8'], ['p-lector', '📚', 'Gran lector', '#a5d8ff'],
  ['p-letra', '🖋️', 'Letra de diez', '#d0bfff'], ['p-ayuda', '🦸', 'Superayudante', '#ffa8a8'], ['p-ideas', '🚀', 'Ideas geniales', '#99e9f2'],
  ['p-participa', '🙋', 'Siempre participa', '#ffec99'], ['p-arte', '🖌️', 'Artista', '#fcc2d7'], ['p-calculo', '🧮', 'Rayo del cálculo', '#96f2d7'],
  ['p-orden', '🗂️', 'Todo en orden', '#e8c39e'], ['p-mejora', '🌱', 'Cuánto has mejorado', '#c0eb75'], ['p-trofeo', '🏆', 'Orgullo del profe', '#ffd43b'],
].map(([id, e, n, c]) => ({ id, e, n, c, como: 'La da el profe.' }));
const TODAS_PEG = () => [...RETOS_ARBOL, ...LOGROS, ...DEL_PROFE];
const pegatina = (id) => TODAS_PEG().find((p) => p.id === id);

// ---------- Libretas guardadas (puede haber varias en el mismo ordenador) ----------
const valen = (d) => (d && Array.isArray(d.l) && d.l.length ? d : null);
const libretas = () => (Nube.isAdmin() ? libretasProfe() : valen(pref.get('libretas', null)) || { i: 0, l: [{ nombre: '', peg: {} }] });
const libreta = () => { const d = libretas(); return d.l[d.i] || d.l[0]; };
const tengo = (id) => !!libreta().peg[id];
const cuantas = () => Object.keys(libreta().peg).length;
const claveFallo = (id) => `${Nube.isAdmin() ? libreta().id : libretas().i}-${id}`;
// Cambio de la libreta abierta: { peg, v } (v: la pegatina, o null para quitarla), { nombre } o { nueva: id, nombre }
function cambiarLibreta(x) {
  if (Nube.isAdmin()) return apuntarProfe({ en: libreta().id, ...x });
  const d = libretas(); if (!d.l[d.i]) d.i = 0;
  aplicar(d.l[d.i], x);
  pref.set('libretas', d);
}
const aplicar = (l, x) => { if (x.peg) { if (x.v) l.peg[x.peg] = x.v; else delete l.peg[x.peg]; } if (x.nombre !== undefined) l.nombre = x.nombre; };
function ganar(id, oro = false) { // true si es nueva
  if (tengo(id)) return false;
  cambiarLibreta({ peg: id, v: { f: diaFiesta(), ...(oro ? { oro: 1 } : {}) } });
  return true;
}

// ---------- Libretas del profe: en la sala de profes (repositorio privado), una lista por usuario ----------
// Se guardan en pegatinas/<id del profe>.json. En el dispositivo queda una copia (d) y los cambios sin enviar (cola),
// que se aplican sobre lo último guardado: así valen a la vez la pizarra de clase y el ordenador de casa.
const claveProfe = () => `pegatinas-${yo()?.id || 'x'}`;
const rutaPegProfe = () => `pegatinas/${yo()?.id || 'x'}.json`;
const LIB_CLASE = () => ({ l: [{ id: 'clase', nombre: 'mi clase', peg: {} }] });
const conCola = (base, cola) => {
  const d = structuredClone(valen(base) || LIB_CLASE());
  for (const x of cola) {
    let l = d.l.find((y) => y.id === x.en);
    if (!l) { if (!x.nueva && x.en !== 'clase') continue; d.l.push(l = { id: x.en, nombre: 'mi clase', peg: {} }); }
    aplicar(l, x);
  }
  return d;
};
const locProfe = () => ({ d: null, cola: [], sel: 'clase', ...pref.get(claveProfe(), {}) });
function libretasProfe() {
  const t = locProfe(), d = conCola(t.d, t.cola);
  return { ...d, i: Math.max(0, d.l.findIndex((l) => l.id === t.sel)) };
}
let pegEstado = '', pegLeida = '', pegEspera = 0, pegEnviando = false;
const TXT_ESTADO = { '': 'Se guarda en la web con tu usuario.', leyendo: '⏳ Abriendo tus libretas…', guardando: '⏳ Guardando en la web…', ok: '☁️ Guardada en la web con tu usuario.', mal: '⚠️ Guardada solo en este ordenador. Se enviará a la web cuando se pueda.' };
function ponEstado(e, motivo = '') { pegEstado = e; const $e = document.getElementById('lib-estado'); if ($e) $e.textContent = TXT_ESTADO[e] + (motivo ? ` (${motivo})` : ''); }
function apuntarProfe(x) {
  const t = locProfe();
  t.cola.push({ ...x, k: crypto.randomUUID().slice(0, 8) });
  if (x.nueva) t.sel = x.en;
  pref.set(claveProfe(), t);
  ponEstado('guardando');
  clearTimeout(pegEspera); pegEspera = setTimeout(enviarPegProfe, 1500); // varias seguidas, en un solo guardado
}
async function enviarPegProfe() {
  if (!Nube.isAdmin() || pegEnviando) return;
  const clave = claveProfe(), { cola } = locProfe();
  if (!cola.length) return;
  pegEnviando = true;
  const hechas = new Set(cola.map((x) => x.k));
  let bien = false;
  try {
    const d = await run(() => Nube.sala.cambiarJson(rutaPegProfe(), { l: [] }, (b) => conCola(b, cola), 'Libreta de pegatinas'));
    const t = { cola: [], ...pref.get(clave, {}) };
    pref.set(clave, { ...t, d, cola: t.cola.filter((x) => !hechas.has(x.k)) });
    bien = true; ponEstado('ok');
  } catch (e) { ponEstado('mal', e.message); }
  pegEnviando = false;
  if (bien && Nube.isAdmin() && claveProfe() === clave && locProfe().cola.length) { ponEstado('guardando'); enviarPegProfe(); }
}
// Al entrar en la libreta se lee lo último que haya en la web
async function leerPegProfe() {
  if (!Nube.isAdmin()) return;
  const clave = claveProfe();
  if (pegLeida === clave) return;
  pegLeida = clave; ponEstado('leyendo');
  try {
    const d = await run(() => Nube.sala.json(rutaPegProfe(), { l: [] }));
    if (!Nube.isAdmin() || claveProfe() !== clave) return;
    if (!pegEnviando) pref.set(clave, { ...locProfe(), d: valen(d) });
    ponEstado(valen(d) ? 'ok' : '');
    if (locProfe().cola.length) { ponEstado('guardando'); enviarPegProfe(); }
    refrescarLibreta(); marcarLucesHechas();
  } catch (e) { pegLeida = ''; ponEstado('mal', e.message); }
}
// Al salir no quedan en el ordenador los nombres de las libretas (salvo que falte algo por enviar)
function olvidarPegProfe() { if (yo() && !locProfe().cola.length) { try { localStorage.removeItem('cole-' + claveProfe()); } catch { /* modo privado */ } } pegLeida = ''; pegEstado = ''; }
// Las pegatinas puestas en este ordenador antes de que hubiera libretas por usuario
const libretaDeAqui = () => { const d = valen(pref.get('libretas', null)); return d ? d.l.filter((l) => Object.keys(l.peg).length) : []; };
async function traerLibreta() {
  const ls = libretaDeAqui();
  const r = await dialogo({ title: '📥 Traer una libreta de este ordenador', html: `Sus pegatinas se suman a la libreta de ${esc(libreta().nombre)}.`, ok: 'Traer',
    fields: [{ name: 'i', label: 'Libreta', type: 'select', options: ls.map((l, i) => [String(i), `${l.nombre || 'Sin nombre'} (${Object.keys(l.peg).length})`]) }] });
  if (!r) return;
  for (const [id, v] of Object.entries(ls[+r.i].peg)) if (!tengo(id)) cambiarLibreta({ peg: id, v });
  refrescarLibreta(); toast('Pegatinas traídas.');
}
// Mira si se ha cumplido algún logro. Solo para 5.º o para quien ya use la libreta.
function revisarLogros() {
  if (Nube.isAdmin() || document.querySelector('dialog[open]') || (!pref.get('libretas', null) && pref.get('mi-curso', '') !== '5-primaria')) return;
  const nuevas = [];
  for (let vuelta = 0; vuelta < 2; vuelta++) for (const l of logrosVisibles()) if (!tengo(l.id) && l.va() >= l.meta && ganar(l.id)) nuevas.push(l);
  if (!nuevas.length) return;
  confeti();
  toast(`🏅 ¡Pegatina nueva! ${nuevas.map((l) => `${l.e} ${l.n}`).join(', ')}. Está en tu libreta.`);
  if (location.hash === '#/libreta') paginaLibreta();
}
let esperaLogros = 0;
const mirarLogros = (ms = 900) => { clearTimeout(esperaLogros); esperaLogros = setTimeout(revisarLogros, ms); };

// ---------- Códigos del profe ----------
const LETRAS_COD = 'ABCDEFGHJKMNPQRTUVWXY346789';
const nombreCod = (n) => norm(n).trim().split(/\s+/)[0].replace(/[^a-z]/g, '');
function codigoPeg(quien, id, dia) { // «*» = toda la clase
  let a = 0xdeadbeef ^ 2026, b = 0x41c6ce57 ^ 5;
  for (const ch of `pegatinas-5|${quien}|${id}|${dia}`) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  let n = 4294967296 * (2097151 & b) + (a >>> 0), s = '';
  for (let i = 0; i < 6; i++) { s += LETRAS_COD[n % LETRAS_COD.length]; n = Math.floor(n / LETRAS_COD.length); }
  return s;
}
const diaMenos = (n) => new Date(Date.parse(diaFiesta() + 'T12:00Z') - n * 864e5).toISOString().slice(0, 10);
function leerCodigo(texto) { // busca qué pegatina es; vale 15 días
  const c = String(texto).toUpperCase().replace(/[^A-Z0-9]/g, ''), yo5 = nombreCod(libreta().nombre);
  if (c.length === 6) for (let d = 0; d < 15; d++) for (const q of ['*', yo5]) if (q) for (const p of TODAS_PEG()) if (codigoPeg(q, p.id, diaMenos(d)) === c) return p;
  return null;
}
async function pedirCodigo() {
  if (!libreta().nombre) { await ponerNombre(); if (!libreta().nombre) return; }
  const r = await dialogo({ title: '🔑 Tengo un código', html: `Escribe el código que te ha dado el profe, ${esc(libreta().nombre)}.`, ok: 'Conseguir pegatina',
    fields: [{ name: 'c', label: 'Código', placeholder: 'ABC-234' }],
    validate: (v) => (!v.c ? 'Escribe el código.' : leerCodigo(v.c) ? '' : `Ese código no vale para ${libreta().nombre}. Míralo letra por letra y comprueba que el nombre de la libreta es el tuyo.`) });
  if (!r) return;
  const p = leerCodigo(r.c);
  if (ganar(p.id)) await premio(p); else toast(`Ya tenías la pegatina «${p.n}».`);
  refrescarLibreta();
}
async function darPegatina() { // solo el profe
  const r = await dialogo({ title: '🏅 Dar una pegatina', ok: 'Crear código', html: 'Elige a quién y cuál. Saldrá un código corto para escribirlo en la libreta. Vale 15 días.',
    fields: [
      { name: 'peg', label: 'Pegatina', type: 'select', options: [...DEL_PROFE, ...LOGROS, ...RETOS_ARBOL].map((p) => [p.id, `${p.e} ${p.n}`]) },
      { name: 'quien', label: 'Nombre', optional: true, placeholder: 'Vacío: toda la clase', help: 'El nombre de pila, igual que en su libreta. El nombre no se guarda ni se publica.' },
    ], validate: (v) => (v.quien && !nombreCod(v.quien) ? 'Escribe el nombre con letras.' : '') });
  if (!r) return;
  const p = pegatina(r.peg), c = codigoPeg(r.quien ? nombreCod(r.quien) : '*', p.id, diaFiesta());
  const otra = await dialogo({ title: `${p.e} ${p.n}`, html: `${dibPegatina(p)}<span class="peg-codigo">${c.slice(0, 3)}-${c.slice(3)}</span><small>Para ${r.quien ? esc(r.quien) : 'toda la clase'}. En la web: 5.º → Mi libreta de pegatinas → Tengo un código.</small>`, ok: 'Dar otra', cancel: 'Cerrar' });
  if (otra) darPegatina();
}

// ---------- Dibujo de una pegatina ----------
const FORMAS = ['bola', 'estrella', 'galleta', 'etiqueta', 'baston'];
const formaDe = (p) => FORMAS[[...p.id].reduce((s, c) => s * 7 + c.charCodeAt(0), 3) % FORMAS.length];
const esNavidadPeg = () => fiestaActiva()?.id === 'navidad';
function dibPegatina(p, { falta = false, oro = false, giro = 0 } = {}) {
  const f = formaDe(p), nav = esNavidadPeg();
  const adorno = !nav ? '' : f === 'galleta' || f === 'baston' ? '<i class="peg-nieve"></i>' : f === 'bola' || f === 'etiqueta' ? '<i class="peg-acebo"></i>' : '';
  return `<span class="peg f-${f}${falta ? ' falta' : ''}${oro ? ' oro' : ''}" style="--p:${p.c};--g:${giro}deg"><span class="peg-fondo"></span>${f === 'bola' ? '<i class="peg-gancho"></i>' : ''}<span class="peg-dib">${p.e}</span>${adorno}<i class="peg-chispa"></i></span>`;
}
async function premio(p, oro = false) {
  confeti();
  const ver = await dialogo({ title: '¡Pegatina nueva!', ok: '📒 Ver mi libreta', cancel: 'Seguir', html: `<span class="peg-premio">${dibPegatina(p, { oro })}</span><b class="peg-nombre">${esc(p.n)}</b>${oro ? '<small>Es dorada porque has acertado a la primera.</small>' : ''}` });
  if (ver) { if (location.hash === '#/libreta') paginaLibreta(); else location.hash = '#/libreta'; }
}

// ---------- Reto de una luz del árbol ----------
async function retoLuz(d, dia) {
  leerPegProfe();
  const r = RETOS_ARBOL[d - 1], ya = tengo(r.id), clave = `retos-fallos`, orden = r.o.map((t, i) => ({ t, bien: !i })).sort(() => Math.random() - 0.5);
  const t = fiestaActiva(), n = Math.floor(new Date(dia + 'T12:00Z') / 864e5), adiv = t && t.sorpresas[n % t.sorpresas.length];
  const extra = adiv ? `<details class="reto-adiv"><summary>🎁 Sorpresa de la luz</summary><span>${esc(adiv[0])}</span><details><summary>Ver la respuesta</summary>${esc(adiv[1])}</details></details>` : '';
  const espera = dialogo({ title: `💡 Luz ${d} · Reto de 5.º`, ok: 'Cerrar', sinCancelar: true, ancho: true,
    html: `<span class="reto-cab">${dibPegatina(r, { falta: !ya, oro: libreta().peg[r.id]?.oro })}<span>${ya ? `Ya tienes la pegatina «${esc(r.n)}».` : `Acierta y ganas la pegatina «${esc(r.n)}». A la primera, sale dorada.`}</span></span>
      <b class="reto-p">${esc(r.p)}</b><span class="reto-op">${orden.map((o, i) => `<button type="button" class="boton" data-op="${i}">${esc(o.t)}</button>`).join('')}</span><span class="reto-fb" role="status" aria-live="polite"></span>${extra}` });
  const $t = document.getElementById('dlg-text'), $fb = $t.querySelector('.reto-fb');
  let ganada = false, oro = false;
  $t.querySelectorAll('[data-op]').forEach((b) => (b.onclick = () => {
    const fallos = pref.get(clave, {});
    if (!orden[b.dataset.op].bien) {
      b.disabled = true; b.classList.add('mal');
      if (!ya) { fallos[claveFallo(r.id)] = 1; pref.set(clave, fallos); }
      $fb.textContent = 'Esa no es. Léelo otra vez y prueba de nuevo.';
      return;
    }
    $t.querySelectorAll('[data-op]').forEach((x) => (x.disabled = true));
    b.classList.add('bien');
    $fb.innerHTML = `<b>¡Correcto!</b> ${esc(r.x)}`;
    oro = !fallos[claveFallo(r.id)];
    if (!ya && ganar(r.id, oro)) { ganada = true; confeti(); document.getElementById('dlg-ok').textContent = 'Recoger la pegatina'; }
    document.getElementById('dlg-ok').focus();
  }));
  await espera;
  if (ganada) { marcarLucesHechas(); await premio(r, oro); }
  mirarLogros(400);
}
// Las luces con el reto hecho llevan una marca
function marcarLucesHechas() {
  document.querySelectorAll('[data-nv-luz]').forEach((g) => g.classList.toggle('hecha', tengo(`a${g.dataset.nvLuz}`)));
  const $c = document.getElementById('arbol-peg'); if ($c) $c.textContent = `📒 Mi libreta (${cuantas()})`;
}

// ---------- Página ----------
async function ponerNombre() {
  if (Nube.isAdmin()) {
    const r = await dialogo({ title: '✏️ ¿De quién es esta libreta?', html: 'De un grupo o de un alumno (solo el nombre de pila). Se guarda con tu usuario en la parte privada de la web: las familias no la ven.', ok: 'Guardar', fields: [{ name: 'n', label: 'Nombre', value: libreta().nombre, placeholder: 'Por ejemplo: 5.º A' }] });
    if (r) { cambiarLibreta({ nombre: r.n.slice(0, 30) }); refrescarLibreta(); }
    return;
  }
  const r = await dialogo({ title: '✏️ ¿De quién es esta libreta?', html: 'Escribe tu nombre, sin apellidos. Solo se guarda en este dispositivo.', ok: 'Guardar', fields: [{ name: 'n', label: 'Nombre', value: libreta().nombre, placeholder: 'Tu nombre' }],
    validate: (v) => (nombreCod(v.n) ? '' : 'Escribe tu nombre con letras.') });
  if (r) { cambiarLibreta({ nombre: r.n.slice(0, 20) }); refrescarLibreta(); mirarLogros(300); }
}
async function otraLibreta() {
  const d = libretas();
  const r = await dialogo({ title: '📒 Cambiar de libreta', html: Nube.isAdmin() ? 'Puedes tener una por grupo o por alumno. Todas se guardan con tu usuario.' : 'Si compartís el ordenador, cada uno puede tener la suya.', ok: 'Abrir',
    fields: [{ name: 'i', label: 'Libreta', type: 'select', value: String(d.i), options: [...d.l.map((l, i) => [String(i), `${l.nombre || 'Sin nombre'} (${Object.keys(l.peg).length})`]), ['nueva', '➕ Una libreta nueva']] }] });
  if (!r) return;
  if (Nube.isAdmin()) {
    if (r.i === 'nueva') { const n = await dialogo({ title: '📒 Libreta nueva', html: 'De un grupo o de un alumno (solo el nombre de pila).', ok: 'Crear', fields: [{ name: 'n', label: 'Nombre', placeholder: 'Por ejemplo: 5.º A' }] }); if (n) { const id = crypto.randomUUID().slice(0, 8); cambiarLibreta({ en: id, nueva: id, nombre: n.n.slice(0, 30) }); } } else pref.set(claveProfe(), { ...locProfe(), sel: d.l[+r.i].id });
    return refrescarLibreta();
  }
  if (r.i === 'nueva') { d.l.push({ nombre: '', peg: {} }); d.i = d.l.length - 1; } else d.i = +r.i;
  pref.set('libretas', d);
  refrescarLibreta();
  if (r.i === 'nueva') ponerNombre();
}
const refrescarLibreta = () => { if (location.hash === '#/libreta') paginaLibreta(); };
const enlaceLibreta = (cs) => (cs !== '5-primaria' ? '' : `<a class="repaso-enlace" href="#/libreta" style="--c:#f7c531"><span class="emoji">📒</span><span><strong>Mi libreta de pegatinas</strong><small>Gánalas con los retos del árbol, los juegos y los repasos</small></span><b>${cuantas()} de ${TODAS_PEG().length - (logrosVisibles().length < LOGROS.length ? 1 : 0)}</b></a>`);
function paginaLibreta() {
  const c = curso('5-primaria'), l = libreta(), profe = Nube.isAdmin(), lado = scrollY;
  marco({ titulo: 'Mi libreta de pegatinas', color: '#f7c531' });
  migas([...(c ? [[nombreCurso(c), `#/${c.slug}`]] : []), ['Libreta de pegatinas']]);
  const hueco = (p, i) => { const t = l.peg[p.id]; return `<li><button type="button" data-peg="${p.id}" aria-label="${esc(p.n)}${t ? `, conseguida${t.oro ? ', dorada' : ''}` : ', sin conseguir'}">${dibPegatina(p, { falta: !t, oro: t?.oro, giro: ((i * 37) % 13) - 6 })}<small>${esc(p.n)}</small></button></li>`; };
  const hoja = (titulo, sub, ps) => `<section class="hoja"><h2>${titulo} <span>${ps.filter((p) => l.peg[p.id]).length} de ${ps.length}</span></h2><p>${sub}</p><ul>${ps.map(hueco).join('')}</ul></section>`;
  const arbol = typeof enNavidad === 'function' && enNavidad();
  $app.innerHTML = `<div class="libreta-cab"><h1>📒 ${l.nombre ? `La libreta de ${esc(l.nombre)}` : 'Mi libreta de pegatinas'}</h1>${esNavidadPeg() ? '<p class="pista">🎄 Edición de Navidad</p>' : ''}<p class="acciones">
      ${profe ? '' : '<button class="boton peque principal" type="button" data-lib="codigo">🔑 Tengo un código</button>'}
      <button class="boton peque" type="button" data-lib="nombre">✏️ ${l.nombre ? 'Cambiar el nombre' : 'Poner mi nombre'}</button>
      <button class="boton peque" type="button" data-lib="otra">📒 Cambiar de libreta</button>
      ${profe ? '<button class="boton peque principal" type="button" data-lib="dar">🏅 Código para un alumno</button>' : ''}
      ${profe && libretaDeAqui().length ? '<button class="boton peque" type="button" data-lib="traer">📥 Traer la de este ordenador</button>' : ''}</p>
      ${profe ? '<p class="pista">Toca cualquier pegatina para ponerla o quitarla.</p><p class="pista" id="lib-estado" role="status"></p>' : ''}</div>
    <div class="libreta${esNavidadPeg() ? ' navidad' : ''}">${hoja('🏅 Las del profe', 'Te las da el profe con un código.', DEL_PROFE)}${hoja('🌟 Logros', 'Se pegan solas cuando consigues cada cosa en la web.', logrosVisibles())}${hoja('🎄 Los retos del árbol', `Cada luz encendida tiene un reto. Si aciertas a la primera, la pegatina sale dorada.${arbol ? ' <a href="#/" data-nv-arbol>Ir al árbol</a>' : ''}`, RETOS_ARBOL)}</div>
    <p class="pista libreta-pie">${profe ? 'Tus libretas se guardan con tu usuario: entra con tu contraseña en cualquier ordenador y las tendrás. El alumnado y las familias no las ven.' : 'La libreta se guarda en este dispositivo y en este navegador.'}</p>`;
  $app.querySelectorAll('[data-lib]').forEach((b) => (b.onclick = { codigo: pedirCodigo, nombre: ponerNombre, otra: otraLibreta, dar: darPegatina, traer: traerLibreta }[b.dataset.lib]));
  $app.querySelectorAll('[data-peg]').forEach((b) => (b.onclick = () => verPegatina(pegatina(b.dataset.peg))));
  if (profe) { ponEstado(pegEstado); leerPegProfe(); }
  if (paginaPintada === 'libreta') scrollTo(0, lado);
}
async function verPegatina(p) {
  const t = libreta().peg[p.id];
  if (Nube.isAdmin()) {
    const r = await dialogo({ title: `${p.e} ${p.n}`, html: `${dibPegatina(p, { falta: !t, oro: t?.oro })}<span>${t ? '¿Quitarla de esta libreta?' : `¿Ponerla en la libreta de ${esc(libreta().nombre || 'la clase')}?`}</span>`, ok: t ? 'Quitar' : 'Poner', danger: !!t });
    if (!r) return;
    if (t) cambiarLibreta({ peg: p.id, v: null }); else ganar(p.id);
    return refrescarLibreta();
  }
  const va = !t && p.va ? Math.min(p.meta, p.va()) : 0;
  await dialogo({ title: p.n, ok: 'Cerrar', sinCancelar: true, html: `<span class="peg-premio">${dibPegatina(p, { falta: !t, oro: t?.oro })}</span><span>${t ? `La conseguiste el ${esc(fmtDia(t.f))}.${t.oro ? ' Es dorada: acertaste a la primera.' : ''}` : p.d ? `Se gana con el reto de la luz ${p.d} del árbol.` : esc(p.como)}</span>${!t && p.meta > 1 ? `<small>Llevas ${va} de ${p.meta}.</small>` : ''}` });
}
