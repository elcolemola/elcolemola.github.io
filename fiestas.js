// fiestas.js — La web se decora sola según la fecha: Navidad, Carnaval, primavera, verano…
// Cada tema tiene sus fechas, lo que cae por el fondo, sus dibujos, una frase y una «sorpresa del día» (cambia cada día).
// Para ver otro día sin esperar: añade ?dia=2027-02-05 a la dirección de la web.
'use strict';
let ensayo = null; // un profe está viendo una escena de Navidad en otro día (final de este archivo): no se guarda nada
const diaFiesta = () => { if (ensayo) return ensayo.dia; const d = new URLSearchParams(location.search).get('dia'); return /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(new Date(d + 'T12:00')) ? d : hoy(); };
const sumaDias = (f, n) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
const faltan = (de, a) => Math.round((new Date(a + 'T12:00') - new Date(de + 'T12:00')) / 864e5);
function domingoPascua(a) { // cálculo de Butcher: Carnaval depende de él
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
  const p = i + m - 7 * n + 114;
  return `${a}-${String(Math.floor(p / 31)).padStart(2, '0')}-${String((p % 31) + 1).padStart(2, '0')}`;
}
// Año Nuevo chino: depende de la luna (fechas oficiales; al acabarse la lista, esa fiesta deja de salir)
const ANYO_CHINO = { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' };
const viernesMayo = (a) => { const d = new Date(`${a}-05-01T12:00`); return sumaDias(`${a}-05-01`, (12 - d.getDay()) % 7); }; // el primer viernes: Lletres Asturianes
const cuenta = (n, que) => (n === 1 ? `¡Mañana es ${que}!` : `Faltan ${n} días para ${que}`);

// De más concreto a más general: se usa el primero que coincide. Fechas «mes-día», las dos incluidas.
const FIESTAS = [
  { id: 'navidad', de: '12-01', a: '01-07', nombre: 'Navidad', cae: ['❄', '❅', '❆', '•'], nieve: true, guirnalda: 'luces', dibujos: ['🎄', '⛄', '🎁', '🔔', '⭐', '🦌'],
    frase(f) {
      const a = f.slice(0, 4), md = f.slice(5);
      if (md < '12-25' && md > '11') return ['🎄', cuenta(faltan(f, `${a}-12-25`), 'Navidad')];
      if (md === '12-25') return ['🎄', '¡Feliz Navidad!'];
      if (md === '12-31') return ['🍇', '¡Feliz Nochevieja!'];
      if (md > '12-25') return ['🎄', '¡Felices fiestas!'];
      if (md === '01-01') return ['🎉', `¡Feliz ${a}!`];
      if (md < '01-06') return ['👑', cuenta(faltan(f, `${a}-01-06`), 'el día de Reyes')];
      return md === '01-06' ? ['👑', '¡Feliz día de Reyes!'] : ['🎉', `¡Feliz ${a}!`];
    },
    sorpresas: [
      ['Soy blanco y frío, tengo nariz de zanahoria y si sale el sol me voy. ¿Quién soy?', 'El muñeco de nieve ⛄'],
      ['¿Cuántas puntas tiene casi siempre un copo de nieve?', 'Seis: el agua, al congelarse, forma figuras de seis lados ❄️'],
      ['Reparte 24 bombones entre 6 amigos. ¿Cuántos le tocan a cada uno?', '4 bombones: 24 : 6 = 4 🍫'],
      ['¿Cómo se dice «Feliz Navidad» en asturiano?', '«Bones Navidaes» 💙💛'],
      ['Me pones luces y bolas, no tengo pies ni voz, y debajo de mis ramas dejan más de un paquetón. ¿Quién soy?', 'El árbol de Navidad 🎄'],
      ['En Nochevieja tomamos 12 uvas. Si en casa sois 5, ¿cuántas uvas hacen falta?', '60 uvas: 12 × 5 = 60 🍇'],
      ['¿Cómo se dice «Navidad» en inglés?', 'Christmas 🎅'],
      ['Sin ser reloj doy la hora, sin ser pájaro estoy en lo alto, y cuando me muevo, canto: ¡tolón, tolón! ¿Quién soy?', 'La campana 🔔'],
      ['En diciembre empieza el invierno. ¿Qué tiene de especial ese día?', 'Es el día con menos horas de luz del año: el solsticio de invierno 🌙'],
      ['Reto: piensa tres palabras que rimen con «turrón». ¡Vale inventarse un villancico!', 'Por ejemplo: camión, ratón, canción… 🎶'],
      ['Una guirnalda repite rojo, verde, azul, rojo, verde, azul… ¿De qué color es la bombilla número 10?', 'Roja: los colores se repiten de 3 en 3, y la 10 empieza otra vuelta 💡'],
      ['Reto del día: di algo bonito a tres personas distintas.', 'Es el regalo más fácil de hacer, ¡y no hay que envolverlo! 💛'],
      ['Somos tres, venimos de Oriente y seguimos a una estrella. ¿Quiénes somos?', 'Los Reyes Magos: Melchor, Gaspar y Baltasar 👑'],
    ] },
  { id: 'paz', de: '01-27', a: '01-31', nombre: 'Día de la Paz', cae: ['🕊️', '🤍', '☮'], guirnalda: 'banderines', dibujos: ['🕊️', '🤝', '🌍', '💙', '🌈', '☮️'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-01-30`); return ['🕊️', n > 0 ? cuenta(n, 'el Día de la Paz') : n === 0 ? '¡Hoy es el Día de la Paz!' : 'La paz se hace cada día']; },
    sorpresas: [['¿A quién recordamos el 30 de enero, el Día de la Paz en la escuela?', 'A Mahatma Gandhi, que defendió sus ideas sin violencia 🕊️'], ['Reto: si hoy te enfadas, cuenta hasta 10 antes de hablar.', 'Hablar con calma es el primer paso para arreglarlo 🤝'], ['¿Cómo se dice «paz» en inglés?', 'Peace ☮️'], ['Reto: invita a jugar a alguien con quien no sueles jugar.', '¡Seguro que descubres algo nuevo! 🌈'], ['¿Qué animal es el símbolo de la paz?', 'La paloma blanca 🕊️']] },
  { id: 'carnaval', rango: (a) => [sumaDias(domingoPascua(a), -52), sumaDias(domingoPascua(a), -46)], nombre: 'Antroxu y Carnaval', cae: ['🎊', '🎉', '●', '■', '▲'], colores: true, dibujos: ['🎭', '🎉', '🤡', '🎺', '🥞', '🐟'],
    frase: (f) => { const n = faltan(f, domingoPascua(+f.slice(0, 4))); return n === 52 ? ['🎭', '¡Hoy es Xueves de Comadres! Empieza el Antroxu'] : n === 47 ? ['🥞', '¡Martes d’Antroxu!'] : n === 46 ? ['🐟', 'Hoy se entierra la sardina: adiós al Antroxu'] : ['🎭', '¡Es Antroxu, el Carnaval de Asturias!']; },
    sorpresas: [['Me pongo en la cara, pero no soy crema. Cuando me quitas, todos te reconocen. ¿Qué soy?', 'La careta 🎭'], ['¿Cómo se llama el Carnaval en asturiano?', 'Antroxu 🎉'], ['Con 3 gorros y 4 narices distintas, ¿cuántos disfraces puedes hacer?', '12: 3 × 4 = 12 🤡'], ['¿Qué dulces son típicos del Antroxu en Asturias?', 'Los frixuelos, entre otros 🥞'], ['Reto: imita a un animal sin hacer ruido. ¿Lo adivinan?', '¡Eso es hacer mimo! 🎭']] },
  { id: 'ciencia', de: '02-09', a: '02-11', nombre: 'Niña en la Ciencia', cae: ['⚛', '🧪', '🔭', '★'], colores: true, guirnalda: 'banderines', dibujos: ['🔬', '🚀', '🧪', '🔭', '🧲', '🪐'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-02-11`); return ['🔬', n > 0 ? cuenta(n, 'el Día de la Mujer y la Niña en la Ciencia') : '¡Hoy es el Día de la Mujer y la Niña en la Ciencia!']; },
    sorpresas: [['¿Qué científica ganó dos premios Nobel, uno de Física y otro de Química?', 'Marie Curie ⚛️'], ['¿Qué pesa más: un kilo de hierro o un kilo de plumas?', 'Pesan lo mismo: un kilo ⚖️'], ['¿Cuántos planetas tiene el sistema solar?', 'Ocho 🪐'], ['Reto: haz una pregunta que empiece por «¿Por qué…?».', 'Así empieza toda la ciencia 🔬']] },
  { id: 'chino', dia: (a) => ANYO_CHINO[a] && `${a}-${ANYO_CHINO[a]}`, rango: (a) => (ANYO_CHINO[a] ? [sumaDias(`${a}-${ANYO_CHINO[a]}`, -5), sumaDias(`${a}-${ANYO_CHINO[a]}`, 14)] : ['', '']), nombre: 'Año Nuevo chino', cae: ['🏮', '🧧', '✨', '🎆'], dibujos: ['🐉', '🏮', '🧧', '🥟', '🎆', '🥢'],
    frase: (f) => { const a = +f.slice(0, 4), n = faltan(f, `${a}-${ANYO_CHINO[a]}`); return ['🐉', n > 0 ? cuenta(n, 'el Año Nuevo chino') : n === 0 ? '¡Feliz Año Nuevo chino!' : n === -14 ? 'Hoy es la Fiesta de los Faroles' : 'En China siguen de fiesta por el Año Nuevo']; },
    sorpresas: [['¿Cuántos animales tiene el horóscopo chino?', 'Doce, uno para cada año 🐉'], ['¿Cómo se dice «hola» en chino?', '«Nǐ hǎo» (se lee «ni jao») 👋'], ['¿De qué color son los sobres con dinero que se regalan en el Año Nuevo chino?', 'Rojos, porque es el color de la buena suerte 🧧'], ['Si un dragón lo llevan 9 personas y cada una tiene 2 palos, ¿cuántos palos hay?', '18 palos: 9 × 2 = 18 🐲'], ['¿Qué construcción china mide miles de kilómetros?', 'La Gran Muralla 🧱'], ['Reto: come algo con palillos… ¡o con dos lápices limpios!', 'Con práctica sale 🥢']] },
  { id: 'mujer', de: '03-05', a: '03-08', nombre: 'Día de la Mujer', cae: ['💜', '♀', '✿'], guirnalda: 'banderines', dibujos: ['💜', '👩‍🚀', '👩‍🔬', '⚽', '👩‍🚒', '🎻'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-03-08`); return ['💜', n > 0 ? cuenta(n, 'el Día de la Mujer') : '¡Hoy es el Día de la Mujer!']; },
    sorpresas: [['¿Quién fue la primera mujer que viajó al espacio?', 'Valentina Tereshkova, en 1963 👩‍🚀'], ['¿Qué consiguió Clara Campoamor en 1931?', 'Que las mujeres pudieran votar en España 🗳️'], ['Reto: pregunta a una mujer de tu familia qué quería ser de pequeña.', 'Mañana lo cuentas en clase 💜'], ['¿Cuántos años pasaron de 1931 a 2027?', '96 años: 2027 − 1931 = 96']] },
  { id: 'pintos', rango: (a) => [domingoPascua(a), sumaDias(domingoPascua(a), 5)], dia: (a) => sumaDias(domingoPascua(a), 2), nombre: 'Güevos Pintos', cae: ['🥚', '🌼', '🐣', '🌸'], guirnalda: 'banderines', dibujos: ['🥚', '🐣', '🎨', '🌼', '🐇', '🖌️'],
    frase: (f) => { const n = faltan(f, sumaDias(domingoPascua(+f.slice(0, 4)), 2)); return ['🥚', n > 0 ? cuenta(n, 'los Güevos Pintos de Pola de Siero') : n === 0 ? '¡Hoy son los Güevos Pintos en Pola de Siero!' : 'Es tiempo de Güevos Pintos']; },
    sorpresas: [['Blanco por fuera, amarillo por dentro, y no soy un plátano. ¿Qué soy?', 'El huevo 🥚'], ['¿En qué villa asturiana se celebran los Güevos Pintos?', 'En Pola de Siero, el martes después de Pascua 🎨'], ['Con 4 docenas de huevos, ¿cuántos puedes pintar?', '48: 4 × 12 = 48 🖌️'], ['Reto: dibuja un huevo y decóralo con cosas de tu pueblo.', '¡Ya tienes tu güevu pintu! 🎨']] },
  { id: 'lletres', rango: (a) => { const v = viernesMayo(a); return [sumaDias(v, -4), v]; }, dia: (a) => viernesMayo(a), nombre: 'Lletres Asturianes', cae: ['ñ', 'x', 'ḥ', 'ḷḷ', '💙', '💛'], colores: true, guirnalda: 'asturias', dibujos: ['📖', '💙', '🖋️', '🐻', '⛰️', '💛'],
    frase: (f) => { const n = faltan(f, viernesMayo(+f.slice(0, 4))); return ['💙', n > 0 ? cuenta(n, 'el Día de les Lletres Asturianes') : '¡Feliz Día de les Lletres Asturianes!']; },
    sorpresas: [['¿Cómo se dice «niño» en asturiano?', 'Neñu, rapacín o guaje 💛'], ['¿Qué significa «fesoria»?', 'Azada 🌱'], ['¿Qué significa «prestar» en asturiano cuando dices «préstame muncho»?', 'Que te gusta mucho 💙'], ['¿Qué animal es el «esguil»?', 'La ardilla 🐿️'], ['Reto: aprende una palabra en asturiano y úsala hoy tres veces.', '¡Puxa! 💙']] },
  { id: 'ambiente', de: '06-02', a: '06-06', nombre: 'Medio Ambiente', cae: ['🌱', '🍃', '💧', '♻'], guirnalda: 'banderines', dibujos: ['🌍', '♻️', '🌳', '💧', '🐝', '🚲'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-06-05`); return ['🌍', n > 0 ? cuenta(n, 'el Día del Medio Ambiente') : n === 0 ? '¡Hoy es el Día del Medio Ambiente!' : 'Cuidar el planeta es cosa de cada día']; },
    sorpresas: [['¿En qué contenedor van las latas y los envases de plástico?', 'En el amarillo 💛'], ['¿En qué contenedor va el papel?', 'En el azul 💙'], ['Un grifo que gotea pierde 30 litros al día. ¿Cuántos pierde en una semana?', '210 litros: 30 × 7 = 210 💧'], ['Reto: apaga hoy una luz que no haga falta.', '¡El planeta te da las gracias! 🌍'], ['¿Qué gas toman las plantas del aire y qué gas sueltan en la fotosíntesis?', 'Toman dióxido de carbono y sueltan oxígeno 🌳']] },
  { id: 'fin', de: '06-07', a: '06-30', nombre: 'Fin de curso', cae: ['🎓', '🎉', '⭐', '☀️', '🎈'], dibujos: ['🎓', '🎉', '🏖️', '🏆', '🎈', '📷'],
    frase: () => ['🎓', '¡Llega el fin de curso!'],
    sorpresas: [['¿Te acuerdas de lo primero que aprendiste este curso? Cuéntaselo a alguien.', '¡Mira cuánto has aprendido! 🏆'], ['Reto: da las gracias a un compañero que te haya ayudado este año.', 'Seguro que le alegras el día 💛'], ['Si las vacaciones duran 11 semanas, ¿cuántos días son?', '77 días: 11 × 7 = 77 ☀️'], ['Reto: elige el mejor momento del curso y dibújalo.', 'Guárdalo para cuando seas mayor 📷'], ['¿Qué día del año tiene más horas de luz en España?', 'El solsticio de verano, hacia el 21 de junio ☀️'], ['Me abres en septiembre y me cierras en junio, llevo libros y no soy una biblioteca. ¿Qué soy?', 'La mochila 🎒']] },
  { id: 'infancia', de: '11-18', a: '11-20', nombre: 'Día de la Infancia', cae: ['🪁', '🎈', '⭐', '💙'], guirnalda: 'banderines', dibujos: ['🪁', '🧸', '⚽', '📚', '🤗', '🎨'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-11-20`); return ['🪁', n > 0 ? cuenta(n, 'el Día de la Infancia') : '¡Hoy es el Día de la Infancia!']; },
    sorpresas: [['Di tres derechos que tienen todos los niños y niñas.', 'Por ejemplo: aprender, jugar y estar sanos 💙'], ['¿En qué año se aprobó la Convención sobre los Derechos del Niño: 1889 o 1989?', 'En 1989 📜'], ['Reto: juega hoy en el recreo con alguien de otra clase.', '¡Jugar también es un derecho! ⚽']] },
  { id: 'musica', de: '11-21', a: '11-23', nombre: 'Santa Cecilia', cae: ['♪', '♫', '♩', '♬'], colores: true, guirnalda: 'banderines', dibujos: ['🎵', '🎻', '🥁', '🎺', '🎹', '🎤'],
    frase: (f) => ['🎵', f.endsWith('22') ? '¡Feliz Santa Cecilia, día de la Música!' : f.endsWith('21') ? '¡Mañana es Santa Cecilia!' : 'La música sigue: ayer fue Santa Cecilia'],
    sorpresas: [['¿Cuántas líneas tiene un pentagrama?', 'Cinco 🎼'], ['¿Qué instrumento asturiano tiene fuelle y se sopla?', 'La gaita 💙'], ['Una negra vale 1 tiempo y una blanca, 2. ¿Cuántos tiempos suman 3 negras y 2 blancas?', '7 tiempos: 3 + 4 = 7 🎵']] },
  { id: 'libro', de: '04-20', a: '04-24', nombre: 'Día del Libro', cae: ['📖', '📚', 'A', 'b', 'C', 'ñ', '?'], colores: true, guirnalda: 'banderines', dibujos: ['📚', '🐉', '🌹', '🖋️', '🦄', '🔖'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-04-23`); return ['📚', n > 0 ? cuenta(n, 'el Día del Libro') : n === 0 ? '¡Feliz Día del Libro!' : '¿Qué estás leyendo?']; },
    sorpresas: [['Tengo hojas y no soy árbol, tengo lomo y no soy caballo. ¿Qué soy?', 'El libro 📖'], ['¿Quién escribió «Don Quijote de la Mancha»?', 'Miguel de Cervantes 🖋️'], ['Lees 15 páginas al día. ¿Cuántas lees en una semana?', '105 páginas: 15 × 7 = 105 📚'], ['Reto: inventa otro final para tu cuento favorito.', '¡Así empiezan muchos escritores! 🐉'], ['¿Cómo se llama quien hace los dibujos de un libro?', 'Ilustrador o ilustradora 🎨']] },
  { id: 'asturias', de: '09-07', a: '09-08', nombre: 'Día de Asturias', cae: ['💙', '💛', '🍏'], guirnalda: 'asturias', dibujos: ['⛰️', '🍏', '🐻', '🌊', '🐄', '💙'],
    frase: (f) => ['💙', f.endsWith('08') ? '¡Feliz Día de Asturias!' : '¡Mañana es el Día de Asturias!'],
    sorpresas: [['¿Cuál es la montaña más alta de Asturias?', 'Torrecerredo, con unos 2.650 metros ⛰️'], ['¿Cuántos concejos tiene Asturias?', '78 concejos 💙']] },
  { id: 'cole', de: '09-01', a: '09-20', nombre: 'La vuelta al cole', cae: ['✏️', '📐', '📏', '🖍️', '📎'], guirnalda: 'banderines', dibujos: ['🎒', '✏️', '🚌', '📓', '🖍️', '🍎'],
    frase: () => ['🎒', '¡Bienvenidos al nuevo curso!'],
    sorpresas: [['Cuanto más escribo, más pequeño me hago. ¿Qué soy?', 'El lápiz ✏️'], ['Reto: aprende hoy el nombre de alguien nuevo.', '¡Y dile el tuyo! 👋'], ['Tienes 3 estuches con 12 pinturas cada uno. ¿Cuántas pinturas tienes?', '36 pinturas: 3 × 12 = 36 🖍️'], ['Borro lo que otros hacen y cada vez soy más chica. ¿Qué soy?', 'La goma de borrar'], ['Reto: escribe una cosa que quieras aprender este curso.', 'Guárdala y léela en junio 📓']] },
  { id: 'halloween', de: '10-25', a: '11-01', nombre: 'Halloween', cae: ['🦇', '🍂', '👻', '🕸️'], guirnalda: 'banderines', dibujos: ['🎃', '👻', '🦇', '🕷️', '🌙', '🍬'],
    frase: (f) => { const n = faltan(f, `${f.slice(0, 4)}-10-31`); return ['🎃', n > 0 ? cuenta(n, 'Halloween') : n === 0 ? '¡Feliz Halloween!' : '¡Buuu! ¿Te has asustado?']; },
    sorpresas: [['Vuelo de noche, duermo cabeza abajo y no soy un pájaro. ¿Quién soy?', 'El murciélago, ¡que es un mamífero! 🦇'], ['¿Cuántas patas tienen 3 arañas?', '24 patas: 3 × 8 = 24 🕷️'], ['Soy naranja y redonda, y en Halloween me ponen ojos y boca. ¿Quién soy?', 'La calabaza 🎃'], ['¿Cuántos huesos tiene un esqueleto adulto: 106, 206 o 306?', '206 huesos 💀'], ['Reto: cuenta una historia de miedo… ¡con final gracioso!', '👻 ¡Buuu-enísima!']] },
  { id: 'amagüestu', de: '11-02', a: '11-15', nombre: 'El amagüestu', cae: ['🌰', '🍂', '🍁'], dibujos: ['🌰', '🍂', '🔥', '🍁', '🍏', '🐿️'],
    frase: () => ['🌰', 'Es tiempo de castañas: ¡amagüestu!'],
    sorpresas: [['Por fuera pincho, por dentro soy marrón, y asada en otoño te doy calor. ¿Qué soy?', 'La castaña 🌰'], ['¿Qué se bebe en el amagüestu con las castañas?', 'Sidra dulce: zumo de manzana recién hecho 🍏'], ['Con 50 castañas haces cucuruchos de 8. ¿Cuántos llenas y cuántas sobran?', '6 cucuruchos y sobran 2 🌰'], ['¿Cómo se llaman los árboles que pierden la hoja en otoño?', 'Árboles de hoja caduca 🍂']] },
  { id: 'otono', estacion: true, de: '09-21', a: '11-30', nombre: 'Otoño', cae: ['🍂', '🍁', '🍃'], dibujos: ['🍁', '🍄', '🐿️', '🍂', '🌰', '🦔'],
    frase: () => ['🍂', '¡Ya es otoño!'],
    sorpresas: [['Caigo del árbol y no me hago daño; crujo si me pisas al final del año. ¿Qué soy?', 'La hoja seca 🍂'], ['¿Por qué cambian de color las hojas en otoño?', 'Porque pierden la clorofila, que es lo que las hace verdes 🍁'], ['Una ardilla guarda 7 nueces cada día. ¿Cuántas tiene en 9 días?', '63 nueces: 7 × 9 = 63 🐿️'], ['Las setas, ¿son plantas?', 'No: son hongos, que forman su propio reino 🍄'], ['Reto: busca tres hojas de formas distintas camino de casa.', '¡Ya tienes el principio de un herbario! 🍃']] },
  { id: 'invierno', estacion: true, de: '01-08', a: '03-20', nombre: 'Invierno', cae: ['❄', '❅', '❆', '•'], nieve: true, dibujos: ['⛄', '❄️', '🧣', '🐧', '🧤', '☕'],
    frase: () => ['❄️', '¡Abrígate, que es invierno!'],
    sorpresas: [['Somos cinco hermanos y en invierno dormimos en la misma casa de lana. ¿Quiénes somos?', 'Los dedos, dentro del guante 🧤'], ['¿A qué temperatura se congela el agua?', 'A 0 °C ❄️'], ['¿Qué animal de Asturias pasa buena parte del invierno durmiendo en una cueva?', 'El oso pardo 🐻'], ['Si fuera hay 3 grados bajo cero y sube 5 grados, ¿qué temperatura hace?', '2 °C: de −3 a 2 🌡️'], ['¿Dónde viven los pingüinos: en el Polo Norte o en el hemisferio sur?', 'En el hemisferio sur 🐧']] },
  { id: 'primavera', estacion: true, de: '03-21', a: '06-30', nombre: 'Primavera', cae: ['🌸', '🌼', '🍃', '🦋'], dibujos: ['🌸', '🐝', '🌷', '🦋', '🌻', '🐞'],
    frase: () => ['🌸', '¡Ya es primavera!'],
    sorpresas: [['Voy de flor en flor, hago miel y llevo un traje de rayas. ¿Quién soy?', 'La abeja 🐝'], ['¿Cuántas patas tienen los insectos?', 'Seis 🐞'], ['Primero fui oruga y ahora tengo alas. ¿Quién soy?', 'La mariposa 🦋'], ['Un jardín tiene 8 filas de 9 tulipanes. ¿Cuántos tulipanes hay?', '72 tulipanes: 8 × 9 = 72 🌷'], ['¿Qué necesitan las plantas para fabricar su alimento?', 'Luz, agua, sales minerales y dióxido de carbono: es la fotosíntesis 🌱']] },
  { id: 'verano', estacion: true, de: '07-01', a: '08-31', nombre: 'Verano', cae: ['☀️', '🫧', '🐚', '🍉'], guirnalda: 'banderines', dibujos: ['☀️', '🏖️', '🍦', '🐬', '⛱️', '🍉'],
    frase: () => ['☀️', '¡Feliz verano!'],
    sorpresas: [['Verde por fuera, roja por dentro, con pepitas negras, en verano me encuentro. ¿Qué soy?', 'La sandía 🍉'], ['¿Qué mar baña las playas de Asturias?', 'El mar Cantábrico 🌊'], ['El delfín, ¿es un pez?', 'No: es un mamífero y sube a respirar 🐬'], ['Un helado cuesta 1,50 €. ¿Cuánto cuestan 4?', '6 €: 1,50 × 4 = 6 🍦'], ['Reto: lee hoy diez minutos a la sombra.', '¡Y no olvides la crema solar! 😎']] },
];
// [primer día, último día, el día grande] de una fiesta que empieza en el año «a»
function fechasFiesta(t, a) {
  const [x, y] = t.rango ? t.rango(a) : [`${a}-${t.de}`, `${t.de <= t.a ? a : a + 1}-${t.a}`];
  const dia = t.dia?.(a) || (GRANDES_DIAS[t.id] ? `${a}-${GRANDES_DIAS[t.id]}` : t.id === 'carnaval' ? sumaDias(x, 3) : x);
  return [x, y, dia];
}
const GRANDES_DIAS = { paz: '01-30', ciencia: '02-11', mujer: '03-08', libro: '04-23', ambiente: '06-05', asturias: '09-08', halloween: '10-31', infancia: '11-20', musica: '11-22', fin: '06-21' };
function fiestaDe(f = diaFiesta()) {
  const md = f.slice(5), a = +f.slice(0, 4);
  return FIESTAS.find((t) => t.dia?.(a) === f) || FIESTAS.find((t) => { // su día grande manda sobre las demás
    if (t.rango) { const [x, y] = t.rango(a); return f >= x && f <= y; }
    return t.de <= t.a ? md >= t.de && md <= t.a : md >= t.de || md <= t.a; // Navidad cruza el año
  });
}
// Pasado el 7 de enero, lo de Navidad (retos, cartas, materiales) solo lo ven los profes, en «Navidad y fiestas» (epocas.js)
const navidadAbierta = () => fiestaDe()?.id === 'navidad';
const deNavidad = (m) => /\bnavid|villancic|\bbelen(es)?\b|reyes magos|papa noel/.test(norm(`${m.titulo || ''} ${m.grupo || ''}`));
const fiestaActiva = () => (ensayo ? fiestaDe() : pref.get('decorado', true) ? fiestaDe() : null);

// ---------- Decorado ----------
// El árbol, los personajes y las escenas de Navidad van aparte (navidad.js) y solo se descargan en Navidad
let navidadLista = null;
const VERSION_WEB = new URL(document.currentScript.src).search; // la misma que en index.html
function prepararFiesta() {
  return fiestaDe()?.id === 'navidad' ? cargarNavidad() : Promise.resolve();
}
function cargarNavidad() {
  return (navidadLista ||= Promise.all(['navidad.js', 'deseos.js'].map((f) => new Promise((ok) => { setTimeout(ok, 5000); const s = document.createElement('script'); s.src = `${f}${VERSION_WEB}`; s.onload = s.onerror = ok; document.head.append(s); }))));
}
const enNavidad = () => fiestaActiva()?.id === 'navidad' && typeof nvArbol !== 'undefined' && typeof nvNieve !== 'undefined' && typeof NV_FIGURAS !== 'undefined';
const GORRO = '<svg class="gorro" viewBox="0 0 100 80" aria-hidden="true"><path d="M12 62C16 26 42 4 78 18c8 3 12 10 12 22-10-8-16-8-20-4 4 8 6 16 6 26z" fill="#e03131" stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round"/><rect x="5" y="56" width="78" height="19" rx="9.5" fill="#fff" stroke="#1d1b2c" stroke-width="4"/><circle cx="90" cy="44" r="9" fill="#fff" stroke="#1d1b2c" stroke-width="4"/></svg>';
function aplicarFiesta() {
  if (typeof nvPararNieve !== 'undefined') nvPararNieve?.();
  document.querySelectorAll('.fiesta-cae, .guirnalda').forEach((x) => x.remove());
  const t = fiestaActiva();
  if (t) document.documentElement.dataset.fiesta = t.id; else delete document.documentElement.dataset.fiesta;
  if (!t) return;
  if (enNavidad()) { nvNieve(); nvGuirnalda(); return; }
  const colores = COLE.cursos.map((c) => colorOk(c.color, '#3b8fe6'));
  {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; // sin movimiento: repartido por el fondo
    const caja = document.createElement('div');
    caja.className = `fiesta-cae${t.nieve ? ' nieve' : ''}`;
    caja.setAttribute('aria-hidden', 'true');
    const n = innerWidth < 600 ? 14 : 26;
    caja.innerHTML = Array.from({ length: n }, (_, i) => {
      const s = 10 + Math.random() * 14;
      return `<i style="left:${((i + Math.random()) / n * 100).toFixed(1)}%;font-size:${s.toFixed(0)}px;animation-duration:${(26 - s * 0.6 + Math.random() * 6).toFixed(1)}s;animation-delay:-${(Math.random() * 30).toFixed(1)}s;--x:${(Math.random() * 120 - 60).toFixed(0)}px;--g:${(Math.random() * 360 - 180).toFixed(0)}deg${quieto ? `;top:${(Math.random() * 94).toFixed(0)}%` : ''}${t.colores ? `;color:${colores[i % colores.length]}` : ''}">${t.cae[i % t.cae.length]}</i>`;
    }).join('');
    document.body.prepend(caja);
  }
  if (t.guirnalda) {
    const g = document.createElement('div');
    g.className = `guirnalda ${t.guirnalda}`;
    g.setAttribute('aria-hidden', 'true');
    const cs = t.guirnalda === 'asturias' ? ['#1f6fb2', '#f7c531'] : colores;
    g.innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--k:${cs[i % cs.length]};--d:${(i % 5) * 0.35}s"></i>`).join('');
    document.querySelector('.arcoiris').after(g);
  }
}
// Trozos que usa la portada (cole.js)
// El buzón de los deseos (deseos.js) sigue abierto aunque en este dispositivo se quite el decorado
const hayBuzon = () => fiestaDe()?.id === 'navidad' && typeof paginaDeseos !== 'undefined';
const dsDesde = (f = diaFiesta()) => `${+f.slice(0, 4) - (f.slice(5, 7) === '12' ? 0 : 1)}-12-01`;
const arbolFiesta = () => (enNavidad() ? nvArbol() : '');
const dibujosFiesta = () => { const m = heroeFiguras(); if (m !== null) return m || ' '; const t = fiestaActiva(); return t && t.dibujos.map((d, i) => `<span class="garabato emo g${i + 1}" aria-hidden="true">${d}</span>`).join(''); };
const gorroFiesta = () => (fiestaActiva()?.id === 'navidad' ? GORRO : '');
function lineaFiesta() {
  const t = fiestaActiva();
  if (!t) return hayBuzon() ? panelDeseos() : '';
  const tira = typeof panelEpoca === 'undefined' ? '' : panelEpoca();
  const [ico, txt] = t.frase(diaFiesta());
  return `${tira}<p class="fiesta-linea"><span>${ico} ${esc(txt)}</span><button type="button" data-sorpresa>${t.id === 'navidad' ? '🎁' : '✨'} Sorpresa del día</button>${enNavidad() ? `<button type="button" class="nv-verde" data-nv-arbol>🎄 Ver el árbol</button>${nvEscenaDe() && nvEscenaDe() !== 'campanadas' ? `<button type="button" class="nv-rojo" data-nv-escena>${NV_ESC_BOTON[nvEscenaDe()]}</button>` : ''}` : ''}</p>${enNavidad() ? nvPanelSol() : ''}${hayBuzon() ? panelDeseos() : ''}`;
}
// ---------- Mis dibujos ----------
// Dibujos elegidos en este dispositivo (por ejemplo, la pantalla de clase). Nunca se suben: se guardan solo aquí.
const misDibujos = () => { const l = pref.get('mis-figuras', []); return Array.isArray(l) ? l.filter((x) => /^data:image\/(webp|png|jpeg);base64,/.test(x?.s)) : []; };
function guardarDibujos(l) {
  try { localStorage.setItem('cole-mis-figuras', JSON.stringify(l)); return true; } catch { toast('No caben más dibujos en este dispositivo. Quita alguno.', true); return false; }
}
// Quita el fondo liso (desde los bordes hacia dentro) y deja solo la figura. Si el fondo no es liso, no toca nada.
function quitarFondo(im, w, h) {
  const d = im.data, N = w * h, dist = (p, c) => Math.hypot(d[p * 4] - c[0], d[p * 4 + 1] - c[1], d[p * 4 + 2] - c[2]);
  const esq = [0, w - 1, N - w, N - 1];
  if (esq.some((p) => d[p * 4 + 3] < 200)) return; // ya viene recortada
  const c = [0, 1, 2].map((k) => esq.map((p) => d[p * 4 + k]).sort((a, b) => a - b)).map((v) => (v[1] + v[2]) / 2);
  if (esq.filter((p) => dist(p, c) < 60).length < 3) return;
  const fuera = new Uint8Array(N), cola = [];
  const mete = (p) => { if (!fuera[p] && dist(p, c) < 75) { fuera[p] = 1; cola.push(p); } };
  for (let x = 0; x < w; x++) { mete(x); mete(N - w + x); }
  for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
  const n = (p) => { const x = p % w, v = []; if (x) v.push(p - 1); if (x < w - 1) v.push(p + 1); if (p >= w) v.push(p - w); if (p < N - w) v.push(p + w); return v; };
  while (cola.length) n(cola.pop()).forEach(mete);
  if (fuera.reduce((a, b) => a + b, 0) > N * 0.97) return;
  for (let p = 0; p < N; p++) d[p * 4 + 3] = fuera[p] ? 0 : n(p).some((q) => fuera[q]) ? 110 : 255;
}
// Reduce el dibujo, lo recorta y, si hace falta, lo gira un cuarto de vuelta. «a»: cortado por la derecha, se asoma por el borde
function figura(img, giro = 0) {
  const e = Math.min(1, 480 / Math.max(img.width, img.height)), w = Math.round(img.width * e), h = Math.round(img.height * e), c = document.createElement('canvas');
  c.width = giro ? h : w; c.height = giro ? w : h;
  const x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height;
  if (giro) { x.translate(h, 0); x.rotate(Math.PI / 2); }
  x.drawImage(img, 0, 0, w, h);
  const im = x.getImageData(0, 0, W, H);
  quitarFondo(im, W, H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let p = 0; p < W * H; p++) if (im.data[p * 4 + 3] > 40) { const a = p % W, b = (p - a) / W; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  if (x1 < 0) throw new Error('vacía');
  let borde = 0;
  for (let b = y0; b <= y1; b++) if (im.data[(b * W + x1) * 4 + 3] > 40) borde++;
  const lisa = [x0 + y0 * W, x1 + y0 * W, x0 + y1 * W, x1 + y1 * W].every((p) => im.data[p * 4 + 3] > 200); // foto entera, sin recortar
  c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
  x.putImageData(im, -x0, -y0);
  return { r: c.width / c.height, s: c.toDataURL('image/webp', 0.88), a: !lisa && borde > (y1 - y0) * 0.35 ? 1 : 0 };
}
// Cuatro figuras acompañan al título, dos a cada lado (t: 1). Se eligen solas, sin contar las muy altas ni la que se asoma,
// y se cambian en «Mis dibujos» con «⭐ Título».
const figurasDeHoy = () => { const l = misDibujos(); return l.length || !enNavidad() ? l : NV_FIGURAS; };
const delTitulo = () => figurasDeHoy().filter((f) => f.t && !f.a).slice(0, 4);
function elegirTitulo(l) {
  let n = l.filter((f) => f.t).length;
  l.forEach((f) => { if (f.t === undefined) { f.t = n < 4 && !f.a && f.r > 0.5 ? 1 : 0; n += f.t; } });
  return l;
}
async function prepararDibujos() { // figuras guardadas antes de que existiera el título
  const l = misDibujos();
  if (l.every((f) => f.t !== undefined)) return;
  for (const f of l) if (!f.r) { const im = new Image(); im.src = f.s; try { await im.decode(); f.r = im.width / im.height; } catch { f.r = 0; } }
  guardarDibujos(elegirTitulo(l));
}
// Reparte las figuras: cuatro junto al título y el resto, de una en una, por distintos sitios de la página.
// Mezcla las de este dispositivo con las de la fiesta; sin ninguna propia, en Navidad salen las de la web.
const miFigura = (f, cls = '') => `<button type="button" class="mi-figura ${cls}" data-mi-figura aria-label="Dibujo"><img src="${esc(f.s)}" alt=""></button>`;
function figurasPagina(enPortada = true) {
  const mias = figurasDeHoy(), nav = enNavidad();
  if (!mias.length && !nav) return null;
  const propia = (f) => (cls) => miFigura(f, cls), deNavidad = (k) => (cls) => nvBoton(k, cls);
  const asoma = mias.find((f) => f.a), t = enPortada ? delTitulo() : [];
  const titulo = t.length ? t.map(propia) : enPortada && nav ? NV_TITULO.map(deNavidad) : [];
  const resto = mias.filter((f) => f !== asoma && !t.some((x) => x.s === f.s)).map(propia), todas = [];
  const otras = nav ? (t.length || !enPortada ? [...NV_RESTO, ...NV_TITULO] : NV_RESTO).map(deNavidad) : (fiestaActiva()?.dibujos || []).map((d) => (cls) => `<span class="${cls} emo" aria-hidden="true">${d}</span>`);
  while (resto.length || otras.length) { if (resto.length) todas.push(resto.shift()); if (otras.length) todas.push(otras.shift()); }
  return { asoma, titulo, todas };
}
function tituloFiesta(h1) {
  const t = figurasPagina()?.titulo || [], mitad = Math.ceil(t.length / 2), lado = (l) => `<span class="lado">${l.map((x) => x('')).join('')}</span>`;
  return t.length ? `<div class="titulo-figuras">${lado(t.slice(0, mitad))}${h1}${lado(t.slice(mitad))}</div>` : h1;
}
const estrecha = () => matchMedia('(max-width: 900px)').matches; // ahí no hay sitio a los lados
const huecosHeroe = (f) => (f.titulo.length ? [3, 4] : [1, 4, 2, 3, 5, 6]).filter((n) => !(n === 6 && f.asoma));
function heroeFiguras() {
  const f = figurasPagina();
  return f && (estrecha() ? '' : huecosHeroe(f).map((n, i) => f.todas[i]?.(`garabato g${n}`) || '').join('')) + (f.asoma ? miFigura(f.asoma, 'asoma') : '');
}
function repartirFiguras(portada = false) { // las que no van en la cabecera: a los lados del árbol y sobre los títulos
  const f = figurasPagina(portada);
  if (!f) return;
  const quedan = portada && !estrecha() ? f.todas.slice(huecosHeroe(f).length) : f.todas;
  const hs = [...$app.querySelectorAll('h2.seccion')].filter((h) => !h.closest('#resultados, .tablon-cab, .fila-figuras'));
  const arbol = document.getElementById('arbol'), filas = hs.map(() => []);
  if (arbol && !estrecha()) ['izq', 'der'].forEach((l) => { const x = quedan.shift(); if (x) arbol.insertAdjacentHTML('beforeend', x(`lateral ${l}`)); });
  for (let v = 0; v < (estrecha() ? 1 : 2); v++) filas.forEach((l) => { const x = quedan.shift(); if (x) l.push(x); }); // una por sitio, y luego otra vuelta
  hs.forEach((h, i) => {
    if (!filas[i].length) return;
    const d = document.createElement('div');
    d.className = `fila-figuras p${i % 3}`;
    h.before(d);
    d.append(h);
    d.insertAdjacentHTML('beforeend', `<span class="figuras">${filas[i].map((x) => x('suelta')).join('')}</span>`);
  });
}
document.addEventListener('click', (e) => {
  e.target.closest('[data-mi-figura]')?.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-12deg) scale(1.15)' }, { transform: 'translateY(0) rotate(8deg)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
});
async function editarDibujos() {
  const p = dialogo({ title: '🖼️ Mis dibujos', ok: 'Listo', sinCancelar: true, html: 'Elige imágenes de este dispositivo: se les quita el fondo liso y las figuras se reparten por la página. Las cuatro con ⭐ van junto al título, dos a cada lado. <b>Solo se ven aquí</b>: no se publican en la web.<span id="md-lista" class="md-lista"></span><label class="boton md-elegir">➕ Elegir imágenes<input type="file" id="md-archivos" accept="image/*" multiple></label>' });
  const $l = document.getElementById('md-lista');
  const pintar = () => { $l.innerHTML = misDibujos().map((s, i) => `<span><img src="${esc(s.s)}" alt="Dibujo ${i + 1}"><button type="button" class="boton mini${s.t ? ' on' : ''}" data-t="${i}" aria-pressed="${!!s.t}" aria-label="Dibujo ${i + 1} junto al título">${s.t ? '⭐' : '☆'} Título</button><button type="button" class="boton mini" data-g="${i}" aria-label="Girar el dibujo ${i + 1}">🔄 Girar</button><button type="button" class="boton mini" data-q="${i}" aria-label="Quitar el dibujo ${i + 1}">🗑️ Quitar</button></span>`).join(''); };
  pintar();
  $l.onclick = async (e) => {
    const b = e.target.closest('button'), l = misDibujos();
    if (!b) return;
    if (b.dataset.q) l.splice(+b.dataset.q, 1);
    else if (b.dataset.t) {
      const f = l[+b.dataset.t];
      if (!f.t && l.filter((x) => x.t).length >= 4) { toast('Junto al título caben 4. Quita antes la estrella a otro.', true); return; }
      f.t = f.t ? 0 : 1; if (f.t) f.a = 0;
    } else { const im = new Image(); im.src = l[+b.dataset.g].s; await im.decode(); l[+b.dataset.g] = { ...figura(im, 1), t: l[+b.dataset.g].t }; }
    if (guardarDibujos(l)) pintar();
  };
  document.getElementById('md-archivos').onchange = async (e) => {
    const archivos = [...e.target.files];
    for (const a of archivos) {
      const l = misDibujos();
      if (l.length >= 12) { toast('Como mucho, 12 dibujos.', true); break; }
      try { if (!guardarDibujos(elegirTitulo([...l, figura(await createImageBitmap(a))]))) break; } catch { toast(`No se puede abrir «${a.name}».`, true); }
    }
    e.target.value = '';
    pintar();
  };
  await p;
  ruta();
}

async function abrirSorpresa(dia = diaFiesta()) {
  const t = fiestaActiva();
  if (!t) return;
  const n = Math.floor(new Date(dia + 'T12:00Z') / 864e5);
  const [p, r] = t.sorpresas[n % t.sorpresas.length];
  confeti();
  await dialogo({
    title: `${t.frase(dia)[0]} Sorpresa del ${dia === diaFiesta() ? 'día' : fmtDia(dia)}`,
    html: `<span class="sorpresa-p">${esc(p)}</span><details class="sorpresa-r"><summary>👀 ${p.startsWith('Reto') ? '¡Hecho!' : 'Ver la respuesta'}</summary>${esc(r)}</details>${dia === diaFiesta() ? '<small>Mañana habrá otra.</small>' : ''}`,
    ok: 'Cerrar', sinCancelar: true,
  });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-sorpresa]')) abrirSorpresa(); });

// ---------- Escenas de Navidad para los profes ----------
// El botón «🎬 Escenas» de la barra del profe enseña cualquier escena en cualquier fecha. Mientras dura, la web cree que es
// ese día (ensayo) y las pegatinas van a una libreta de mentira: no cambia nada de la clase.
const ESCENAS = [ // clave, dibujo, nombre, explicación, mes-día, hora (en segundos)
  ['carta', '🦉', 'La carta del búho', '21 y 22 de diciembre, la primera vez que se abre la web', '12-21', 36000],
  ['noel', '🎅', 'Llega Papá Noel', '25 de diciembre', '12-25', 36000],
  ['regalos-n', '🎁', 'Los regalos de Papá Noel', 'Desde el 25 de diciembre, en el árbol', '12-25', 36000],
  ['campanadas', '🕛', 'Las campanadas', '31 de diciembre a las 17:40', '12-31', 63560],
  ['fuegos', '🎆', 'Los fuegos artificiales', 'Después de las campanadas y el 1 de enero', '01-01', 36000],
  ['reyes', '👑', 'Los Reyes Magos', '6 de enero', '01-06', 36000],
  ['regalos-r', '🐪', 'Los regalos de los Reyes', '6 de enero, en el árbol', '01-06', 36000],
  ['retos', '🏘️', 'La gran fiesta de los retos', 'Al superar los nueve retos de 5.º', '12-25', 36000],
  ['encender', '🌟', 'Se enciende la estrella', 'La luz del 25, en el árbol', '12-25', 36000],
];
const enPortada = () => /^#?\/?$/.test(location.hash);
function elegirEscena() {
  dialogo({ title: '🎬 Escenas de Navidad', ok: 'Cerrar', sinCancelar: true, ancho: true,
    html: `<span class="escenas-txt">Puedes verlas cuando quieras. Es un ensayo: no se guarda nada ni se dan pegatinas.</span><span class="escenas">${ESCENAS.map(([k, e, n, t]) => `<button type="button" data-escena="${k}"><i aria-hidden="true">${e}</i><span><b>${n}</b><small>${t}</small></span></button>`).join('')}</span>` });
}
function ponerEnsayo(dia, seg, casa) {
  ensayo = { dia, seg, t0: performance.now(), casa, lib: { id: 'ensayo', nombre: '', peg: {} }, p: { 'luz-vista': dia, 'campanadas-vistas': dia } };
  if (typeof nvAntes !== 'undefined') nvAntes = null; // navidad.js puede no estar
  document.body.classList.add('ensayo');
}
function empezarEnsayo(dia, nombre, otra, seg = 36000) { // la portada, como si hoy fuera ese día
  ponerEnsayo(dia, seg, true);
  if (!enPortada()) location.hash = '#/';
  aplicarFiesta(); ruta();
  const $b = document.createElement('div');
  $b.className = 'ensayo-barra'; $b.setAttribute('role', 'status');
  $b.innerHTML = `<span>🎬 Ensayo: <b>${nombre}</b>. No se guarda nada.</span>${otra}<button type="button" class="boton peque principal" data-ensayo-fin>Terminar</button>`;
  document.body.append($b);
}
async function verEscena(k) {
  document.getElementById('dialog').close();
  if (k === 'retos') return verFiestaRetos({ ensayo: true, nombre: '', clase: true });
  if (k === 'carta') { await cargarNavidad(); return typeof nvCartaBuho === 'undefined' ? toast('No se ha podido cargar la carta. Revisa la conexión y recarga la página.', true) : nvCartaBuho({ forzar: true }); }
  await cargarNavidad();
  if (typeof nvPuertaDelSol === 'undefined') return toast('No se han podido cargar las escenas. Revisa la conexión y recarga la página.', true);
  if (ensayo) acabarEnsayo();
  const [, , nombre, , md, seg] = ESCENAS.find((x) => x[0] === k), h = new Date(), a = h.getFullYear() - (h.getMonth() === 0 ? 1 : 0), dia = `${md < '02' ? a + 1 : a}-${md}`;
  const casa = k.startsWith('regalos') || k === 'encender';
  if (casa) empezarEnsayo(dia, nombre, '<button type="button" class="boton peque" data-escenas>Ver otra</button>', seg);
  else { ponerEnsayo(dia, seg, false); return k === 'campanadas' ? nvPuertaDelSol() : nvEscena(k); }
  setTimeout(() => { document.querySelector('.nv-marco')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (k === 'encender') setTimeout(() => ensayo && nvEncender(25, true), 900); }, 450);
}
function acabarEnsayo() {
  if (!ensayo) return;
  ensayo = null;
  if (typeof nvAntes !== 'undefined') { nvAntes = null; nvApagarMagia?.(); }
  document.body.classList.remove('ensayo');
  document.querySelector('.ensayo-barra')?.remove();
  aplicarFiesta();
  if (enPortada()) ruta();
}
document.addEventListener('nv-cerrada', () => { if (ensayo && !ensayo.casa) { acabarEnsayo(); setTimeout(() => { if (!ensayo && !document.querySelector('dialog[open]') && location.hash !== '#/fiestas') elegirEscena(); }, 50); } }); // al cerrar una escena, se vuelve a la lista
addEventListener('hashchange', () => { if (!enPortada()) acabarEnsayo(); });
document.addEventListener('click', (e) => {
  const k = e.target.closest('[data-escena]');
  if (k) verEscena(k.dataset.escena);
  else if (e.target.closest('[data-escenas]')) elegirEscena();
  else if (e.target.closest('[data-ensayo-fin]')) acabarEnsayo();
});
