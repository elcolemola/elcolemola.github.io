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
DEL_PROFE.unshift({ id: 'p-evaluacion', e: '🎓', n: 'Evaluación aprobada', c: '#63e6be', img: 'figuras/evaluacion.webp', como: 'La da el profe al aprobar la evaluación.' });
// ---------- Especiales de Navidad: los regalos del árbol (25 dic y 6 ene) y las campanadas (navidad.js) ----------
const ESPECIALES = [
  ['e-n1', '🎅', 'Papá Noel', '#ff8787', 'n'], ['e-n2', '🧝', 'Duende juguetero', '#8ce99a', 'n'], ['e-n3', '🧸', 'Osito de peluche', '#e8c39e', 'n'], ['e-n4', '🪀', 'Yoyó mágico', '#a5d8ff', 'n'],
  ['e-campanadas', '🕛', 'Las doce campanadas', '#ffe066', 'c'], ['e-farol', '🏮', 'Farolillo de los deseos', '#ffc078', 'f'],
  ['e-r1', '🐪', 'Camello de Oriente', '#ffd8a8', 'r'], ['e-r2', '🌠', 'Estrella de Oriente', '#b197fc', 'r'], ['e-r3', '🥯', 'Roscón de Reyes', '#fcc2d7', 'r'], ['e-r4', '💌', 'Carta a los Reyes', '#99e9f2', 'r'],
].map(([id, e, n, c, t]) => ({ id, e, n, c, esp: 1, como: { n: 'Está en un regalo del árbol. Se abren a partir del 25 de diciembre.', r: 'Está en un regalo del árbol. Los Reyes los dejan el 6 de enero.', c: 'Ven a las campanadas del 31 de diciembre a las 17:40.', f: 'Suelta tu deseo después de las campanadas.' }[t] }));
// ---------- Retos de Navidad por temas (#/retos, en retos.js): una por casa, la del reto final y la de tenerlas todas doradas ----------
const RETOS_NAV = [
  ['r-mates', '💠', 'Copo geométrico', '#74c0fc', 'Matemáticas', 'Las figuras geométricas'],
  ['r-sentidos', '🔴', 'Nariz de reno', '#e599f7', 'Ciencias de la Naturaleza', 'Los sentidos y el sistema nervioso'],
  ['r-huesos', '🦴', 'Esqueleto de nieve', '#c5f6fa', 'Ciencias de la Naturaleza', 'Huesos, articulaciones y músculos'],
  ['r-imperio', '⛵', 'Carabela de Navidad', '#ffd8a8', 'Ciencias Sociales', 'El Imperio Español'],
  ['r-luces', '💡', 'Siglo de las luces', '#ffe066', 'Ciencias Sociales', 'El siglo XVIII y el legado'],
  ['r-lengua', '🪶', 'Pluma mágica', '#d0bfff', 'Lengua Castellana', 'Misión Lengua: unidades 1, 2 y 3'],
  ['r-asturias', '🐻', 'Oso navideño', '#8ce99a', 'Cultura Asturiana', 'El trineo recorre Asturias'],
  ['r-braille', '🤟', 'Mensaje secreto', '#fcc2d7', 'Valores y Ciencias', 'Braille y lengua de signos'],
  ['r-trineo', '🛷', 'Gran trineo', '#ffa94d', 'Todas las asignaturas', 'El gran reto del trineo'],
  ['r-polar', '🌟', 'Estrella polar', '#b197fc', '', ''],
].map(([id, e, n, c, asig, tema]) => ({ id, e, n, c, asig, tema, holo: 1, img: `figuras/retos/${id.slice(2)}.webp`, oro: `figuras/retos/${id.slice(2)}-oro.webp`, como: id === 'r-polar' ? 'Consigue doradas las otras nueve pegatinas de los retos de Navidad.' : id === 'r-trineo' ? 'Enciende las ocho casas del pueblo de los retos y supera el reto final.' : `Supera el reto «${tema}» en el pueblo de los retos.` }));
// El premio de superar los nueve retos: sale arriba del todo en la libreta y trae la gran fiesta y el diploma (retos.js)
const LEYENDA = { id: 'r-leyenda', e: '👑', n: 'Leyenda de la Navidad', c: '#ffd43b', holo: 1, img: 'figuras/retos/leyenda.webp', oro: 'figuras/retos/leyenda-oro.webp', como: 'Supera los nueve retos de Navidad.' };
const leyendaHtml = (l) => (l.peg[LEYENDA.id] ? `<p class="peg-grande"><button type="button" data-peg="${LEYENDA.id}" aria-label="${LEYENDA.n}">${dibPegatina(LEYENDA, { oro: l.peg[LEYENDA.id].oro })}</button></p>` : '');
// Da la Estrella polar (los nueve en dorado) y la Leyenda (los nueve) a las libretas que ya lo tengan todo
function completarRetos() {
  if (ensayo) return [];
  const nueve = RETOS_NAV.slice(0, 9), abierta = libreta(), mias = [];
  const tocan = (l) => {
    const t = nueve.every((x) => l.peg[x.id]), o = t && nueve.every((x) => l.peg[x.id].oro), ya = l.peg[LEYENDA.id], sal = [];
    if (o && !l.peg['r-polar']) sal.push({ peg: 'r-polar', v: { f: diaFiesta() } });
    if (t && (!ya || (o && !ya.oro))) sal.push({ peg: LEYENDA.id, v: { f: diaFiesta(), ...ya, ...(o ? { oro: 1 } : {}) } });
    return sal;
  };
  if (!Nube.isAdmin()) for (const x of tocan(abierta)) { cambiarLibreta(x); mias.push(x.peg); }
  else {
    const xs = libretasProfe().l.flatMap((l) => tocan(l).map((x) => ({ en: l.id, ...x })));
    if (xs.length) apuntarProfe(...xs);
    for (const x of xs) if (x.en === abierta.id) mias.push(x.peg);
  }
  return mias;
}
// La página solo se descarga al entrar en ella
let retosListos = null;
const cargarRetos = () => (typeof RN_BANCO !== 'undefined' ? Promise.resolve() : (retosListos ||= new Promise((ok, mal) => { const s = document.createElement('script'); s.src = `retos.js${VERSION_WEB}`; s.onload = ok; s.onerror = (e) => { retosListos = null; mal(e); }; document.head.append(s); })));
const verFiestaRetos = (op) => cargarRetos().then(() => rnFiesta(op)).catch((e) => { console.error(e); toast('No se ha podido abrir la fiesta. Comprueba la conexión a Internet.', true); });
function paginaRetos(id) {
  if (!navidadAbierta() && !Nube.isAdmin()) {
    marco({ titulo: 'Retos de Navidad', color: '#e03131' }); migas([['Retos de Navidad']]);
    $app.innerHTML = '<div class="vacio"><span>🏘️</span><p>El pueblo de los retos descansa. Vuelve el 1 de diciembre.</p><p><a class="boton principal" href="#/libreta">📒 Ver mi libreta</a></p></div>';
    return;
  }
  if (typeof RN_BANCO !== 'undefined') return paginaRetosNav(id);
  const aqui = location.hash;
  marco({ titulo: 'Retos de Navidad', color: '#e03131' }); migas([['Retos de Navidad']]);
  $app.innerHTML = '<p class="pista">⏳ Abriendo el pueblo de los retos…</p>';
  cargarRetos()
    .then(() => { if (location.hash === aqui) paginaRetosNav(id); })
    .catch(() => { if (location.hash === aqui) $app.innerHTML = '<div class="vacio"><span>📡</span><p>No se han podido abrir los retos. Comprueba la conexión a Internet.</p></div>'; });
}
const retosNavHechos = () => RETOS_NAV.filter((r) => tengo(r.id)).length;
const panelRetos = () => (fiestaDe()?.id !== 'navidad' ? '' : `<a class="sol-panel rn-panel" href="#/retos"><span class="sol-reloj" aria-hidden="true">🏘️</span><span><b>Retos de Navidad de 5.º</b><small>Enciende las casas del pueblo con lo que habéis dado en clase y gana diez pegatinas especiales. Quien lo supera todo tiene una gran sorpresa. ${retosNavHechos() ? `${Nube.isAdmin() ? 'Conseguidas' : 'Tienes'}: ${retosNavHechos()} de ${RETOS_NAV.length}.` : ''}</small></span><span class="boton principal">🎯 Jugar a los retos</span></a>`);
// La grande de la clase: sale arriba del todo, en todas las libretas del profe que la ponga. Es un dibujo (figuras/)
// ---------- España y Asturias en Navidad: salen en los sobres sorpresa, uno por cada reto superado (retos.js) ----------
const CROMOS = [
  ['arbol', '🎄', 'Árbol de Navidad'], ['noel', '🎅', 'Papá Noel en Barcelona'], ['sagrada', '⛪', 'La Sagrada Familia'], ['flamenca', '💃', 'Flamenca'],
  ['bola', '🔮', 'Bola de la plaza de España'], ['galleta', '🍪', 'Galleta con chaleco'], ['toro', '🐂', 'Toro navideño'], ['paella', '🥘', 'Paella'],
  ['calcetin', '🧦', 'Calcetín de Navidad'], ['corona', '👑', 'Corona real'], ['churros', '☕', 'Chocolate con churros'], ['farola', '🏮', 'Farola nevada'],
  ['as-arbol', '🎄', 'Árbol asturiano'], ['as-horreo', '🛖', 'El abuelo del hórreo'], ['as-catedral', '⛪', 'Catedral de Oviedo'], ['as-vaca', '🐮', 'Vaca asturiana'],
  ['as-casa', '🏡', 'Casa con corredor'], ['as-fabada', '🍲', 'Fabada'], ['as-bandera', '🏳️', 'Bandera de Asturias'], ['as-acebo', '🔔', 'Corona de acebo'],
  ['as-bola', '🔮', 'Bola de la catedral'], ['as-sidra', '🍎', 'Sidra y manzanas'], ['as-buho', '🦉', 'Búho asturiano'], ['as-cabrales', '🧀', 'Queso de Cabrales'],
].map(([id, e, n]) => ({ id: `cr-${id}`, e, n, c: '#ffe8cc', lazy: 1, as: id.startsWith('as-'), img: `figuras/cromos/${id}.webp`, como: 'Sale en los sobres sorpresa. Te llevas uno cada vez que terminas un reto de Navidad o aciertas el de una luz del árbol. Si lo haces perfecto, trae dos pegatinas.' }));
// Elige «n» pegatinas: primero las que faltan; con la colección completa, salen repetidas (rep)
const sobreProfe = () => Nube.isAdmin() && !ensayo;
function elegirSobre(n) {
  const ls = sobreProfe() ? libretasProfe().l : [libreta()], faltan = (p) => ls.filter((l) => !l.peg[p.id]).length;
  return CROMOS.map((p) => ({ p, k: faltan(p) + Math.random() * 0.9 })).sort((a, b) => b.k - a.k).slice(0, n).map(({ p, k }) => ({ ...p, rep: k < 1 }));
}
function guardarSobre(ps) { // el profe las pone en todas sus libretas
  const v = () => ({ f: diaFiesta() });
  if (!sobreProfe()) return ps.forEach((p) => { if (!tengo(p.id)) cambiarLibreta({ peg: p.id, v: v() }); });
  const xs = ps.flatMap((p) => libretasProfe().l.filter((l) => !l.peg[p.id]).map((l) => ({ en: l.id, peg: p.id, v: v() })));
  if (xs.length) apuntarProfe(...xs);
}
const GRANDES = [{ id: 'g-5a', e: '🥇', n: 'La mejor clase del mundo, 5.º A', c: '#ffd43b', img: 'figuras/clase-5a.webp', como: 'La da el profe a toda la clase.' }];
const grande = (l) => GRANDES.map((p) => (l.peg[p.id] || (Nube.isAdmin() && puedeCurso('5-primaria')) ? `<p class="peg-grande"><button type="button" data-peg="${p.id}" aria-label="${esc(p.n)}${l.peg[p.id] ? '' : ', sin poner'}">${dibPegatina(p, { falta: !l.peg[p.id] })}${l.peg[p.id] ? '' : '<span class="boton peque principal">🥇 Ponerla en todas las libretas</span>'}</button></p>` : '')).join('');
const TODAS_PEG = () => [...RETOS_ARBOL, ...LOGROS, ...DEL_PROFE, ...ESPECIALES, ...RETOS_NAV, ...CROMOS, LEYENDA, ...GRANDES];
const pegatina = (id) => TODAS_PEG().find((p) => p.id === id);

// ---------- Libretas guardadas (puede haber varias en el mismo ordenador) ----------
const valen = (d) => (d && Array.isArray(d.l) && d.l.length ? d : null);
const libretas = () => (Nube.isAdmin() ? libretasProfe() : valen(pref.get('libretas', null)) || { i: 0, l: [{ nombre: '', peg: {} }] });
const libreta = () => { if (ensayo) return ensayo.lib; const d = libretas(); return d.l[d.i] || d.l[0]; };
const tengo = (id) => !!libreta().peg[id];
const cuantas = () => Object.keys(libreta().peg).length;
const claveFallo = (id) => ensayo ? `ensayo-${ensayo.t0}-${id}` : `${Nube.isAdmin() ? `${yo()?.id}-clase` : libretas().i}-${id}`;
// Cambio de la libreta abierta: { peg, v } (v: la pegatina, o null para quitarla), { nombre } o { nueva: id, nombre }
function cambiarLibreta(x) {
  if (ensayo) return aplicar(ensayo.lib, x);
  if (Nube.isAdmin()) return apuntarProfe({ en: libreta().id, ...x });
  const d = libretas(); if (!d.l[d.i]) d.i = 0;
  aplicar(d.l[d.i], x);
  pref.set('libretas', d);
}
const aplicar = (l, x) => { if (x.peg) { if (x.v) l.peg[x.peg] = x.v; else delete l.peg[x.peg]; } if (x.nombre !== undefined) l.nombre = x.nombre; if (x.dib) l.dib = x.dib; };
function ganar(id, oro = false) { // true si es nueva
  if (tengo(id)) return false;
  cambiarLibreta({ peg: id, v: { f: diaFiesta(), ...(oro ? { oro: 1 } : {}) } });
  return true;
}

// ---------- Libretas del profe: en la sala de profes (repositorio privado), una lista por usuario ----------
// Se guardan en pegatinas/<id del profe>.json. En el dispositivo queda una copia (d) y los cambios sin enviar (cola),
// que se aplican sobre lo último guardado: así valen a la vez la pizarra de clase y el ordenador de casa.
const claveProfe = () => `pegatinas-${yo()?.id || 'x'}`;
// Cada profe puede tener varios grupos de libretas: pegatinas/<id>.json, <id>-2.json… hasta <id>-9.json. Los comparte con quien
// quiera («con»: ids de profes) y entonces todos trabajan sobre el mismo archivo. El robot vigilante solo deja escribir en un
// grupo a su dueño, a los profes de «con» y al profe principal. «usa» es el grupo que este profe tiene abierto.
const duenoPeg = () => locProfe().usa || yo()?.id || 'x';
const rutaPeg = (g) => `pegatinas/${g}.json`, rutaPegProfe = () => rutaPeg(duenoPeg());
const deQuienPeg = (g) => g.replace(/-[2-9]$/, '');
const puedoPeg = (g, d) => esJefe() || deQuienPeg(g) === yo()?.id || !!d?.con?.includes(yo()?.id);
const alumnosPeg = (d) => (d?.l || []).filter((l) => l.id !== 'clase').length;
let GRUPOS = { clave: '', todos: {}, profes: [] };
const nombreProfe = (id) => GRUPOS.profes.find((p) => p.id === id)?.nombre || 'otro profe';
const nombreGrupo = (g, d) => d?.nombre || (deQuienPeg(g) === yo()?.id ? (g === yo().id ? 'Mis libretas' : `Mis libretas ${g.slice(-1)}`) : `Las de ${nombreProfe(deQuienPeg(g))}`);
// Los grupos que puedo abrir: los míos y los que comparten conmigo (el profe principal, todos)
function misGrupos() {
  const r = Object.entries(GRUPOS.clave === claveProfe() ? GRUPOS.todos : {}).filter(([g, d]) => valen(d) && puedoPeg(g, d) && (deQuienPeg(g) === yo().id ? g !== yo().id || alumnosPeg(d) : alumnosPeg(d)));
  const hoy = duenoPeg(); if (!r.some(([g]) => g === hoy)) r.push([hoy, null]);
  return r.map(([g, d]) => [g, g === hoy ? libretasProfe() : d]).sort((a, b) => (deQuienPeg(b[0]) === yo().id) - (deQuienPeg(a[0]) === yo().id) || a[0].localeCompare(b[0]));
}
// Lee todos los grupos de la sala y decide cuál usa este profe
async function leerGrupos() {
  const clave = claveProfe(), mio = yo().id, [r, profes] = await Promise.all([run(() => Nube.sala.carpeta('pegatinas/')), Nube.profes().catch(() => GRUPOS.profes)]);
  if (!Nube.isAdmin() || claveProfe() !== clave) return null;
  const todos = Object.fromEntries(Object.entries(r).map(([p, d]) => [p.slice(10, -5), d]).filter(([g]) => /^[A-Za-z0-9_]+(-[2-9])?$/.test(g)));
  GRUPOS = { clave, todos, profes };
  const t = locProfe(); let usa = t.usa;
  if (usa && usa !== mio && deQuienPeg(usa) !== mio && !puedoPeg(usa, todos[usa])) { // ya no lo comparten conmigo
    usa = ''; toast('Esas libretas ya no se comparten contigo.', true);
    pref.set(clave, { usa }); ponEstado('');
  }
  if (usa && !todos[usa] && (!t.cola.length || deQuienPeg(usa) !== mio)) { usa = ''; pref.set(clave, {}); } // se han borrado
  // Si no tiene libretas propias y alguien las comparte con él, se abren esas sin que tenga que hacer nada
  if (!usa && !t.cola.length && !alumnosPeg(todos[mio]) && !locProfe().cola.length) {
    const con = Object.entries(todos).filter(([, d]) => valen(d) && alumnosPeg(d)), ya = todos[mio]?.usa;
    usa = (con.find(([g, d]) => g === ya && puedoPeg(g, d)) || con.find(([, d]) => d.con?.includes(mio)) || (esJefe() && con[0]) || [])[0];
    if (usa) pref.set(clave, { ...locProfe(), usa, d: null, sel: 'clase' });
  }
  return todos;
}
async function saberDueno() { if (GRUPOS.clave !== claveProfe()) await leerGrupos(); }
const LIB_CLASE = () => ({ l: [{ id: 'clase', nombre: 'mi clase', peg: {} }] });
// El árbol se hace en clase entre todos: en las libretas del profe, sus pegatinas están siempre en todas (también en las
// de los alumnos que se añadan después)
const delArbol = (id) => /^(a\d+|[eg]-\w+)$/.test(id) || id === 'l-arbol10' || id === 'l-arbol31';
function arbolParaTodos(d) {
  const comun = {};
  for (const l of d.l) for (const [id, v] of Object.entries(l.peg)) if (delArbol(id) && (!comun[id] || (v.oro && !comun[id].oro))) comun[id] = v;
  for (const l of d.l) for (const [id, v] of Object.entries(comun)) if (!l.peg[id]) l.peg[id] = { ...v };
  return d;
}
const conCola = (base, cola) => {
  const d = structuredClone(valen(base) || LIB_CLASE());
  for (const x of cola) {
    if (x.con) { d.con = x.con; continue; }
    if (x.grupo !== undefined) { d.nombre = x.grupo; continue; }
    if (x.clase) { d.clase = { ...d.clase, ...x.clase }; continue; }
    if (x.deseo) { if (!(d.deseos ||= []).some((w) => w.id === x.deseo.id)) d.deseos.push({ ...x.deseo }); continue; } // buzón de los deseos (deseos.js)
    if (x.quitarDeseo) { d.deseos = (d.deseos || []).filter((w) => w.id !== x.quitarDeseo); continue; }
    if (x.verDeseo || x.resp) continue; // de versiones antiguas
    if (x.quitar) { d.l = d.l.filter((y) => y.id !== x.en); continue; }
    if (x.repasar) continue; // solo para guardar lo que añade arbolParaTodos
    if (x.peg && delArbol(x.peg)) { for (const y of d.l) if (!x.v || !y.peg[x.peg]) aplicar(y, x); continue; }
    let l = d.l.find((y) => y.id === x.en);
    if (!l) { if (!x.nueva && x.en !== 'clase') continue; d.l.push(l = { id: x.en, nombre: 'mi clase', peg: {} }); }
    aplicar(l, x);
  }
  return arbolParaTodos(d);
};
const locProfe = () => ({ d: null, cola: [], sel: 'clase', ...pref.get(claveProfe(), {}) });
function libretasProfe() {
  const t = locProfe(), d = conCola(t.d, t.cola);
  return { ...d, i: Math.max(0, d.l.findIndex((l) => l.id === t.sel)) };
}
let pegHora = 0, pegVeces = 0, pegEstado = '', pegLeida = '', pegEspera = 0, pegEnviando = false;
const TXT_ESTADO = { '': 'Se guarda en la web con tu usuario.', leyendo: '⏳ Abriendo tus libretas…', guardando: '⏳ Guardando en la web…', ok: '☁️ Guardada en la web con tu usuario.', publicando: '📤 Enviando las libretas a la clase…', publicada: '✅ Guardada. La clase la verá en un par de minutos.', nopub: '☁️ Guardada con tu usuario, pero aún no se ha podido enviar a la clase.', mal: '⚠️ Guardada solo en este ordenador. Se enviará a la web cuando se pueda.' };
function ponEstado(e, motivo = '') { pegEstado = e; const $e = document.getElementById('lib-estado'); if ($e) $e.textContent = TXT_ESTADO[e] + (motivo ? ` (${motivo})` : ''); }
function apuntarProfe(...xs) {
  const t = locProfe();
  for (const x of xs) t.cola.push({ ...x, k: crypto.randomUUID().slice(0, 8) });
  if (xs.length === 1 && xs[0].nueva) t.sel = xs[0].en;
  pref.set(claveProfe(), t);
  ponEstado('guardando');
  clearTimeout(pegEspera); pegEspera = setTimeout(enviarPegProfe, 1500); // varias seguidas, en un solo guardado
}
async function enviarPegProfe() {
  if (!Nube.isAdmin() || pegEnviando) return;
  const clave = claveProfe();
  if (!locProfe().cola.length) return;
  pegEnviando = true;
  try { await saberDueno(); } catch (e) { pegEnviando = false; return ponEstado('mal', e.message); }
  const { cola } = locProfe(), g = duenoPeg();
  const hechas = new Set(cola.map((x) => x.k));
  let bien = false;
  try {
    const d = await run(() => guardarGrupo(g, cola));
    const t = { cola: [], ...pref.get(clave, {}) };
    pref.set(clave, { ...t, d, cola: t.cola.filter((x) => !hechas.has(x.k)), pend: !!d.clase?.cod });
    bien = true; pegVeces++; GRUPOS.todos[g] = d; ponEstado('ok'); tocaPublicar();
  } catch (e) { ponEstado('mal', e.message); }
  pegEnviando = false;
  if (bien && Nube.isAdmin() && claveProfe() === clave && locProfe().cola.length) { ponEstado('guardando'); enviarPegProfe(); }
}
// Guarda cambios en un grupo, partiendo de lo último que haya en la sala
const guardarGrupo = (g, cola) => Nube.sala.cambiarJson(rutaPeg(g), { l: [] }, (b) => {
  if (!puedoPeg(g, b)) throw new Error('Estas libretas ya no se comparten contigo.');
  return conCola(b, cola);
}, 'Libreta de pegatinas');
// Al entrar en la libreta se lee lo último que haya en la web
async function leerPegProfe() {
  if (!Nube.isAdmin()) return;
  const clave = claveProfe();
  if (pegLeida === clave && (pegEnviando || locProfe().cola.length || Date.now() - pegHora < 60000)) return; // cada minuto se mira si el otro profe ha cambiado algo
  if (pegLeida !== clave) ponEstado('leyendo');
  pegLeida = clave; pegHora = Date.now();
  try {
    const veces = pegVeces, todos = await leerGrupos();
    if (!todos || !Nube.isAdmin() || claveProfe() !== clave) return;
    const d = todos[duenoPeg()];
    if (!pegEnviando && veces === pegVeces) pref.set(clave, { ...locProfe(), d: valen(d) }); // si se ha guardado algo mientras tanto, esto ya es viejo
    ponEstado(valen(d) ? 'ok' : '');
    if (valen(d) && !locProfe().cola.length && JSON.stringify(conCola(d, [])) !== JSON.stringify(d)) apuntarProfe({ repasar: 1 });
    else if (locProfe().cola.length) { ponEstado('guardando'); enviarPegProfe(); }
    else if (locProfe().pend) tocaPublicar(2000);
    refrescarLibreta(); marcarLucesHechas();
  } catch (e) { pegLeida = ''; ponEstado('mal', e.message); }
}
// Al salir no quedan en el ordenador los nombres de las libretas (salvo que falte algo por enviar)
function olvidarPegProfe() {
  if (yo() && !locProfe().cola.length) { if (locProfe().pend) pref.set(claveProfe(), { pend: true, usa: locProfe().usa }); else try { localStorage.removeItem('cole-' + claveProfe()); } catch { /* modo privado */ } }
  clearTimeout(pubEspera); pegLeida = ''; pegEstado = ''; GRUPOS = { clave: '', todos: {}, profes: [] };
  if (typeof DS !== 'undefined') { DS.otros = {}; DS.hora = 0; }
}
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
  if (ensayo) return;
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
      { name: 'peg', label: 'Pegatina', type: 'select', options: [...GRANDES, ...DEL_PROFE, ...LOGROS, ...RETOS_NAV, ...CROMOS, ...RETOS_ARBOL, ...ESPECIALES].map((p) => [p.id, `${p.e} ${p.n}`]) },
      { name: 'quien', label: 'Nombre', optional: true, placeholder: 'Vacío: toda la clase', help: 'El nombre de pila, igual que en su libreta. El nombre no se guarda ni se publica.' },
    ], validate: (v) => (v.quien && !nombreCod(v.quien) ? 'Escribe el nombre con letras.' : '') });
  if (!r) return;
  const p = pegatina(r.peg), c = codigoPeg(r.quien ? nombreCod(r.quien) : '*', p.id, diaFiesta());
  const otra = await dialogo({ title: `${p.e} ${p.n}`, html: `${dibPegatina(p)}<span class="peg-codigo">${c.slice(0, 3)}-${c.slice(3)}</span><small>Para ${r.quien ? esc(r.quien) : 'toda la clase'}. En la web: 5.º → Mi libreta de pegatinas → Tengo un código.</small>`, ok: 'Dar otra', cancel: 'Cerrar' });
  if (otra) darPegatina();
}

// ---------- Dibujo de una pegatina ----------
const FORMAS = ['bola', 'estrella', 'galleta', 'etiqueta', 'baston'];
const formaDe = (p) => p.forma || FORMAS[[...p.id].reduce((s, c) => s * 7 + c.charCodeAt(0), 3) % FORMAS.length];
const esNavidadPeg = () => fiestaActiva()?.id === 'navidad';
// Si el dibujo de una pegatina no llega (mala conexión), se vuelve a pedir hasta tres veces
document.addEventListener('error', (e) => {
  const i = e.target; if (i.tagName !== 'IMG' || !i.closest('.peg.con-img')) return;
  const n = +(i.dataset.vez || 0) + 1, u = i.getAttribute('src').split('?')[0]; if (n > 3) return;
  i.dataset.vez = n; setTimeout(() => { i.src = `${u}?r=${n}`; i.closest('.peg').style.setProperty('--m', `url(${u}?r=${n})`); }, n * 1200);
}, true);
function dibPegatina(p, { falta = false, oro = false, giro = 0 } = {}) {
  if (p.img) { const f = oro && p.oro ? p.oro : p.img; return `<span class="peg con-img${falta ? ' falta' : p.holo ? ' holo' : ''}" style="--g:${giro}deg${p.holo ? `;--m:url(${f})` : ''}"><img src="${f}" alt="${esc(p.n)}"${p.lazy ? ' loading="lazy"' : ''}></span>`; }
  const f = formaDe(p), nav = esNavidadPeg();
  const adorno = !nav ? '' : f === 'galleta' || f === 'baston' ? '<i class="peg-nieve"></i>' : f === 'bola' || f === 'etiqueta' ? '<i class="peg-acebo"></i>' : '';
  return `<span class="peg f-${f}${falta ? ' falta' : ''}${oro ? ' oro' : ''}${p.esp && !falta ? ' esp' : ''}" style="--p:${p.c};--g:${giro}deg"><span class="peg-fondo"></span>${f === 'bola' ? '<i class="peg-gancho"></i>' : ''}<span class="peg-dib">${p.e}</span>${adorno}<i class="peg-chispa"></i></span>`;
}
async function premio(p, oro = false) {
  confeti();
  const ver = await dialogo({ title: Nube.isAdmin() ? '¡Pegatina para toda la clase!' : '¡Pegatina nueva!', ok: Nube.isAdmin() ? '📒 Ver las libretas' : '📒 Ver mi libreta', cancel: 'Seguir', html: `<span class="peg-premio">${dibPegatina(p, { oro })}</span><b class="peg-nombre">${esc(p.n)}</b>${oro ? `<small>Es dorada porque ${Nube.isAdmin() ? 'habéis' : 'has'} acertado a la primera.</small>` : ''}` });
  if (ver && Nube.isAdmin()) location.hash = '#/clase';
  else if (ver) { if (location.hash === '#/libreta') paginaLibreta(); else location.hash = '#/libreta'; }
}

// ---------- Reto de una luz del árbol ----------
async function retoLuz(d, dia) {
  leerPegProfe();
  const r = RETOS_ARBOL[d - 1], ya = tengo(r.id), clave = `retos-fallos`, orden = r.o.map((t, i) => ({ t, bien: !i })).sort(() => Math.random() - 0.5);
  const t = fiestaActiva(), n = Math.floor(new Date(dia + 'T12:00Z') / 864e5), adiv = t && t.sorpresas[n % t.sorpresas.length];
  const extra = adiv ? `<details class="reto-adiv"><summary>🎁 Sorpresa de la luz</summary><span>${esc(adiv[0])}</span><details><summary>Ver la respuesta</summary>${esc(adiv[1])}</details></details>` : '';
  const espera = dialogo({ title: `💡 Luz ${d} · Reto de 5.º`, ok: 'Cerrar', sinCancelar: true, ancho: true,
    html: `<span class="reto-cab">${dibPegatina(r, { falta: !ya, oro: libreta().peg[r.id]?.oro })}<span>${ya ? `Ya tienes la pegatina «${esc(r.n)}».` : `${Nube.isAdmin() ? `Si acertáis, toda la clase gana la pegatina «${esc(r.n)}».` : `Acierta y ganas la pegatina «${esc(r.n)}».`} A la primera, sale dorada.`}</span></span>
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
    if (!ya && ganar(r.id, oro)) { if (Nube.isAdmin()) for (const g of LOGROS) if (delArbol(g.id) && g.va() >= g.meta) ganar(g.id); ganada = true; confeti(); document.getElementById('dlg-ok').textContent = 'Recoger la pegatina'; }
    document.getElementById('dlg-ok').focus();
  }));
  await espera;
  if (ganada) {
    marcarLucesHechas();
    const ps = elegirSobre(oro ? 2 : 1); if (!sobreProfe()) guardarSobre(ps);
    await cargarRetos().then(() => rnPack(ps)).catch((e) => console.error(e));
    await premio(r, oro);
  }
  mirarLogros(400);
}
// Las luces con el reto hecho llevan una marca
function marcarLucesHechas() {
  document.querySelectorAll('[data-nv-luz]').forEach((g) => g.classList.toggle('hecha', tengo(`a${g.dataset.nvLuz}`)));
  document.querySelectorAll('[data-nv-regalo]').forEach((g) => g.classList.toggle('abierto', !!g.dataset.p && tengo(g.dataset.p)));
  const $c = document.getElementById('arbol-peg'); if ($c) $c.textContent = `📒 Mi libreta (${cuantas()})`;
}

// ---------- Página ----------
async function ponerNombre() {
  if (Nube.isAdmin()) {
    const l = libreta(), r = await dialogo({ title: '✏️ Nombre y dibujo', ok: 'Guardar', fields: [{ name: 'n', label: 'Nombre', value: l.nombre, help: 'Solo el nombre de pila.' }, { name: 'd', label: 'Dibujo de la portada', type: 'select', value: dibLib(l), options: DIBS_LIB.map((e) => [e, e]) }] });
    if (r) { cambiarLibreta({ nombre: r.n.slice(0, 30), dib: r.d }); refrescarLibreta(); }
    return;
  }
  const r = await dialogo({ title: '✏️ ¿De quién es esta libreta?', html: 'Escribe tu nombre, sin apellidos. Solo se guarda en este dispositivo.', ok: 'Guardar', fields: [{ name: 'n', label: 'Nombre', value: libreta().nombre, placeholder: 'Tu nombre' }],
    validate: (v) => (nombreCod(v.n) ? '' : 'Escribe tu nombre con letras.') });
  if (r) { cambiarLibreta({ nombre: r.n.slice(0, 20) }); refrescarLibreta(); mirarLogros(300); }
}
async function otraLibreta() {
  const d = libretas();
  const r = await dialogo({ title: '📒 Cambiar de libreta', html: 'Si compartís el ordenador, cada uno puede tener la suya.', ok: 'Abrir',
    fields: [{ name: 'i', label: 'Libreta', type: 'select', value: String(d.i), options: [...d.l.map((l, i) => [String(i), `${l.nombre || 'Sin nombre'} (${Object.keys(l.peg).length})`]), ['nueva', '➕ Una libreta nueva']] }] });
  if (!r) return;
  if (r.i === 'nueva') { d.l.push({ nombre: '', peg: {} }); d.i = d.l.length - 1; } else d.i = +r.i;
  pref.set('libretas', d);
  refrescarLibreta();
  if (r.i === 'nueva') ponerNombre();
}
const refrescarLibreta = () => { if (location.hash === '#/libreta') paginaLibreta(); else if (location.hash === '#/clase' && Nube.isAdmin()) paginaClase(); };
const enlaceClase = () => (pref.get('clase-ver', null) || Nube.isAdmin() ? `<a class="repaso-enlace" href="#/clase" style="--c:#ff8787"><span class="emoji">🧑‍🤝‍🧑</span><span><strong>Las libretas de mi clase</strong><small>Las pegatinas que ha dado el profe a cada uno</small></span></a>` : '');
const enlaceLibreta = (cs) => enlaceClase() + (cs !== '5-primaria' ? '' : `<a class="repaso-enlace" href="#/libreta" style="--c:#f7c531"><span class="emoji">📒</span><span><strong>Mi libreta de pegatinas</strong><small>Gánalas con los retos, los juegos y los repasos</small></span><b>${cuantas()} de ${TODAS_PEG().filter((p) => navidadAbierta() || Nube.isAdmin() || tengo(p.id) || ![...RETOS_ARBOL, ...ESPECIALES, ...RETOS_NAV, ...CROMOS, LEYENDA].includes(p)).length - (logrosVisibles().length < LOGROS.length ? 1 : 0)}</b></a>`);
// Las hojas con todas las pegatinas de una libreta (conseguidas y por conseguir)
function hojasLibreta(l, { arbol = '' } = {}) {
  const hueco = (p, i) => { const t = l.peg[p.id]; return `<li><button type="button" data-peg="${p.id}" aria-label="${esc(p.n)}${t ? `, conseguida${t.oro ? ', dorada' : ''}` : ', sin conseguir'}">${dibPegatina(p, { falta: !t, oro: t?.oro, giro: ((i * 37) % 13) - 6 })}<small>${esc(p.n)}</small></button></li>`; };
  const hoja = (titulo, sub, ps) => `<section class="hoja"><h2>${titulo} <span>${ps.filter((p) => l.peg[p.id]).length} de ${ps.length}</span></h2><p>${sub}</p><ul>${ps.map(hueco).join('')}</ul></section>`;
  // Pasada la Navidad, de sus pegatinas solo quedan las que se ganaron
  const hojaNav = (titulo, sub, ps) => { if (Nube.isAdmin() || navidadAbierta()) return hoja(titulo, sub, ps); const g = ps.filter((p) => l.peg[p.id]); return g.length ? `<section class="hoja"><h2>${titulo} <span>${g.length}</span></h2><p>Recuerdos de la Navidad.</p><ul>${g.map(hueco).join('')}</ul></section>` : ''; };
  return `<div class="libreta${esNavidadPeg() ? ' navidad' : ''}">${leyendaHtml(l)}${grande(l)}${hoja('🏅 Las del profe', 'Las da el profe.', DEL_PROFE)}${hoja('🌟 Logros', 'Por las cosas que se consiguen en la web.', logrosVisibles())}${hojaNav('🎁 Especiales de Navidad', 'En los regalos del árbol (25 de diciembre y 6 de enero) y en las campanadas del 31.', ESPECIALES)}${hojaNav('🏘️ Retos de Navidad', 'Una por cada casa del pueblo. Si superas los nueve retos, hay una gran sorpresa. <a href="#/retos">Ir a los retos</a>', RETOS_NAV)}${hojaNav('🇪🇸 Navidad en España', 'Salen en los sobres sorpresa: uno por cada reto que termines. <a href="#/retos">Ir a los retos</a>', CROMOS.filter((p) => !p.as))}${hojaNav('⛰️ Navidad en Asturias', 'Salen en los sobres sorpresa: uno por cada reto que termines. <a href="#/retos">Ir a los retos</a>', CROMOS.filter((p) => p.as))}${hojaNav('🎄 Los retos del árbol', `Cada luz encendida tiene un reto. Si aciertas a la primera, la pegatina sale dorada.${arbol}`, RETOS_ARBOL)}</div>`;
}
function paginaLibreta() {
  const c = curso('5-primaria'), l = libreta(), clase = l.id === 'clase', profe = Nube.isAdmin(), lado = scrollY;
  marco({ titulo: 'Mi libreta de pegatinas', color: '#f7c531' });
  migas(profe ? [['Libretas de mi clase', '#/clase'], [l.nombre]] : [...(c ? [[nombreCurso(c), `#/${c.slug}`]] : []), ['Libreta de pegatinas']]);
  const arbol = typeof enNavidad === 'function' && enNavidad();
  $app.innerHTML = `<div class="libreta-cab">${profe ? '<a class="boton peque" href="#/clase">← Todas las libretas</a>' : ''}<h1>${profe ? dibLib(l) : '📒'} ${l.nombre ? `La libreta de ${esc(l.nombre)}` : 'Mi libreta de pegatinas'}</h1>${esNavidadPeg() ? '<p class="pista">🎄 Edición de Navidad</p>' : ''}<p class="acciones">
      ${profe ? '' : '<button class="boton peque principal" type="button" data-lib="codigo">🔑 Tengo un código</button>'}
      <button class="boton peque" type="button" data-lib="nombre">✏️ ${profe ? 'Nombre y dibujo' : l.nombre ? 'Cambiar el nombre' : 'Poner mi nombre'}</button>
      ${profe ? (clase ? '' : '<button class="boton peque peligro" type="button" data-lib="quitar">🗑️ Quitar libreta</button>') : '<button class="boton peque" type="button" data-lib="otra">📒 Cambiar de libreta</button><a class="boton peque" href="#/clase">🧑‍🤝‍🧑 Las de mi clase</a>'}
      ${profe ? '<button class="boton peque principal" type="button" data-lib="dar">🏅 Código para un alumno</button>' : ''}
      ${profe && libretaDeAqui().length ? '<button class="boton peque" type="button" data-lib="traer">📥 Traer la de este ordenador</button>' : ''}</p>
      ${profe ? '<p class="pista">Toca cualquier pegatina para ponerla o quitarla.</p><p class="pista" id="lib-estado" role="status"></p>' : ''}</div>
    ${hojasLibreta(l, { arbol: arbol ? ' <a href="#/" data-nv-arbol>Ir al árbol</a>' : '' })}
    <p class="pista libreta-pie">${profe ? 'Tus libretas se guardan con tu usuario: entra con tu contraseña en cualquier ordenador y las tendrás.' : 'La libreta se guarda en este dispositivo y en este navegador.'}</p>`;
  $app.querySelectorAll('[data-lib]').forEach((b) => (b.onclick = { codigo: pedirCodigo, nombre: ponerNombre, otra: otraLibreta, dar: darPegatina, traer: traerLibreta, quitar: quitarLibreta }[b.dataset.lib]));
  $app.querySelectorAll('[data-peg]').forEach((b) => (b.onclick = () => verPegatina(pegatina(b.dataset.peg))));
  if (profe) { ponEstado(pegEstado); leerPegProfe(); }
  if (paginaPintada === 'libreta') scrollTo(0, lado);
}
async function verPegatina(p, de = null) { // «de»: la libreta de un alumno, solo para mirar
  if (p.id === LEYENDA.id && (de || libreta()).peg[p.id]) {
    const l = de || libreta(), clase = l.id === 'clase', op = { nombre: clase ? '' : l.nombre, clase, oro: !!l.peg[p.id].oro };
    const r = await dialogo({ title: `👑 ${p.n}`, ok: '🎆 Ver la gran fiesta', cancel: 'Cerrar', html: `<span class="peg-premio">${dibPegatina(p, { oro: op.oro })}</span><span>${clase ? 'La clase ha' : l.nombre ? `${esc(l.nombre)} ha` : 'Has'} superado los nueve retos de Navidad. En la fiesta está el diploma.</span>` });
    if (r) verFiestaRetos(op);
    return;
  }
  const t = (de || libreta()).peg[p.id];
  if (!de && Nube.isAdmin()) {
    const r = await dialogo({ title: `${p.e} ${p.n}`, html: `${dibPegatina(p, { falta: !t, oro: t?.oro })}<span>${delArbol(p.id) ? `${p.img ? 'Es de toda la clase' : 'El árbol lo hacéis juntos'}: se ${t ? 'quita de' : 'pone en'} todas las libretas.` : t ? '¿Quitarla de esta libreta?' : `¿Ponerla en la libreta de ${esc(libreta().nombre || 'la clase')}?`}</span>`, ok: t ? 'Quitar' : 'Poner', danger: !!t, check: !delArbol(p.id) && libretasProfe().l.length > 1 ? (t ? 'Quitarla de todas mis libretas' : 'Ponerla en todas mis libretas') : '' });
    if (!r) return;
    if (r.check) { const n = enTodas([p.id], !t); toast(`${p.e} «${p.n}»: ${t ? 'quitada de' : 'puesta en'} ${n === 1 ? 'una libreta' : `${n} libretas`}.`); } else if (t) cambiarLibreta({ peg: p.id, v: null }); else ganar(p.id);
    return refrescarLibreta();
  }
  const va = !de && !t && p.va ? Math.min(p.meta, p.va()) : 0;
  await dialogo({ title: p.n, ok: 'Cerrar', sinCancelar: true, html: `<span class="peg-premio">${dibPegatina(p, { falta: !t, oro: t?.oro })}</span><span>${t ? `${de ? `${esc(de.nombre)} la tiene desde el` : 'La conseguiste el'} ${esc(fmtDia(t.f))}.${t.oro ? ' Es dorada: a la primera.' : ''}` : p.d ? `Se gana con el reto de la luz ${p.d} del árbol.` : esc(p.como)}</span>${!de && !t && p.meta > 1 ? `<small>Llevas ${va} de ${p.meta}.</small>` : ''}` });
}

// ---------- Las libretas de toda la clase ----------
// El profe crea una por alumno. La copia que ve la clase va en la web (pegatinas/<id del profe>.json) CIFRADA con el código
// de la clase: la web y su repositorio son públicos y los nombres de los niños no pueden quedar a la vista de cualquiera.
const DIBS_LIB = ['🦊', '🐼', '🦁', '🐸', '🐙', '🦄', '🐯', '🐧', '🐨', '🦉', '🐬', '🐢', '🐰', '🦋', '🐝', '🦕', '🐳', '🐻', '🐱', '🐶', '🦔', '🐞', '🦩', '🐿️', '🦖', '🦜', '🐴', '🐮', '🚀', '⚽', '🎨', '🎸', '🌈', '⭐'];
const COLS_LIB = ['#ff6b6b', '#4dabf7', '#51cf66', '#ffa94d', '#9775fa', '#f783ac', '#22b8cf', '#fcc419', '#20c997', '#748ffc'];
const dibLib = (l) => l.dib || (l.id === 'clase' ? '🌈' : '🦊');
const LETRAS_CLASE = () => [...crypto.getRandomValues(new Uint32Array(8))].map((n) => LETRAS_COD[n % LETRAS_COD.length]).join('');
const limpiaCod = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const verCod = (c) => `${c.slice(0, 4)}-${c.slice(4)}`;
const b64L = (b) => btoa(String.fromCharCode(...b)), unb64L = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function llaveClase(cod, salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(cod), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function cifrarClase(datos, cod) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600000;
  const b = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llaveClase(cod, salt, iter), new TextEncoder().encode(JSON.stringify(datos))));
  let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192));
  return { v: 1, iter, salt: b64L(salt), iv: b64L(iv), data: btoa(t) };
}
async function abrirClase(f, cod) {
  const k = await llaveClase(cod, unb64L(f.salt), f.iter);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64L(f.iv) }, k, unb64L(f.data))));
}
// Varias pegatinas seguidas salen en un solo envío
let pubEspera = 0, pubYendo = false;
function tocaPublicar(ms = 10000) { if (!locProfe().pend) return; clearTimeout(pubEspera); pubEspera = setTimeout(publicarClase, ms); }
// Lo que sale a la web, cifrado con el código
const paqueteClase = (d) => cifrarClase({ l: d.l.map(({ id, nombre, dib, peg }) => ({ id, nombre, dib, peg })) }, d.clase.cod);
// Publica uno o varios grupos: { grupo: datos }
async function sacarClase(gs) {
  const json = {};
  for (const [g, d] of Object.entries(gs)) {
    const f = await paqueteClase(d), mando = esJefe() || deQuienPeg(g) === yo().id;
    json[rutaPeg(g)] = { vacio: {}, fn: (a) => {
      if (mando) return d.con?.length ? { ...f, con: d.con } : f;
      // Un invitado no puede cambiar con quién se comparte: hasta que el dueño no lo haya publicado, se espera
      if (!a.con?.includes(yo().id)) throw Object.assign(new Error('Falta que lo publique su dueño.'), { espera: true });
      return { ...f, con: a.con };
    } };
  }
  await run(() => Nube.commit({ message: 'Pegatinas de la clase', json }));
}
async function publicarClase() {
  if (!Nube.isAdmin()) return;
  const clave = claveProfe(), t = locProfe(); let d = t.d;
  if (!d?.clase?.cod || t.cola.length) return; // si falta algo por guardar, se publica después
  if (pubYendo) return tocaPublicar(3000);
  pubYendo = true; ponEstado('publicando');
  try {
    // Se publica lo último de la sala: quizá el otro profe ha guardado algo hace un momento
    const g = duenoPeg(), ruta = rutaPeg(g), sala = await run(() => Nube.sala.json(ruta, { l: [] })), ult = valen(sala);
    if (!Nube.isAdmin() || claveProfe() !== clave) { pubYendo = false; return; }
    if (ult?.clase?.cod && JSON.stringify(locProfe().d) === JSON.stringify(d)) { d = ult; pref.set(clave, { ...locProfe(), d }); }
    await sacarClase({ [g]: d });
    const ahora = pref.get(clave, {});
    if (JSON.stringify(ahora.d) === JSON.stringify(d)) pref.set(clave, { ...ahora, pend: false });
    if (!locProfe().cola.length) ponEstado('publicada');
  } catch (e) { if (e.espera) { ponEstado('ok'); tocaPublicar(60000); } else ponEstado('nopub', e.message); }
  pubYendo = false;
}

async function crearClase() {
  const hay = libretasProfe(), lista = hay.l.length > 1 ? [] : pref.get('aula-listas', [])[0]?.alumnos || [];
  const nombres = (t) => t.split(/[\n;]/).map((x) => x.trim().replace(/\s+/g, ' ').slice(0, 24)).filter(Boolean);
  const r = await dialogo({ title: hay.l.length > 1 ? '➕ Añadir alumnos' : '🧑‍🤝‍🧑 Las libretas de mi clase', ok: 'Crear las libretas', html: 'Escribe un nombre en cada línea y saldrá una libreta para cada uno.',
    fields: [{ name: 'n', label: 'Alumnos', type: 'textarea', value: lista.join('\n'), placeholder: 'Ana\nBruno\nCarla', help: 'Solo el nombre de pila. Si hay dos iguales, añade una inicial: Lucía G. Los nombres solo los ve quien tenga el código de la clase.' }],
    validate: (v) => { const ns = nombres(v.n), rep = ns.find((n, i) => ns.findIndex((m) => norm(m) === norm(n)) !== i) || ns.find((n) => hay.l.some((l) => norm(l.nombre) === norm(n))); return !ns.length ? 'Escribe al menos un nombre.' : rep ? `«${rep}» está repetido. Añádele una inicial.` : ns.length + hay.l.length > 80 ? 'Como mucho, 80 libretas.' : ''; } });
  if (!r) return;
  const desde = hay.l.length - 1;
  apuntarProfe(...(hay.clase?.cod ? [] : [{ clase: { cod: LETRAS_CLASE() } }]), ...nombres(r.n).map((nombre, i) => { const id = crypto.randomUUID().slice(0, 8); return { en: id, nueva: id, nombre, dib: DIBS_LIB[(desde + i) % DIBS_LIB.length] }; }));
  refrescarLibreta(); confeti();
}
// ---------- Varios grupos de libretas y compartirlos ----------
async function abrirGrupo(g) {
  if (g === duenoPeg()) return true;
  if (locProfe().cola.length || pegEnviando || pubYendo) { toast('Espera un momento: se está guardando lo último.', true); return false; }
  if (locProfe().pend) { // antes de cambiar se publica lo que falte
    clearTimeout(pubEspera); toast('⏳ Publicando lo último…'); await publicarClase();
    if (pegEstado === 'nopub') { toast('No se ha podido publicar lo último. Prueba otra vez.', true); return false; }
  }
  clearTimeout(pubEspera);
  pref.set(claveProfe(), { usa: g, d: valen(GRUPOS.todos[g]) });
  pegLeida = ''; pegEstado = '';
  if (typeof DS !== 'undefined') { DS.otros = {}; DS.hora = 0; }
  if (location.hash === '#/clase') paginaClase();
  return true;
}
async function nuevoGrupo() {
  try { if (!(await run(leerGrupos))) return; } catch (e) { return toast(e.message, true); }
  const mio = yo().id, g = [mio, ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${mio}-${n}`)].find((x) => x !== duenoPeg() && !(x === mio ? alumnosPeg(GRUPOS.todos[x]) : valen(GRUPOS.todos[x])));
  if (!g) return toast('Ya tienes 9 grupos de libretas. Borra uno para crear otro.', true);
  const r = await dialogo({ title: '➕ Otras libretas', ok: 'Crear', html: 'Las que tienes ahora se quedan como están. Podrás pasar de unas a otras.', fields: [{ name: 'n', label: '¿De qué grupo son?', placeholder: 'Por ejemplo: 6.º B' }], validate: (v) => (v.n ? '' : 'Escribe un nombre.') });
  if (!r || !(await abrirGrupo(g))) return;
  apuntarProfe({ grupo: r.n.slice(0, 30) }, ...(libretasProfe().clase?.cod ? [] : [{ clase: { cod: LETRAS_CLASE() } }]));
  paginaClase(); crearClase();
}
async function nombrarGrupo() {
  const r = await dialogo({ title: '✏️ Nombre de las libretas', ok: 'Guardar', fields: [{ name: 'n', label: 'Nombre', value: libretasProfe().nombre || '', placeholder: 'Por ejemplo: 5.º A' }] });
  if (r) { apuntarProfe({ grupo: r.n.slice(0, 30) }); paginaClase(); }
}
async function compartirLibretas() {
  const g = duenoPeg(), d = libretasProfe(), suyo = deQuienPeg(g);
  let ps; try { ps = (await Nube.profes()).filter((p) => p.id !== suyo); } catch (e) { return toast(e.message, true); }
  if (!ps.length) return toast('Todavía no hay más profes en la web.', true);
  const con = d.con || [];
  const p = dialogo({ title: '🤝 Compartir estas libretas', ok: 'Guardar', html: 'Los profes que marques las verán y podrán cambiarlas, cada uno con su usuario. Todo lo que haga uno lo veréis los demás.',
    fields: [{ name: 'c', label: '¿Con quién?', type: 'checks', options: ps.map((x) => [x.id, x.nombre]) }], validate: () => '' });
  document.querySelectorAll('#dlg-fields [name=c]').forEach((x) => { x.checked = con.includes(x.value); });
  const r = await p;
  if (!r || (r.c.length === con.length && r.c.every((x) => con.includes(x)))) return;
  apuntarProfe(...(d.clase?.cod ? [] : [{ clase: { cod: LETRAS_CLASE() } }]), { con: r.c });
  toast(r.c.length ? `🤝 Compartidas con ${r.c.map((id) => ps.find((x) => x.id === id).nombre).join(', ')}.` : 'Ya no las compartes con nadie.');
  paginaClase();
}
async function borrarGrupo() {
  const g = duenoPeg(), d = libretasProfe(), n = alumnosPeg(d);
  if (locProfe().cola.length || pegEnviando || pubYendo) return toast('Espera un momento: se está guardando lo último.', true);
  if (!(await dialogo({ title: `🗑️ Borrar «${nombreGrupo(g, d)}»`, html: `Se ${n === 1 ? 'borra 1 libreta' : `borran ${n} libretas`} con todas sus pegatinas, también para los profes con los que las compartes. No se puede deshacer.`, ok: 'Borrar', danger: true }))) return;
  clearTimeout(pubEspera);
  try {
    // Primero lo publicado (422: todavía no estaba en la web) y después lo de la sala
    if (d.clase?.cod) await run(() => Nube.commit({ message: 'Pegatinas de la clase', remove: [rutaPeg(g)] })).catch((e) => { if (e.status !== 422) throw e; });
    await run(() => Nube.commit({ message: 'Libretas de pegatinas borradas', remove: [rutaPeg(g)], repo: Nube.config.sala }));
  } catch (e) { return toast(e.message, true); }
  delete GRUPOS.todos[g];
  pref.set(claveProfe(), {}); pegLeida = ''; pegEstado = '';
  toast('🗑️ Libretas borradas.'); paginaClase();
}
async function quitarLibreta() {
  const l = libreta(), n = Object.keys(l.peg).length;
  if (!(await dialogo({ title: `🗑️ Quitar la libreta de ${l.nombre}`, html: n ? `Se borran también sus ${n === 1 ? 'pegatinas (tiene 1)' : `${n} pegatinas`}.` : 'Está vacía.', ok: 'Quitar', danger: true }))) return;
  apuntarProfe({ en: l.id, quitar: true });
  pref.set(claveProfe(), { ...locProfe(), sel: 'clase' });
  location.hash = '#/clase';
}
// Pegatinas comunes: las mismas en todas las libretas del profe (la de toda la clase también)
function enTodas(ids, poner) {
  const xs = libretasProfe().l.flatMap((l) => ids.filter((id) => !!l.peg[id] !== poner).map((id) => ({ en: l.id, peg: id, v: poner ? { f: diaFiesta() } : null })));
  if (xs.length) apuntarProfe(...xs);
  return new Set(xs.map((x) => x.en)).size;
}
async function pegatinasComunes() {
  const total = libretasProfe().l.length;
  const r = await dialogo({ title: '🌟 Pegatinas para todas las libretas', ok: 'Hecho', ancho: true, html: `Marca las que quieras: salen en tus ${total} libretas. Quien ya la tenga se queda como está.`,
    fields: [{ name: 'q', label: '¿Qué quieres hacer?', type: 'select', options: [['poner', 'Ponerlas en todas las libretas'], ['quitar', 'Quitarlas de todas las libretas']] }, { name: 'p', label: 'Pegatinas', type: 'checks', options: [...GRANDES, ...DEL_PROFE, ...LOGROS, ...RETOS_NAV, ...CROMOS, ...RETOS_ARBOL, ...ESPECIALES].map((p) => [p.id, `${p.e} ${p.n}`]) }],
    validate: (v) => (v.p.length ? '' : 'Marca al menos una pegatina.') });
  if (!r) return;
  const poner = r.q === 'poner', n = enTodas(r.p, poner), que = r.p.length === 1 ? `«${pegatina(r.p[0]).n}»` : `${r.p.length} pegatinas`;
  if (!n) return toast(poner ? 'Ya las tenían todas.' : 'No las tenía nadie.');
  if (poner) completarRetos();
  refrescarLibreta(); if (poner) confeti();
  toast(poner ? `🌟 ${que} en ${n === 1 ? 'una libreta' : `${n} libretas`}.` : `${que}: fuera de ${n === 1 ? 'una libreta' : `${n} libretas`}.`);
}
async function darVarias() {
  const d = libretasProfe(), al = d.l.filter((l) => l.id !== 'clase');
  const r = await dialogo({ title: '🏅 Dar una pegatina', ok: 'Dar', ancho: true, check: 'A todos los alumnos',
    fields: [{ name: 'peg', label: 'Pegatina', type: 'select', options: [...DEL_PROFE, ...RETOS_NAV, ...CROMOS, ...LOGROS].filter((p) => !delArbol(p.id)).map((p) => [p.id, `${p.e} ${p.n}`]) }, { name: 'a', label: '¿A quién?', type: 'checks', options: al.map((l) => [l.id, `${dibLib(l)} ${l.nombre}`]) }],
    validate: (v) => (v.check || v.a.length ? '' : 'Marca al menos un alumno.') });
  if (!r) return;
  const p = pegatina(r.peg), para = al.filter((l) => (r.check || r.a.includes(l.id)) && !l.peg[p.id]);
  if (!para.length) return toast('Ya la tenían.');
  apuntarProfe(...para.map((l) => ({ en: l.id, peg: p.id, v: { f: diaFiesta() } })));
  completarRetos();
  refrescarLibreta(); confeti();
  toast(`${p.e} «${p.n}» para ${para.length === 1 ? para[0].nombre : `${para.length} alumnos`}.`);
}
const enlaceDeClase = (cod) => `${Nube.config.base}#/clase/${encodeURIComponent(duenoPeg())}.${cod}`;
async function ensenarCodigo() {
  if (!libretasProfe().clase?.cod) apuntarProfe({ clase: { cod: LETRAS_CLASE() } });
  const { clase } = libretasProfe(), url = enlaceDeClase(clase.cod);
  let qr = ''; try { qr = QR.svg(url); } catch { /* muy largo */ }
  const p = dialogo({ title: '🔑 Para que lo vea la clase', ok: 'Cerrar', cancel: '🔄 Cambiar el código', html: `<span class="qr">${qr}</span><span class="peg-codigo">${verCod(clase.cod)}</span><small>Con la cámara se abre solo. También pueden entrar en «Las de mi clase», elegir ${esc(deQuienPeg(duenoPeg()) === yo().id ? yo().nombre : nombreProfe(deQuienPeg(duenoPeg())))} y escribir el código. Dáselo solo a la clase y a sus familias: quien lo tenga ve los nombres y las pegatinas.</small><span class="enlace-copiar"><input readonly value="${esc(url)}" aria-label="Enlace"><button class="boton" type="button" id="copiar-clase">📋 Copiar</button></span>` });
  let cambiar = false;
  document.getElementById('copiar-clase').onclick = async (e) => { const $i = e.currentTarget.previousElementSibling; try { await navigator.clipboard.writeText(url); } catch { $i.select(); document.execCommand('copy'); } toast('📋 Enlace copiado.'); };
  document.getElementById('dlg-cancel').addEventListener('click', () => { cambiar = true; }, { once: true });
  await p;
  if (!cambiar) return;
  if (await dialogo({ title: '¿Cambiar el código?', html: 'El de ahora dejará de valer y tendrás que dar el nuevo a la clase.', ok: 'Cambiar' })) { apuntarProfe({ clase: { cod: LETRAS_CLASE() } }); ensenarCodigo(); }
}

// Portada de una libreta, con sus últimas pegatinas pegadas
function portadaLib(l, i, ver) {
  const ids = Object.entries(l.peg).sort((a, b) => String(b[1].f).localeCompare(String(a[1].f))).map(([id]) => pegatina(id)).filter(Boolean), n = ids.length, clase = l.id === 'clase';
  return `<li style="--c:${clase ? '#2b8a8a' : COLS_LIB[(i + COLS_LIB.length - 1) % COLS_LIB.length]};--g:${clase ? 0 : ((i * 29) % 5) - 2}deg;--i:${Math.min(i, 24)}"${clase ? ' class="de-todos"' : ''}><a class="cuad d${i % 4}" href="${ver ? `#/clase/${esc(l.id)}` : '#/libreta'}" data-lib-id="${esc(l.id)}" aria-label="Libreta de ${esc(l.nombre)}, ${n} pegatinas">
    <span class="cuad-hoja"></span><span class="cuad-tapa"><span class="cuad-dib">${dibLib(l)}</span><span class="cuad-nombre">${esc(clase && l.nombre === 'mi clase' ? 'Toda la clase' : l.nombre)}</span><span class="cuad-pegs">${ids.slice(0, clase ? 6 : 3).map((p, k) => dibPegatina(p, { giro: [-9, 7, -4, 10, -6, 5][k] })).join('') || '<em>¡A por la primera!</em>'}</span></span>
    <b class="cuad-n">${n}</b></a></li>`;
}
const tablero = (ls, ver) => `<div class="tablero${esNavidadPeg() ? ' navidad' : ''}"><div class="banderines" aria-hidden="true">${'<i></i>'.repeat(22)}</div><ul class="cuadernos">${ls.map((l, i) => portadaLib(l, i, ver)).join('')}</ul></div>`;
const sumaPegs = (ls) => { const n = ls.reduce((s, l) => s + Object.keys(l.peg).length, 0), meta = (Math.floor(n / 50) + 1) * 50; return `<div class="bote"><span>🏆 Entre todos tenéis <b>${n}</b> ${n === 1 ? 'pegatina' : 'pegatinas'}</span><div class="repaso-barra" role="img" aria-label="${n} de ${meta}"><i style="width:${(n / meta) * 100}%"></i></div><small>Próxima meta: ${meta}</small></div>`; };

let CLASE_VISTA = null; // lo que ve un alumno, ya abierto con el código
function paginaClase(que = '') {
  if (que.includes('.')) { // enlace o QR con el código
    const k = que.lastIndexOf('.');
    if (!Nube.isAdmin()) { pref.set('clase-ver', { id: que.slice(0, k), cod: limpiaCod(que.slice(k + 1)) }); CLASE_VISTA = null; }
    history.replaceState(null, '', '#/clase'); que = '';
  }
  if (!Nube.isAdmin()) return paginaClaseAlumno(que);
  const d = libretasProfe(), hay = d.l.length > 1, lado = scrollY, g = duenoPeg(), mando = esJefe() || deQuienPeg(g) === yo().id, grupos = misGrupos();
  const con = [deQuienPeg(g), ...(d.con || [])].filter((id) => id !== yo().id).map(nombreProfe);
  marco({ titulo: 'Las libretas de mi clase', color: '#f7c531' });
  migas([['Libretas de mi clase']]);
  const bot = (que, txt, cls = '') => `<button class="boton${cls}" type="button" data-cl="${que}">${txt}</button>`;
  $app.innerHTML = `<div class="libreta-cab"><h1>🏅 Las libretas de mi clase</h1>
      ${grupos.length > 1 ? `<p class="acciones" role="group" aria-label="Grupos de libretas">${grupos.map(([k, x]) => `<button type="button" class="chip${k === g ? ' on' : ''}" data-grupo="${esc(k)}" aria-pressed="${k === g}">${esc(nombreGrupo(k, x))} (${alumnosPeg(x)})</button>`).join('')}</p>` : ''}
      <p class="acciones">
      ${hay ? bot('dar', '🏅 Dar una pegatina', ' principal') + bot('todas', '🌟 Para todas las libretas') + bot('codigo', '🔑 Que lo vea la clase') : ''}
      ${bot('crear', hay ? '➕ Añadir alumnos' : '🧑‍🤝‍🧑 Crear las libretas de mi clase', hay ? '' : ' principal')}</p>
      <p class="acciones">${hay && mando ? bot('compartir', '🤝 Compartir', ' peque') : ''}${hay || g !== yo().id ? bot('nuevo', '➕ Crear otras libretas', ' peque') + bot('nombre', '✏️ Nombre', ' peque') : ''}${/-[2-9]$/.test(g) && mando ? bot('borrar', '🗑️ Borrar estas', ' peque peligro') : ''}</p>
      ${con.length ? `<p class="pista">🤝 Las compartes con <b>${con.map(esc).join(', ')}</b>: lo que hace uno lo veis todos.</p>` : ''}
      <p class="pista">${hay ? 'Toca una libreta para abrirla y ponerle pegatinas.' : 'Escribe los nombres de tus alumnos y cada uno tendrá la suya. Se guardan con tu usuario.'}</p><p class="pista" id="lib-estado" role="status"></p></div>
    ${hay ? sumaPegs(d.l) : ''}${grande(d.l[0])}${tablero(d.l, false)}`;
  $app.querySelectorAll('.peg-grande [data-peg]').forEach((b) => (b.onclick = () => verPegatina(pegatina(b.dataset.peg))));
  $app.querySelectorAll('[data-cl]').forEach((b) => (b.onclick = { dar: darVarias, todas: pegatinasComunes, codigo: ensenarCodigo, crear: crearClase, compartir: compartirLibretas, nuevo: nuevoGrupo, nombre: nombrarGrupo, borrar: borrarGrupo }[b.dataset.cl]));
  $app.querySelectorAll('[data-grupo]').forEach((b) => (b.onclick = () => abrirGrupo(b.dataset.grupo)));
  $app.querySelectorAll('[data-lib-id]').forEach((a) => a.addEventListener('click', () => pref.set(claveProfe(), { ...locProfe(), sel: a.dataset.libId })));
  ponEstado(pegEstado); leerPegProfe();
  if (paginaPintada === 'clase') scrollTo(0, lado);
}
async function paginaClaseAlumno(que) {
  const v = pref.get('clase-ver', null), aqui = location.hash;
  marco({ titulo: 'Las libretas de mi clase', color: '#f7c531' });
  migas([['Libretas de mi clase', ...(que ? ['#/clase'] : [])]]);
  if (!v) {
    $app.innerHTML = '<div class="libreta-cab clase-puerta"><span class="puerta-dib">🔐</span><h1>Las libretas de mi clase</h1><p>Escribe el código que os ha dado el profe. Solo hace falta la primera vez.</p><button class="boton principal" type="button" id="clase-entrar">🔑 Escribir el código</button></div>';
    document.getElementById('clase-entrar').onclick = entrarClase;
    return;
  }
  if (!CLASE_VISTA || !que) {
    if (!CLASE_VISTA) $app.innerHTML = '<p class="pista">⏳ Abriendo las libretas…</p>';
    let fallo = '';
    try { const f = await Nube.publico(`pegatinas/${encodeURIComponent(v.id)}.json`); try { CLASE_VISTA = await abrirClase(f, v.cod); } catch { CLASE_VISTA = null; fallo = 'Ese código no vale. Puede que el profe lo haya cambiado.'; } }
    catch (e) { if (!CLASE_VISTA) fallo = e.status === 404 ? 'El profe todavía no las ha publicado. Si acaba de hacerlo, espera un par de minutos y recarga la página.' : 'No se han podido abrir. Comprueba la conexión a Internet.'; }
    if (location.hash !== aqui || Nube.isAdmin()) return;
    if (fallo) {
      $app.innerHTML = `<div class="libreta-cab clase-puerta"><span class="puerta-dib">🤔</span><h1>Las libretas de mi clase</h1><p>${fallo}</p><button class="boton principal" type="button" id="clase-entrar">🔑 Escribir otro código</button></div>`;
      document.getElementById('clase-entrar').onclick = entrarClase;
      return;
    }
  }
  const ls = CLASE_VISTA.l, l = que && ls.find((x) => x.id === que);
  if (que && !l) return noEncontrado();
  if (l) {
    migas([['Libretas de mi clase', '#/clase'], [l.nombre]]);
    $app.innerHTML = `<div class="libreta-cab"><a class="boton peque" href="#/clase">← Todas las libretas</a><h1>${dibLib(l)} La libreta de ${esc(l.nombre)}</h1></div>${hojasLibreta(l)}`;
    $app.querySelectorAll('[data-peg]').forEach((b) => (b.onclick = () => verPegatina(pegatina(b.dataset.peg), l)));
    return;
  }
  $app.innerHTML = `<div class="libreta-cab"><h1>🏅 Las libretas de mi clase</h1><p class="pista">Busca la tuya y ábrela.</p></div>${sumaPegs(ls)}${grande(ls.find((x) => x.peg['g-5a']) || ls[0] || { peg: {} })}${tablero(ls, true)}<p class="pista libreta-pie"><button class="boton peque" type="button" id="clase-salir">🚪 Cambiar de clase</button></p>`;
  $app.querySelectorAll('.peg-grande [data-peg]').forEach((b) => (b.onclick = () => verPegatina(pegatina(b.dataset.peg), { ...ls[0], nombre: 'La clase' })));
  document.getElementById('clase-salir').onclick = () => { try { localStorage.removeItem('cole-clase-ver'); } catch { /* modo privado */ } CLASE_VISTA = null; paginaClase(); };
}
// Un profe puede tener varios grupos: el código dice cuál es. También vale si el niño elige a un profe que las comparte
async function buscarGrupo(id, cod, ps) {
  const baja = async (g) => { try { return [g, await Nube.publico(rutaPeg(g))]; } catch { return null; } };
  const suyos = await Promise.all([id, ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${id}-${n}`)].map(baja));
  for (const x of suyos) if (x) try { await abrirClase(x[1], cod); return x[0]; } catch { /* no es este */ }
  for (const x of await Promise.all(ps.filter((p) => p.id !== id).map((p) => baja(p.id)))) if (x) try { await abrirClase(x[1], cod); return x[0]; } catch { /* no es este */ }
  return id;
}
async function entrarClase() {
  let ps = []; try { ps = await Nube.profes(); } catch { /* sin conexión */ }
  if (!ps.length) return toast('No se ha podido leer la lista de profes. Comprueba la conexión.', true);
  const r = await dialogo({ title: '🔑 El código de mi clase', ok: 'Entrar', fields: [{ name: 'id', label: '¿Quién es tu profe?', type: 'select', options: ps.map((p) => [p.id, p.nombre]) }, { name: 'c', label: 'Código', placeholder: 'ABCD-EFGH' }], validate: (x) => (limpiaCod(x.c).length === 8 ? '' : 'El código tiene 8 letras y números.') });
  if (!r) return;
  const cod = limpiaCod(r.c); toast('🔑 Buscando las libretas…');
  pref.set('clase-ver', { id: await buscarGrupo(r.id, cod, ps), cod }); CLASE_VISTA = null;
  if (location.hash === '#/deseos') paginaDeseos(); else paginaClase();
}
