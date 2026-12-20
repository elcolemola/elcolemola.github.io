// retos.js — Los retos de Navidad de 5.º (#/retos): un pueblo con ocho casas, una por tema dado en clase. Cada reto superado
// enciende su casa y da una pegatina especial de la libreta (RETOS_NAV, en libreta.js). Se carga solo al entrar en la página.
// Las preguntas salen de los materiales publicados en la web. Nada de exámenes ni de unidades sin publicar.
'use strict';

// ---------- Dibujos para las preguntas ----------
const rnSvg = (d, alt, v = '0 0 200 150') => `<svg class="rn-fig" viewBox="${v}" role="img" aria-label="${alt}">${d}</svg>`;
const rnPolar = (r, g, x = 100, y = 75) => `${(x + r * Math.sin(g * Math.PI / 180)).toFixed(1)},${(y - r * Math.cos(g * Math.PI / 180)).toFixed(1)}`;
const rnEstrella = () => rnSvg(`<polygon points="${Array.from({ length: 10 }, (_, i) => rnPolar(i % 2 ? 26 : 66, i * 36)).join(' ')}" fill="#ffd43b" stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round"/>`, 'Una estrella regular de cinco puntas');
const rnCopo = () => rnSvg(Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 100 75)"><path d="M100 75V10M100 32l-14-12M100 32l14-12M100 50l-11-9M100 50l11-9" fill="none" stroke="#3b8fe6" stroke-width="5" stroke-linecap="round"/></g>`).join(''), 'Un copo de nieve con seis brazos iguales');
const rnRecta = (y, alt) => rnSvg(`<circle cx="100" cy="75" r="45" fill="#ff8787" stroke="#1d1b2c" stroke-width="4"/><circle cx="100" cy="75" r="3.5" fill="#1d1b2c"/><path d="M15 ${y}H185" stroke="#2f9e44" stroke-width="5" stroke-linecap="round"/>`, alt);

// ---------- Braille ----------
const RN_BR = { a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245', k: '13', l: '123', m: '134', n: '1345', ñ: '12456', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345', u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356' };
const rnCelda = (l) => `<i class="rn-celda">${[1, 4, 2, 5, 3, 6].map((n) => `<u${RN_BR[l].includes(n) ? ' class="on"' : ''}></u>`).join('')}</i>`;
const rnPalabra = (p) => `<span class="rn-braille" role="img" aria-label="Una palabra de ${p.length} letras en braille">${[...p].map(rnCelda).join('')}</span>`;
const rnAlfabeto = () => `<details class="rn-alf"><summary>🔎 Ver el alfabeto braille</summary><span>${Object.keys(RN_BR).map((l) => `<b>${rnCelda(l)}${l}</b>`).join('')}</span></details>`;

// ---------- Las preguntas ----------
// q: elegir (la primera es la buena) · v: verdadero o falso · c: repartir en sacos [cosa, nº de saco] · o: ordenar (ya en orden)
// u: hacer parejas · t: tocar palabras (las buenas, entre *) · b: escribir una letra en braille · x: la explicación
const RN_BANCO = {
  'r-mates': [
    { t: 'q', p: 'Un adorno triangular tiene dos lados de 5 cm y uno de 8 cm. ¿Cómo es según sus lados?', o: ['Isósceles', 'Equilátero', 'Escaleno'], x: 'Dos lados iguales y uno distinto: isósceles.' },
    { t: 'q', p: 'Los ángulos de una servilleta doblada en triángulo miden 90°, 45° y 45°. ¿Cómo es según sus ángulos?', o: ['Rectángulo', 'Acutángulo', 'Obtusángulo'], x: 'Con un ángulo de 90° ya es rectángulo.' },
    { t: 'q', p: 'Tres ángulos de un cuadrilátero miden 90°, 90° y 110°. ¿Cuánto mide el cuarto?', o: ['70°', '80°', '90°', '110°'], x: 'Los cuatro suman 360°: 90 + 90 + 110 = 290, y 360 − 290 = 70.' },
    { t: 'q', p: 'Una bola de Navidad tiene 4 cm de radio. ¿Cuánto mide su diámetro?', o: ['8 cm', '2 cm', '4 cm', '16 cm'], x: 'El diámetro es el doble del radio: 2 × 4 = 8.' },
    { t: 'q', p: 'Una corona de acebo mide 30 cm de diámetro. ¿Cuánto mide su radio?', o: ['15 cm', '60 cm', '10 cm', '30 cm'], x: 'El radio es la mitad del diámetro: 30 : 2 = 15.' },
    { t: 'q', p: '¿Cuántos ejes de simetría tiene esta estrella?', s: rnEstrella, o: ['5', '1', '2', '10'], x: 'Uno por cada punta: pasa por la punta y por el hueco de enfrente.' },
    { t: 'q', p: '¿Cuántos ejes de simetría tiene este copo?', s: rnCopo, o: ['6', '3', '1', '12'], x: 'Tres pasan por los brazos y otros tres, por los huecos.' },
    { t: 'q', p: 'El hilo verde roza la bola en un solo punto. ¿Cómo es esa recta?', s: () => rnRecta(120, 'Una recta que toca la circunferencia en un punto'), o: ['Tangente', 'Secante', 'Exterior'], x: 'La tangente toca la circunferencia en un punto.' },
    { t: 'q', p: '¿Cómo es la recta verde respecto a la circunferencia?', s: () => rnRecta(55, 'Una recta que atraviesa la circunferencia'), o: ['Secante', 'Tangente', 'Exterior'], x: 'La corta en dos puntos: es secante.' },
    { t: 'q', p: 'Doblas un árbol de papel y las dos mitades coinciden. ¿Cómo se llama la línea del doblez?', o: ['Eje de simetría', 'Radio', 'Diámetro', 'Lado'], x: 'A cada lado del eje queda el reflejo del otro.' },
    { t: 'q', p: 'Tengo los cuatro lados iguales y ningún ángulo recto. ¿Quién soy?', o: ['El rombo', 'El cuadrado', 'El rectángulo', 'El trapecio'], x: 'El cuadrado también tiene los lados iguales, pero sus ángulos son rectos.' },
    { t: 'v', p: 'El círculo es la parte de dentro y la circunferencia, la línea que lo rodea.', v: 1, x: 'La circunferencia es como el aro; el círculo, como la tapa.' },
    { t: 'v', p: 'Un trapecio tiene dos pares de lados paralelos.', v: 0, x: 'Solo tiene un par. Con dos pares sería un paralelogramo.' },
    { t: 'v', p: 'Un triángulo puede tener dos ángulos rectos.', v: 0, x: 'Dos ángulos rectos ya suman 180° y no quedaría nada para el tercero.' },
    { t: 'c', p: '¿Es un paralelogramo?', b: ['Paralelogramo', 'No lo es'], i: [['Cuadrado', 0], ['Rombo', 0], ['Rectángulo', 0], ['Romboide', 0], ['Trapecio', 1], ['Trapezoide', 1]], x: 'Los paralelogramos tienen dos pares de lados paralelos.' },
    { t: 'c', p: '¿Cómo es la recta respecto a la circunferencia?', b: ['Exterior', 'Tangente', 'Secante'], i: [['No la toca', 0], ['La toca en un punto', 1], ['La corta en dos puntos', 2], ['Pasa por el centro', 2], ['Está más lejos del centro que el radio', 0]], x: 'Cuenta los puntos que comparten: ninguno, uno o dos.' },
    { t: 'u', p: 'Une cada triángulo con su pista', u: [['Acutángulo', 'Todos sus ángulos miden menos de 90°'], ['Rectángulo', 'Tiene un ángulo de 90°'], ['Obtusángulo', 'Tiene un ángulo de más de 90°'], ['Escaleno', 'Sus tres lados son distintos']], x: 'Los tres primeros nombres hablan de los ángulos. «Escaleno» habla de los lados.' },
    { t: 'o', p: 'Ordena de menos grados a más grados', i: ['Un ángulo agudo', 'Un ángulo recto', 'Un ángulo obtuso', 'Los tres ángulos de un triángulo juntos', 'Los cuatro ángulos de un cuadrilátero juntos'], x: 'Menos de 90°, 90°, más de 90°, 180° y 360°.' },
  ],
  'r-sentidos': [
    { t: 'c', p: '¿Con qué sentido lo notas?', b: ['Vista', 'Oído', 'Olfato', 'Gusto'], i: [['Las luces del árbol', 0], ['Un villancico', 1], ['El aroma de las castañas asadas', 2], ['Lo dulce del turrón', 3], ['Las campanas', 1], ['El brillo de una bola', 0]], x: 'Cada sentido tiene sus propios receptores.' },
    { t: 'q', p: 'Miras las luces del árbol. ¿En qué parte del ojo se forma la imagen?', o: ['En la retina', 'En la córnea', 'En el iris', 'En el cristalino'], x: 'El cristalino enfoca la luz y la imagen se forma en la retina.' },
    { t: 'q', p: 'Sales de noche y tus pupilas se hacen grandes. ¿Qué parte del ojo las cambia de tamaño?', o: ['El iris', 'La retina', 'El nervio óptico', 'La córnea'], x: 'El iris es la parte de color. Abre la pupila cuando hay poca luz.' },
    { t: 'q', p: '¿Dónde están los receptores que notan el sabor del mazapán?', o: ['En las papilas de la lengua', 'En los dientes', 'En los labios', 'En la nariz'], x: 'Las papilas son los bultitos que se ven en la lengua.' },
    { t: 'q', p: 'Te cae un copo en la mano. ¿Qué órgano lo nota, que además es el más grande del cuerpo?', o: ['La piel', 'El cerebro', 'La lengua', 'El corazón'], x: 'La piel te protege y está llena de receptores del tacto.' },
    { t: 'q', p: 'Tocas la bandeja caliente de las galletas y apartas la mano sin pensarlo. ¿Quién da la orden?', o: ['La médula espinal', 'El cerebelo', 'La piel', 'El tímpano'], x: 'Es un acto reflejo: la médula responde antes de que el cerebro se entere.' },
    { t: 'q', p: '¿Cómo se llaman las células que forman el tejido nervioso?', o: ['Neuronas', 'Papilas', 'Tendones', 'Retinas'], x: 'Tienes unas 86.000 millones y se pasan los mensajes unas a otras.' },
    { t: 'q', p: 'Hueles la cena y vas a la cocina. ¿Qué es el olor?', o: ['El estímulo', 'La respuesta', 'El receptor', 'El músculo'], x: 'Estímulo es lo que captan los sentidos. Ir a la cocina es la respuesta.' },
    { t: 'v', p: 'El picante es un sabor, como el dulce o el salado.', v: 0, x: 'Lo notan los receptores del dolor y del calor. Los sabores son dulce, salado, ácido, amargo y umami.' },
    { t: 'v', p: 'Solo la punta de la lengua nota lo dulce.', v: 0, x: 'Todas las zonas de la lengua notan todos los sabores.' },
    { t: 'v', p: 'El hueso más pequeño del cuerpo está dentro del oído.', v: 1, x: 'Es el estribo y mide unos 3 milímetros.' },
    { t: 'v', p: 'Tener hambre antes de la cena de Nochebuena es un estímulo interno.', v: 1, x: 'Viene de dentro de tu cuerpo, igual que la sed o el sueño.' },
    { t: 'o', p: 'Ordena el viaje de la luz dentro del ojo', i: ['Córnea', 'Pupila', 'Cristalino', 'Retina', 'Nervio óptico'], x: 'Entra por la córnea y la pupila, el cristalino la enfoca, la imagen se forma en la retina y el nervio óptico la lleva al cerebro.' },
    { t: 'o', p: 'Te lanzan una bola de nieve. Ordena lo que pasa', i: ['Tus ojos ven la bola', 'Un nervio lleva el mensaje', 'El cerebro decide apartarse', 'Otros nervios llevan la orden', 'Tus músculos se mueven'], x: 'Estímulo, mensaje, decisión, orden y respuesta.' },
    { t: 'u', p: 'Une cada parte del oído con su trabajo', u: [['Tímpano', 'Vibra cuando llega el sonido'], ['Huesecillos', 'Pasan la vibración hacia dentro'], ['Cóclea', 'Convierte la vibración en mensajes'], ['Canales semicirculares', 'Ayudan a mantener el equilibrio']], x: 'El sonido pasa por el tímpano, los huesecillos y la cóclea, en ese orden.' },
    { t: 'c', p: '¿A qué parte del sistema nervioso pertenece?', b: ['Central', 'Periférico'], i: [['Cerebro', 0], ['Nervios', 1], ['Cerebelo', 0], ['Médula espinal', 0], ['Ganglios', 1], ['Bulbo raquídeo', 0]], x: 'El central es el encéfalo y la médula. El periférico, los nervios y los ganglios.' },
  ],
  'r-huesos': [
    { t: 'c', p: '¿Cómo es la articulación?', b: ['Fija', 'Semimóvil', 'Móvil'], i: [['Los huesos del cráneo', 0], ['Las vértebras', 1], ['El codo', 2], ['La rodilla', 2], ['El hombro', 2]], x: 'Las fijas no se mueven, las semimóviles se mueven poco y las móviles, mucho.' },
    { t: 'c', p: '¿El movimiento es voluntario o involuntario?', b: ['Voluntario', 'Involuntario'], i: [['Abrir un regalo', 0], ['El latido del corazón', 1], ['Lanzar una bola de nieve', 0], ['Escribir la carta a los Reyes', 0], ['Apartar la mano del fuego', 1], ['Patinar sobre hielo', 0]], x: 'Los voluntarios los decides tú. Los otros ocurren solos.' },
    { t: 'c', p: '¿Qué forma tiene el músculo?', b: ['Largo', 'Anular', 'Plano'], i: [['Bíceps', 0], ['Orbicular de los labios', 1], ['Pectoral', 2], ['Cuádriceps', 0], ['Orbicular de los párpados', 1], ['Abdominales', 2]], x: 'Los anulares tienen forma de anillo y los planos, de lámina.' },
    { t: 'q', p: 'Doblas el brazo para levantar un regalo. ¿Qué músculo se pone duro?', o: ['El bíceps', 'El tríceps', 'El gemelo', 'El masetero'], x: 'El bíceps se contrae y dobla el brazo. Mientras, el tríceps se relaja.' },
    { t: 'q', p: 'Ahora estiras el brazo para colgar una bola. ¿Qué músculo se contrae?', o: ['El tríceps', 'El bíceps', 'El cuádriceps', 'El trapecio'], x: 'Bíceps y tríceps trabajan por turnos: cuando uno se encoge, el otro se relaja.' },
    { t: 'q', p: '¿Qué une los músculos a los huesos?', o: ['Los tendones', 'Los ligamentos', 'Los nervios', 'Las neuronas'], x: 'Los ligamentos unen un hueso con otro.' },
    { t: 'q', p: '¿Qué evita que los huesos rocen en las articulaciones?', o: ['El cartílago', 'El músculo', 'La piel', 'La médula espinal'], x: 'Cubre el final de los huesos y hace de almohadilla.' },
    { t: 'q', p: '¿Cuál es el tendón más grande del cuerpo?', o: ['El de Aquiles', 'El del bíceps', 'El del cuello', 'El de la mano'], x: 'Está en el talón y une el gemelo con el hueso.' },
    { t: 'q', p: '¿Cuántos músculos tienes, más o menos?', o: ['600', '60', '206', '6.000'], x: '206 son los huesos de una persona adulta.' },
    { t: 'q', p: '¿Qué huesos protegen el corazón y los pulmones?', o: ['Las costillas', 'Las falanges', 'La tibia y el peroné', 'El cráneo'], x: 'Forman una caja alrededor del pecho.' },
    { t: 'v', p: 'Los huesos están vivos.', v: 1, x: 'Crecen, se reparan si se rompen y dentro llevan la médula ósea, que fabrica la sangre.' },
    { t: 'v', p: 'Un músculo relajado está corto y duro.', v: 0, x: 'Así está cuando se contrae. Relajado, es largo y blando.' },
    { t: 'v', p: 'Los huesos planos, como los del cráneo, sirven para proteger.', v: 1, x: 'Los del cráneo protegen el cerebro.' },
    { t: 'u', p: 'Une cada músculo con su sitio', u: [['Cuádriceps', 'En el muslo'], ['Deltoides', 'En el hombro'], ['Masetero', 'En la mandíbula'], ['Gemelo', 'En la pantorrilla']], x: 'El masetero es el que usas para masticar el turrón duro.' },
    { t: 'o', p: 'Monta el esqueleto de arriba abajo', i: ['Cráneo', 'Clavícula', 'Pelvis', 'Fémur', 'Tibia'], x: 'La cabeza, el hombro, la cadera, el muslo y la pierna.' },
  ],
  'r-imperio': [
    { t: 'q', p: '¿Qué día llegó Colón a América?', o: ['El 12 de octubre de 1492', 'El 3 de agosto de 1492', 'El 25 de diciembre de 1492', 'El 12 de octubre de 1592'], x: 'El 3 de agosto fue el día en que salió de Palos de la Frontera.' },
    { t: 'q', p: '¿Con qué rey se decía que en el imperio nunca se ponía el sol?', o: ['Felipe II', 'Carlos II', 'Felipe V', 'Fernando VI'], x: 'Tenía tierras por todo el mundo, también las de Portugal.' },
    { t: 'q', p: '¿Qué invento permitió hacer muchos libros en poco tiempo?', o: ['La imprenta', 'La brújula', 'El telescopio', 'El astrolabio'], x: 'Antes había que copiar los libros a mano.' },
    { t: 'q', p: '¿Quién explicó que la Tierra gira alrededor del Sol?', o: ['Copérnico', 'Gutenberg', 'Pizarro', 'Américo Vespucio'], x: 'Hasta entonces se creía que todo giraba alrededor de la Tierra.' },
    { t: 'q', p: '¿En qué ciudad fijó Felipe II la capital?', o: ['En Madrid', 'En Toledo', 'En Sevilla', 'En Granada'], x: 'Hasta entonces la corte iba de una ciudad a otra.' },
    { t: 'q', p: '¿Quién gobernaba cada virreinato de América?', o: ['Un virrey, en nombre del rey', 'Un faraón', 'El alcalde de Madrid', 'El jefe de los aztecas'], x: 'Los primeros virreinatos fueron Nueva España y Perú.' },
    { t: 'v', p: 'Las islas Filipinas se llaman así por Felipe II.', v: 1, x: 'Están en Asia, en el océano Pacífico.' },
    { t: 'v', p: 'Colón supo enseguida que había llegado a un continente nuevo.', v: 0, x: 'Creía que estaba en Asia, cerca de Japón.' },
    { t: 'v', p: 'Los Reyes Católicos conquistaron Granada en 1492.', v: 1, x: 'El mismo año en que Colón llegó a América.' },
    { t: 'v', p: 'Cuba, Puerto Rico y Filipinas dejaron de ser españolas en 1898.', v: 1, x: 'Fue tras la guerra con Estados Unidos.' },
    { t: 'c', p: 'En la mesa de Nochebuena, ¿qué alimentos vinieron de América?', b: ['De América', 'Ya los había aquí'], i: [['El cacao del chocolate', 0], ['Las uvas', 1], ['La patata', 0], ['El tomate', 0], ['El trigo del pan', 1], ['El pavo', 0]], x: 'Antes de 1492 en España no se conocían el cacao, la patata, el tomate ni el pavo.' },
    { t: 'c', p: '¿Con qué conquistador va?', b: ['Hernán Cortés', 'Francisco Pizarro'], i: [['Imperio azteca', 0], ['Imperio inca', 1], ['Nueva España', 0], ['Perú', 1], ['Tenochtitlán', 0], ['Cuzco', 1]], x: 'Cortés conquistó el Imperio azteca, en México. Pizarro, el inca, en Perú.' },
    { t: 'c', p: '¿Tenían privilegios?', b: ['Privilegiados', 'No privilegiados'], i: [['Nobleza', 0], ['Campesinos', 1], ['Clero', 0], ['Artesanos', 1], ['Comerciantes', 1]], x: 'La nobleza y el clero casi no pagaban impuestos.' },
    { t: 'o', p: 'Ordena de lo más antiguo a lo más reciente', i: ['Isabel y Fernando unen sus reinos', 'Colón llega a América', 'Carlos I es rey', 'Felipe II hereda Portugal', 'Las colonias de América se independizan'], x: 'Del siglo XV, con los Reyes Católicos, al siglo XIX, con las independencias.' },
    { t: 'u', p: 'Une cada pueblo o rey con su ciudad', u: [['Aztecas', 'Tenochtitlán'], ['Incas', 'Cuzco'], ['Mayas', 'Chichén Itzá'], ['Felipe II', 'Madrid']], x: 'Tenochtitlán estaba donde hoy está Ciudad de México.' },
  ],
  'r-luces': [
    { t: 'q', p: '¿Por qué el XVIII es «el siglo de las luces»?', o: ['Porque la razón iluminaba el conocimiento', 'Porque se inventó la bombilla', 'Porque se pusieron luces de Navidad', 'Porque los días eran más largos'], x: 'Así lo veían los pensadores de la Ilustración.' },
    { t: 'q', p: '¿Qué dinastía empezó a reinar en España con Felipe V?', o: ['Los Borbones', 'Los Austrias', 'Los Reyes Católicos', 'Los Reyes Magos'], x: 'Felipe V ganó la guerra de Sucesión, que terminó en 1713.' },
    { t: 'q', p: '«Todo para el pueblo, pero sin el pueblo». ¿De qué se habla?', o: ['Del despotismo ilustrado', 'De la democracia', 'De la imprenta', 'Del Renacimiento'], x: 'Los reyes querían el progreso, pero mandaban ellos. En España, sobre todo Carlos III.' },
    { t: 'q', p: '¿Qué defendió Josefa Amar y Borbón?', o: ['El derecho de las mujeres a la educación', 'El poder absoluto del rey', 'La conquista de América', 'Cerrar las academias'], x: 'Fue una escritora de la Ilustración.' },
    { t: 'q', p: '¿Qué obra reunió los conocimientos de la época?', o: ['La Enciclopedia', 'El Quijote', 'Las Meninas', 'Los Decretos de Nueva Planta'], x: 'En ella se recogieron las ideas de la Ilustración.' },
    { t: 'q', p: '¿Quién pintó «Las Meninas»?', o: ['Velázquez', 'Murillo', 'Cervantes', 'Bernini'], x: 'En el cuadro sale él mismo pintando.' },
    { t: 'q', p: '¿Cómo se llama la época de gran esplendor del arte y la literatura en España?', o: ['El Siglo de Oro', 'La Edad de Piedra', 'El siglo de Plata', 'La guerra de Sucesión'], x: 'Es la época de Cervantes, Velázquez y Murillo.' },
    { t: 'v', p: 'Los ilustrados defendían que todas las personas nacen iguales.', v: 1, x: 'También pedían una constitución y separar los poderes.' },
    { t: 'v', p: 'Un rey absolutista rendía cuentas al pueblo.', v: 0, x: 'Tenía todos los poderes y no rendía cuentas a nadie.' },
    { t: 'v', p: 'Los Decretos de Nueva Planta quitaron sus leyes propias a Aragón, Cataluña, Valencia y Baleares.', v: 1, x: 'Felipe V quería un Estado centralizado, con las mismas leyes para todos.' },
    { t: 'c', p: '¿Renacimiento o Barroco?', b: ['Renacimiento', 'Barroco'], i: [['Leonardo da Vinci', 0], ['Bernini', 1], ['Equilibrio y simetría', 0], ['Mucha decoración', 1], ['Miguel Ángel', 0], ['Caravaggio', 1]], x: 'El Renacimiento busca la calma y la proporción. El Barroco, emocionar.' },
    { t: 'c', p: '¿A qué arte se dedicó?', b: ['Escultura', 'Pintura', 'Literatura'], i: [['Gregorio Fernández', 0], ['Velázquez', 1], ['Cervantes', 2], ['Murillo', 1], ['Martínez Montañés', 0], ['Zurbarán', 1]], x: 'Todos son del Siglo de Oro.' },
    { t: 'c', p: '¿Qué tipo de reforma de los Borbones es?', b: ['Política', 'Económica', 'Cultural'], i: [['Estado centralizado', 0], ['Manufacturas reales', 1], ['Reales Academias', 2], ['Carreteras y canales', 1], ['Observatorios', 2]], x: 'Las manufacturas reales eran fábricas del Estado.' },
    { t: 'o', p: 'Ordena lo que pasó', i: ['Muere Carlos II sin hijos', 'Empieza la guerra de Sucesión', 'Felipe V gana la guerra', 'Carlos III es rey'], x: 'Carlos II murió en 1700 y la guerra acabó en 1713.' },
    { t: 'u', p: 'Une cada nombre con lo suyo', u: [['Galileo', 'Vio los cráteres de la Luna'], ['Newton', 'La ley de la gravedad'], ['Leeuwenhoek', 'Vio seres microscópicos'], ['Cervantes', 'Don Quijote de la Mancha']], x: 'Galileo usó un telescopio y Leeuwenhoek, un microscopio.' },
  ],
  'r-lengua': [
    { t: 't', p: 'Toca los adjetivos', f: 'La nieve *blanca* cubre el tejado *viejo*.', x: 'Dicen cómo son la nieve y el tejado.' },
    { t: 't', p: 'Toca los sustantivos', f: 'Los *duendes* envuelven *regalos* en el *taller*.', x: 'Nombran personajes, cosas y lugares.' },
    { t: 't', p: 'Toca los verbos', f: '*Nevaba* mucho y los pastores *cantaban* villancicos.', x: 'Dicen qué ocurre o qué hace alguien.' },
    { t: 't', p: 'Toca las palabras que deberían llevar mayúscula', f: 'En diciembre mi prima *lucía* viene de *gijón*.', x: 'Son nombres propios. Los meses se escriben con minúscula.' },
    { t: 't', p: 'Toca los determinantes', f: '*Aquella* estrella ilumina *nuestro* pueblo.', x: '«Aquella» es demostrativo y «nuestro», posesivo.' },
    { t: 'c', p: '¿Aguda, llana o esdrújula?', b: ['Aguda', 'Llana', 'Esdrújula'], i: [['Belén', 0], ['árbol', 1], ['música', 2], ['estrella', 1], ['calcetín', 0], ['mágico', 2]], x: 'Busca la sílaba fuerte: la última, la penúltima o la antepenúltima.' },
    { t: 'c', p: '¿De qué género literario es?', b: ['Narrativo', 'Lírico', 'Dramático'], i: [['Un cuento de Navidad', 0], ['Un poema a la nieve', 1], ['La función con actos y escenas', 2], ['(Entra el PASTOR con una oveja.)', 2], ['Una novela de aventuras', 0]], x: 'El narrativo cuenta, el lírico expresa sentimientos y el dramático se representa.' },
    { t: 'c', p: '¿Mito, leyenda o fábula?', b: ['Mito', 'Leyenda', 'Fábula'], i: [['Un dios del frío crea el invierno', 0], ['Un zorro y un reno discuten, y acaba con moraleja', 2], ['Dicen que en aquella cueva de la montaña hay un tesoro escondido', 1], ['Unas diosas explican por qué hay noche', 0], ['Una cigarra canta y una hormiga trabaja', 2]], x: 'En el mito hay dioses; en la leyenda, un lugar real; en la fábula, una moraleja.' },
    { t: 'c', p: '¿Sigla, acrónimo o abreviatura?', b: ['Sigla', 'Acrónimo', 'Abreviatura'], i: [['ONG', 0], ['UNESCO', 1], ['Sr.', 2], ['TVE', 0], ['OVNI', 1], ['pág.', 2]], x: 'La sigla se lee letra a letra, el acrónimo como una palabra y la abreviatura lleva punto.' },
    { t: 'c', p: '¿Diptongo o hiato?', b: ['Diptongo', 'Hiato'], i: [['nieve', 0], ['frío', 1], ['reina', 0], ['poeta', 1], ['fiesta', 0], ['María', 1]], x: 'En el diptongo las dos vocales van en la misma sílaba: nie-ve. En el hiato se separan: frí-o.' },
    { t: 'c', p: '¿Simple, derivada o compuesta?', b: ['Simple', 'Derivada', 'Compuesta'], i: [['nieve', 0], ['quitanieves', 2], ['pastelero', 1], ['rompehielos', 2], ['pan', 0], ['campanario', 1]], x: 'Las compuestas juntan dos palabras: quita + nieves.' },
    { t: 'q', p: '¿Cuál es un sinónimo de «regalo»?', o: ['Obsequio', 'Lazo', 'Castigo', 'Cumpleaños'], x: 'Un obsequio es un regalo.' },
    { t: 'q', p: '¿Qué frase está bien escrita?', o: ['El lunes 21 de diciembre nieva en Pajares.', 'El Lunes 21 de Diciembre nieva en Pajares.', 'El lunes 21 de diciembre nieva en pajares.'], x: 'Los días y los meses van con minúscula. Pajares es un nombre propio.' },
    { t: 'q', p: '«Esta bola es brillantísima». ¿En qué grado está el adjetivo?', o: ['Superlativo', 'Comparativo', 'Positivo'], x: 'La terminación «-ísima» lleva la cualidad al máximo.' },
    { t: 'q', p: '¿Cómo se llamaba la amiga imaginaria a la que Ana Frank escribía su diario?', o: ['Kitty', 'Janna', 'Jane', 'Lucy'], x: 'Cada página empezaba con «Querida Kitty».' },
    { t: 'q', p: '¿Cómo se llamaba el grupo de teatro que Lorca llevó por los pueblos?', o: ['La Barraca', 'La Gaceta', 'El Telón', 'La Maleta'], x: 'Representaba obras en las plazas, para que las viera todo el mundo.' },
    { t: 'v', p: 'Jane Goodall descubrió que los chimpancés fabrican y usan herramientas.', v: 1, x: 'Los vio sacar termitas con ramitas.' },
    { t: 'v', p: 'Las palabras esdrújulas solo llevan tilde si acaban en vocal.', v: 0, x: 'La llevan siempre: música, mágico, sílaba.' },
    { t: 'o', p: 'Ordena esta página de diario', i: ['Jueves, 24 de diciembre', 'Querida Kitty:', 'Hoy hemos puesto el nacimiento entre todos.', 'Estoy contenta, pero echo de menos a mi abuela.', 'Hasta mañana. Tu amiga, Vera'], x: 'Fecha, saludo, lo que ha pasado, lo que sientes y despedida.' },
  ],
  'r-asturias': [
    { t: 'u', p: 'El trineo reparte por Asturias. ¿Dónde está cada sitio?', u: [['Centro Niemeyer', 'Avilés'], ['Universidad Laboral', 'Gijón'], ['Lagos Enol y Ercina', 'Cangas de Onís'], ['Museo del Jurásico', 'Colunga'], ['Cueva de Tito Bustillo', 'Ribadesella']], x: 'Puedes verlos todos en «Asturias en 3D».' },
    { t: 'c', p: '¿El trineo aterriza en la costa o en la montaña?', b: ['Costa', 'Montaña'], i: [['Cabo de Peñas', 0], ['Picu Urriellu', 1], ['Bufones de Pría', 0], ['L’Angliru', 1], ['Lagos de Covadonga', 1], ['Cudillero', 0]], x: 'Los Bufones de Pría son agujeros en la roca por los que el mar lanza agua hacia arriba.' },
    { t: 'q', p: '¿Qué tiene de raro la playa de Gulpiyuri?', o: ['Está en medio de un prado', 'Tiene la arena negra', 'Está en un lago', 'No tiene agua'], x: 'Está a unos 100 metros del mar y aun así tiene arena, olas y marea.' },
    { t: 'q', p: '¿Qué animal es famoso en Somiedo?', o: ['El oso pardo', 'El reno', 'El pingüino', 'El canguro'], x: 'Somiedo es Reserva de la Biosfera.' },
    { t: 'q', p: '¿Qué cruz sale en la bandera de Asturias?', o: ['La Cruz de la Victoria', 'La Cruz de los Ángeles', 'La Cruz de Santiago', 'La Cruz Roja'], x: 'Se guarda en la Cámara Santa de la catedral de Oviedo.' },
    { t: 'q', p: '¿Quién mandó construir Santa María del Naranco?', o: ['El rey Ramiro I', 'Don Pelayo', 'Felipe II', 'Oscar Niemeyer'], x: 'Era un palacio y tiene casi 1.200 años.' },
    { t: 'q', p: '¿Qué se fabrica a mano en Taramundi?', o: ['Navajas', 'Trineos', 'Campanas', 'Barcos'], x: 'Sus artesanos son famosos por las navajas.' },
    { t: 'q', p: '¿Dónde empezó el Reino de Asturias, según la tradición?', o: ['En Covadonga', 'En Avilés', 'En Luarca', 'En Llanes'], x: 'Con Don Pelayo, en el año 722.' },
    { t: 'q', p: '¿Qué dos pueblos une la Ruta del Cares?', o: ['Poncebos y Caín', 'Oviedo y Gijón', 'Lastres y Tazones', 'Bulnes y Cudillero'], x: 'Poncebos está en Asturias y Caín, en León.' },
    { t: 'v', p: 'En la playa de La Griega hay huellas de dinosaurio.', v: 1, x: 'Está en Colunga, cerca del Museo del Jurásico.' },
    { t: 'v', p: 'La Universidad Laboral está en Oviedo.', v: 0, x: 'Está en Gijón y es el edificio más grande de España.' },
    { t: 'v', p: 'Se puede llegar en coche hasta el pueblo de Bulnes.', v: 0, x: 'No tiene carretera. Se sube andando o en funicular.' },
    { t: 'v', p: 'Muniellos es un gran bosque de robles.', v: 1, x: 'Allí viven el oso, el lobo y el urogallo.' },
    { t: 'o', p: 'Ordena de lo más antiguo a lo más moderno', i: ['Huellas de dinosaurio de La Griega', 'Pinturas de Tito Bustillo', 'Castro de Coaña', 'Santa María del Naranco', 'Centro Niemeyer'], x: 'Los dinosaurios, la prehistoria, los astures, el rey Ramiro I y nuestra época.' },
  ],
  'r-braille': [
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'reno', o: ['reno', 'vela', 'copo', 'gato'] },
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'nieve', o: ['nieve', 'cielo', 'campo', 'dulce'] },
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'regalo', o: ['regalo', 'camino', 'pueblo', 'nevada'] },
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'estrella', o: ['estrella', 'bufandas', 'galletas', 'carteros'] },
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'paz', o: ['paz', 'luz', 'sol', 'rey'] },
    { t: 'q', p: 'Descifra el mensaje del duende', br: 'trineo', o: ['trineo', 'abetos', 'gorros', 'duende'] },
    { t: 'b', p: 'Escribe la primera letra de «nieve»', l: 'n' }, { t: 'b', p: 'Escribe la primera letra de «paz»', l: 'p' },
    { t: 'b', p: 'Escribe la primera letra de «reno»', l: 'r' }, { t: 'b', p: 'Escribe la primera letra de «estrella»', l: 'e' },
    { t: 'b', p: 'Escribe la primera letra de «Belén»', l: 'b' }, { t: 'b', p: 'Escribe la primera letra de «luz»', l: 'l' },
    { t: 'c', p: '¿A quién le ayuda más?', b: ['A una persona ciega', 'A una persona sorda'], i: [['Un libro en braille', 0], ['Los subtítulos', 1], ['Un perro guía', 0], ['Un timbre con luz', 1], ['Un bastón blanco', 0], ['Un intérprete de signos', 1]], x: 'Cada ayuda cambia un sentido por otro: ver por tocar, u oír por ver.' },
    { t: 'q', p: '¿Cómo se dice?', o: ['Lengua de signos', 'Lenguaje de gestos', 'Idioma de mimos'], x: 'Es una lengua completa, con su gramática, igual que el castellano.' },
    { t: 'q', p: '¿Cuántos puntos tiene, como mucho, una letra en braille?', o: ['6', '4', '8', '10'], x: 'Van en dos columnas de tres.' },
    { t: 'v', p: 'La lengua de signos es igual en todo el mundo.', v: 0, x: 'Cada país tiene la suya, y en España hay dos: la española y la catalana.' },
    { t: 'v', p: 'Para avisar a una persona sorda puedes tocarle el hombro con suavidad.', v: 1, x: 'También vale encender y apagar la luz o mover la mano donde te vea.' },
    { t: 'v', p: 'Con las manos se puede deletrear un nombre letra a letra.', v: 1, x: 'Cada letra tiene su forma. Es el alfabeto dactilológico, el de «Manos que hablan».' },
  ],
};

// ---------- El pueblo ----------
const RN_RONDAS = 8, RN_PASA = 6; // ocho pruebas; con seis a la primera se gana la pegatina y con ocho sale dorada
const RN_FINAL_N = 12, RN_VIDAS = 3;
const rnAzar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RN_TEMAS = () => RETOS_NAV.filter((r) => RN_BANCO[r.id]);
const rnHechos = () => RN_TEMAS().filter((r) => tengo(r.id)).length;
function rnCasa(r, on = tengo(r.id)) {
  const luz = on ? '#ffe066' : '#39406e', i = RETOS_NAV.indexOf(r);
  return `<svg viewBox="0 0 160 150" aria-hidden="true">${on ? `<radialGradient id="rn-h${i}"><stop offset=".35" stop-color="#ffe066" stop-opacity=".75"/><stop offset="1" stop-color="#ffd43b" stop-opacity="0"/></radialGradient><ellipse cx="80" cy="92" rx="104" ry="76" fill="url(#rn-h${i})"/>` : ''}
    <path d="M${i % 2 ? 104 : 40} 22h16v34h-16z" fill="#8a5a44" stroke="#0d1030" stroke-width="3"/>${on ? `<g class="rn-humo" fill="#fff" opacity=".7"><circle cx="${i % 2 ? 112 : 48}" cy="14" r="6"/><circle cx="${i % 2 ? 119 : 55}" cy="5" r="4"/></g>` : ''}
    <path d="M26 70h108v68H26z" fill="${on ? r.c : `color-mix(in srgb, ${r.c} 45%, #2a2f63)`}" stroke="#0d1030" stroke-width="3.5"/>
    <path d="M12 74L80 20l68 54z" fill="#b3424a" stroke="#0d1030" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M12 74L80 20l68 54c-8 9-15 2-21-3-7 10-15 8-21 0-7 10-17 9-24 0-7 9-17 10-24 0-8 9-16 9-22 0-7 6-15 11-24 3z" fill="#fff" stroke="#0d1030" stroke-width="3" stroke-linejoin="round"/>
    <path d="M67 138v-30a13 13 0 0 1 26 0v30z" fill="#7a3b2e" stroke="#0d1030" stroke-width="3"/><circle cx="87" cy="122" r="2.5" fill="#ffd43b"/>
    <g fill="${luz}" stroke="#0d1030" stroke-width="3"><rect x="36" y="90" width="21" height="23" rx="3"/><rect x="103" y="90" width="21" height="23" rx="3"/></g><path d="M46.500 90v23M36 101.500h21M113.500 90v23M103 101.500h21" stroke="#0d1030" stroke-width="2.500"/>
    ${on ? [30, 47, 64, 96, 113, 130].map((x, k) => `<circle class="rn-luz" style="--d:${k * 0.3}s" cx="${x}" cy="81" r="3.600" fill="${['#ff6b6b', '#ffe066', '#51cf66', '#74c0fc'][k % 4]}"/>`).join('') : ''}
    <path d="M4 142c22-10 40-2 58-5 24-5 60 5 94 1v12H4z" fill="#fff"/></svg>`;
}
function paginaRetosNav(id = '') {
  const r = id && RETOS_NAV.find((x) => x.id === `r-${id}`);
  marco({ titulo: 'Retos de Navidad', color: '#e03131' });
  const c = curso('5-primaria');
  migas([...(c ? [[nombreCurso(c), `#/${c.slug}`]] : []), ['Retos de Navidad', ...(r ? ['#/retos'] : [])], ...(r ? [[r.tema]] : [])]);
  if (r?.id === 'r-trineo' && rnHechos() < RN_TEMAS().length) { location.hash = '#/retos'; return; }
  if (r && (RN_BANCO[r.id] || r.id === 'r-trineo')) return rnJugar(r);
  if (!Nube.isAdmin()) completarRetos();
  const temas = RN_TEMAS(), ley = libreta().peg[LEYENDA.id], n = rnHechos(), fin = RETOS_NAV.find((x) => x.id === 'r-trineo'), abierto = n === temas.length, profe = Nube.isAdmin(), nom = libreta().nombre;
  if (profe) leerPegProfe();
  $app.innerHTML = `<section class="rn-pueblo${ley ? ' fiesta' : ''}">
      <div class="rn-cielo" aria-hidden="true"><i class="rn-luna"></i><span class="rn-vuelo">🦌🦌🛷</span></div>
      <h1>🏘️ El pueblo de los retos</h1>
      <p>${ley ? '¡Lo has encendido todo! Esta noche el pueblo celebra su gran fiesta.' : 'El viento ha apagado las luces del pueblo. Supera el reto de cada casa para encenderla y llévate su pegatina.'}</p>${ley ? `<p class="rn-ley">${dibPegatina(LEYENDA, { oro: ley.oro })}<button type="button" class="boton principal" data-rn-fiesta>🎆 Ver la gran fiesta y el diploma</button></p>` : ''}
      <p class="rn-cuenta" role="status"><b>${n} de ${temas.length}</b> casas encendidas</p>
      <ul class="rn-casas">${temas.map((t) => { const p = libreta().peg[t.id]; return `<li><a href="#/retos/${t.id.slice(2)}"${p ? ' class="on"' : ''} aria-label="${esc(`${t.asig}: ${t.tema}${p ? `. Conseguida${p.oro ? ', dorada' : ''}` : ''}`)}">${rnCasa(t)}<span class="rn-cartel"><small>${esc(t.asig)}</small><b>${esc(t.tema)}</b></span>${p ? `<span class="rn-premio">${dibPegatina(t, { oro: p.oro })}</span>` : ''}</a></li>`; }).join('')}</ul>
      <a class="rn-gran${abierto ? ' abierto' : ''}${tengo(fin.id) ? ' on' : ''}" ${abierto ? 'href="#/retos/trineo"' : 'aria-disabled="true"'}>${dibPegatina(fin, { falta: !tengo(fin.id), oro: libreta().peg[fin.id]?.oro })}<span><b>El gran reto del trineo</b><small>${tengo(fin.id) ? '¡Conseguido! Puedes volver a jugarlo.' : abierto ? `${RN_FINAL_N} preguntas de todos los temas y ${RN_VIDAS} vidas.` : `Se abre al encender las ${temas.length} casas.`}</small></span><em aria-hidden="true">${abierto ? '▶' : '🔒'}</em></a>${ley ? '' : '<p class="rn-misterio">🎁 Algo muy especial espera a quien supere los nueve retos…</p>'}
    </section>
    <div class="rn-reglas"><p><b>Cómo se gana.</b> Cada casa tiene ${RN_RONDAS} pruebas. Con ${RN_PASA} acertadas a la primera consigues la pegatina. Con las ${RN_RONDAS}, sale dorada. Si repites, las preguntas cambian.</p>
      <p><b>Sobres sorpresa.</b> Siempre que terminas un reto te llevas un sobre con una pegatina de España o de Asturias. Si lo haces perfecto, trae dos. Tienes ${CROMOS.filter((p) => tengo(p.id)).length} de ${CROMOS.length}.</p>
      <p>${profe ? '🏅 Has entrado como profe: al ganar, podrás dar la pegatina a todas tus libretas.' : nom ? `📒 Las pegatinas van a la libreta de <b>${esc(nom)}</b>.` : '📒 Pon tu nombre para guardar las pegatinas en tu libreta.'}</p>
      <p class="acciones">${profe || nom ? '' : '<button class="boton peque principal" type="button" id="rn-nombre">✏️ Poner mi nombre</button>'}<a class="boton peque" href="${profe ? '#/clase' : '#/libreta'}">📒 Ver ${profe ? 'las libretas' : 'mi libreta'}</a>${profe ? '<button class="boton peque" type="button" data-rn-ensayo>🎬 Ensayar la gran fiesta</button><button class="boton peque" type="button" data-rn-carta>🦉 Ver la carta del búho</button>' : ''}</p></div>`;
  const $f = $app.querySelector('[data-rn-fiesta]'), $e = $app.querySelector('[data-rn-ensayo]');
  if ($f) $f.onclick = () => rnFiesta({ nombre: profe && libreta().id === 'clase' ? '' : nom, clase: libreta().id === 'clase', oro: !!ley.oro });
  if ($e) $e.onclick = () => rnFiesta({ ensayo: true, clase: true });
  const $cb = $app.querySelector('[data-rn-carta]'); if ($cb) $cb.onclick = () => verEscena('carta');
  const $n = document.getElementById('rn-nombre'); if ($n) $n.onclick = async () => { await ponerNombre(); if (location.hash === '#/retos') paginaRetosNav(); };
}

// ---------- Una partida ----------
// Va cogiendo de cada tipo de prueba por turnos, para que no salgan varias iguales seguidas
function rnElegir(banco, n) {
  const grupos = rnAzar(Object.values(Object.groupBy ? Object.groupBy(banco, (x) => x.t) : banco.reduce((g, x) => { (g[x.t] ||= []).push(x); return g; }, {})).map(rnAzar)), sal = [];
  while (sal.length < n && grupos.some((g) => g.length)) for (const g of grupos) if (g.length && sal.length < n) sal.push(g.pop());
  return sal;
}
function rnJugar(r) {
  const final = r.id === 'r-trineo';
  const pruebas = final ? rnAzar(rnElegir(Object.values(RN_BANCO).map((b) => rnAzar(b.filter((x) => 'qv'.includes(x.t)))[0]), 8).concat(rnElegir(Object.values(RN_BANCO).flat().filter((x) => 'cuo'.includes(x.t)), RN_FINAL_N - 8))) : rnElegir(RN_BANCO[r.id], RN_RONDAS);
  const marcas = []; let k = 0;
  $app.innerHTML = `<section class="rn-juego" style="--c:${r.c}"><header><span class="rn-ico" aria-hidden="true">${r.e}</span><div><small>${esc(r.asig)}</small><h1>${esc(r.tema)}</h1></div>${final ? '<span class="rn-vidas" role="status"></span>' : ''}</header>
    <div class="rn-pista" role="img" aria-label="Avance del trineo"><ol>${pruebas.map(() => '<li></li>').join('')}</ol><span class="rn-trineo" aria-hidden="true">🛷</span></div><div class="rn-carta" id="rn-carta"></div></section>`;
  const $j = $app.querySelector('.rn-juego'), $c = document.getElementById('rn-carta'), vivo = () => $c.isConnected;
  const fallos = () => marcas.filter((m) => !m).length;
  const avance = () => {
    $j.querySelector('.rn-trineo').style.left = `${(k / pruebas.length) * 100}%`;
    $j.querySelectorAll('.rn-pista li').forEach((li, i) => { li.className = i >= marcas.length ? '' : marcas[i] ? 'si' : 'no'; li.textContent = i >= marcas.length ? '' : marcas[i] ? '🎁' : '💨'; });
    $j.querySelector('.rn-pista').setAttribute('aria-label', `Prueba ${Math.min(k + 1, pruebas.length)} de ${pruebas.length}. Aciertos: ${marcas.filter(Boolean).length}`);
    const $v = $j.querySelector('.rn-vidas'), q = Math.max(0, RN_VIDAS - fallos()); if ($v) { $v.textContent = '❤️'.repeat(q) + '🤍'.repeat(RN_VIDAS - q); $v.setAttribute('aria-label', `${q} vidas`); }
  };
  const ronda = () => {
    avance();
    if (k >= pruebas.length || (final && fallos() >= RN_VIDAS)) return rnFin(r, marcas, pruebas.length, $c);
    const x = pruebas[k];
    $c.innerHTML = `<p class="rn-n">Prueba ${k + 1} de ${pruebas.length}</p><h2 class="rn-p" tabindex="-1">${esc(x.p)}</h2>${x.s ? x.s() : ''}${x.br ? rnPalabra(x.br) : ''}<div class="rn-zona"></div>${x.br || x.l ? rnAlfabeto() : ''}<div class="rn-fb" role="status" aria-live="polite"></div>`;
    if (k) { $c.querySelector('.rn-p').focus({ preventScroll: true }); if ($c.getBoundingClientRect().top < 70) $c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    let hecho = false;
    RN_TIPOS[x.t](x, $c.querySelector('.rn-zona'), (bien) => {
      if (hecho || !vivo()) return;
      hecho = true; marcas.push(!!bien); k++; avance();
      const $fb = $c.querySelector('.rn-fb'), exp = x.x || (x.br ? `Pone «${x.br}».` : '');
      $fb.className = `rn-fb ${bien ? 'si' : 'no'}`;
      $fb.innerHTML = `<p><b>${bien ? RN_BIEN[Math.floor(Math.random() * RN_BIEN.length)] : 'Esta no ha salido.'}</b> ${esc(exp)}</p><button type="button" class="boton principal">${k >= pruebas.length || (final && fallos() >= RN_VIDAS) ? 'Ver el resultado' : 'Siguiente ▶'}</button>`;
      const $b = $fb.querySelector('button'); $b.onclick = ronda; $b.focus({ preventScroll: true });
      $fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  };
  ronda();
}
const RN_SACO = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M22 18C8 28 4 40 8 50c3 7 41 7 44 0 4-10 0-22-14-32z" fill="#e03131" stroke="#1d1b2c" stroke-width="3" stroke-linejoin="round"/><path d="M17 6c5 4 8 1 13 3 5-2 8 1 13-3-1 6-2 9-5 12H22c-3-3-4-6-5-12z" fill="#ff6b6b" stroke="#1d1b2c" stroke-width="3" stroke-linejoin="round"/><path d="M20 18.500h20" stroke="#ffd43b" stroke-width="5" stroke-linecap="round"/></svg>';
const RN_BIEN = ['¡Bien!', '¡Regalo al trineo!', '¡Correcto!', '¡Eso es!', '¡Muy bien!'];
const rnTiembla = (b) => { b.classList.remove('tiembla'); void b.offsetWidth; b.classList.add('tiembla'); };
const rnAviso = ($z, t) => { let $a = $z.querySelector('.rn-aviso'); if (!$a) { $a = document.createElement('p'); $a.className = 'rn-aviso'; $a.setAttribute('role', 'status'); $z.append($a); } $a.textContent = t; };
// Cada tipo pinta su prueba en $z y llama a fin(true si ha salido a la primera)
const RN_TIPOS = {
  q(x, $z, fin) {
    const ops = rnAzar(x.o.map((t, i) => [t, !i]));
    $z.innerHTML = `<div class="rn-ops">${ops.map(([t]) => `<button type="button">${esc(t)}</button>`).join('')}</div>`;
    const bs = [...$z.querySelectorAll('button')];
    bs.forEach((b, i) => (b.onclick = () => { bs.forEach((y, j) => { y.disabled = true; if (ops[j][1]) y.classList.add('si'); }); if (!ops[i][1]) b.classList.add('no'); fin(ops[i][1]); }));
  },
  v(x, $z, fin) {
    $z.innerHTML = '<div class="rn-vf"><button type="button" data-v="1">✔ Verdadero</button><button type="button" data-v="0">✘ Falso</button></div>';
    const bs = [...$z.querySelectorAll('button')];
    bs.forEach((b) => (b.onclick = () => { bs.forEach((y) => { y.disabled = true; if (+y.dataset.v === x.v) y.classList.add('si'); }); if (+b.dataset.v !== x.v) b.classList.add('no'); fin(+b.dataset.v === x.v); }));
  },
  c(x, $z, fin) { // sale una tarjeta cada vez y se toca su saco
    const cola = rnAzar(x.i); let mal = 0, i = 0;
    $z.innerHTML = `<p class="rn-ayuda">Toca el saco de cada tarjeta</p><div class="rn-tarjeta" aria-live="polite"></div><div class="rn-sacos">${x.b.map((b) => `<button type="button">${RN_SACO}<b>${esc(b)}</b><ul></ul></button>`).join('')}</div>`;
    const $t = $z.querySelector('.rn-tarjeta'), bs = [...$z.querySelectorAll('button')];
    const pon = () => { if (i < cola.length) { $t.innerHTML = `<span>${esc(cola[i][0])}</span><small>${i + 1} de ${cola.length}</small>`; } else { $t.remove(); bs.forEach((b) => (b.disabled = true)); fin(!mal); } };
    bs.forEach((b, j) => (b.onclick = () => {
      if (i >= cola.length) return;
      const [t, n] = cola[i], ok = j === n;
      bs[n].querySelector('ul').insertAdjacentHTML('beforeend', `<li class="${ok ? 'si' : 'no'}">${esc(t)}</li>`);
      if (ok) rnAviso($z, ''); else { mal++; rnTiembla(b); rnAviso($z, `«${t}» va en «${x.b[n]}».`); }
      i++; pon();
    }));
    pon();
  },
  o(x, $z, fin) { // se tocan en orden
    let n = 0, mal = 0;
    $z.innerHTML = `<p class="rn-ayuda">Tócalas en orden, empezando por la primera</p><ol class="rn-orden"></ol><div class="rn-ops uno">${rnAzar(x.i.map((t, i) => [t, i])).map(([t, i]) => `<button type="button" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
    $z.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      if (+b.dataset.i !== n) { mal++; rnTiembla(b); return rnAviso($z, `Todavía no. Busca la ${n + 1}.ª`); }
      $z.querySelector('ol').insertAdjacentHTML('beforeend', `<li>${esc(x.i[n])}</li>`);
      b.remove(); rnAviso($z, ''); if (++n === x.i.length) fin(!mal);
    }));
  },
  u(x, $z, fin) {
    let sel = null, n = 0, mal = 0;
    const col = (j) => rnAzar(x.u.map((p, i) => [p[j], i])).map(([t, i]) => `<button type="button" data-i="${i}" data-l="${j}">${esc(t)}</button>`).join('');
    $z.innerHTML = `<p class="rn-ayuda">Toca una de cada lado</p><div class="rn-parejas"><div>${col(0)}</div><div>${col(1)}</div></div>`;
    $z.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      if (!sel || sel.dataset.l === b.dataset.l) { sel?.classList.remove('sel'); sel = sel === b ? null : b; sel?.classList.add('sel'); return; }
      if (sel.dataset.i === b.dataset.i) { for (const y of [sel, b]) { y.disabled = true; y.classList.remove('sel'); y.classList.add('si'); y.style.setProperty('--u', ['#b2f2bb', '#a5d8ff', '#ffec99', '#fcc2d7', '#d0bfff'][n % 5]); } rnAviso($z, ''); if (++n === x.u.length) { sel = null; return fin(!mal); } } else { mal++; rnTiembla(b); sel.classList.remove('sel'); rnAviso($z, 'Esas dos no son pareja.'); }
      sel = null;
    }));
  },
  t(x, $z, fin) { // tocar palabras de una frase
    const ps = x.f.split(' ').map((p) => { const m = p.match(/^\*(.+)\*(\W*)$/); return m ? [m[1], 1, m[2]] : [p.replace(/[.,]+$/, ''), 0, (p.match(/[.,]+$/) || [''])[0]]; }), n = ps.filter((p) => p[1]).length;
    $z.innerHTML = `<p class="rn-ayuda">Hay ${n}</p><p class="rn-frase">${ps.map(([t, , s]) => `<button type="button" aria-pressed="false">${esc(t)}</button>${s}`).join(' ')}</p><button type="button" class="boton principal rn-ok" disabled>Comprobar</button>`;
    const bs = [...$z.querySelectorAll('.rn-frase button')], $ok = $z.querySelector('.rn-ok'), on = (b) => b.getAttribute('aria-pressed') === 'true';
    bs.forEach((b) => (b.onclick = () => { b.setAttribute('aria-pressed', !on(b)); $ok.disabled = bs.filter(on).length !== n; }));
    $ok.onclick = () => { const bien = bs.every((b, i) => on(b) === !!ps[i][1]); bs.forEach((b, i) => { b.disabled = true; if (ps[i][1]) b.classList.add('si'); else if (on(b)) b.classList.add('no'); }); $ok.remove(); fin(bien); };
  },
  b(x, $z, fin) { // poner los puntos de una letra
    $z.innerHTML = `<p class="rn-ayuda">Toca los puntos en relieve</p><div class="rn-puntos">${[1, 4, 2, 5, 3, 6].map((n) => `<button type="button" data-n="${n}" aria-pressed="false" aria-label="Punto ${n}"></button>`).join('')}</div><button type="button" class="boton principal rn-ok">Comprobar</button>`;
    const bs = [...$z.querySelectorAll('.rn-puntos button')], $ok = $z.querySelector('.rn-ok'), on = (b) => b.getAttribute('aria-pressed') === 'true';
    bs.forEach((b) => (b.onclick = () => b.setAttribute('aria-pressed', !on(b))));
    $ok.onclick = () => {
      const bien = bs.every((b) => on(b) === RN_BR[x.l].includes(b.dataset.n));
      bs.forEach((b) => { b.disabled = true; const va = RN_BR[x.l].includes(b.dataset.n); b.classList.add(va ? 'si' : on(b) ? 'no' : 'nada'); });
      $ok.remove(); x.x = `La «${x.l}» lleva ${[...RN_BR[x.l]].length === 1 ? 'un punto' : `${[...RN_BR[x.l]].length} puntos`}: ${[...RN_BR[x.l]].join(', ')}.`; fin(bien);
    };
  },
};

// ---------- El resultado ----------
// Alumno: la pegatina va a su libreta (si ya la tenía y ahora sale perfecta, se vuelve dorada). Profe: pregunta antes de darla a todas.
function rnDar(r, oro) {
  if (!Nube.isAdmin()) {
    const ya = libreta().peg[r.id];
    if (!ya) ganar(r.id, oro); else if (oro && !ya.oro) cambiarLibreta({ peg: r.id, v: { ...ya, oro: 1 } }); else return false;
    return true;
  }
  const xs = libretasProfe().l.filter((l) => !l.peg[r.id] || (oro && !l.peg[r.id].oro)).map((l) => ({ en: l.id, peg: r.id, v: { f: diaFiesta(), ...l.peg[r.id], ...(oro ? { oro: 1 } : {}) } }));
  if (xs.length) apuntarProfe(...xs);
  return xs.length > 0;
}
function rnFin(r, marcas, total, $c) {
  const final = r.id === 'r-trineo', bien = marcas.filter(Boolean).length, gana = final ? marcas.length === total && total - bien < RN_VIDAS : bien >= RN_PASA, oro = bien === total, profe = Nube.isAdmin(), antes = libreta().peg[r.id];
  const nueva = gana && !profe && rnDar(r, oro), premios = nueva ? completarRetos() : [], extra = premios.includes('r-polar') ? RETOS_NAV[9] : null, ley = premios.includes(LEYENDA.id), n = rnHechos(), todas = n === RN_TEMAS().length;
  const txt = !gana ? (final ? 'La ventisca ha parado el trineo. Vuelve a intentarlo: las preguntas cambian.' : `Te ${RN_PASA - bien === 1 ? 'falta 1 acierto' : `faltan ${RN_PASA - bien} aciertos`} para encender la casa. Vuelve a intentarlo: las preguntas cambian.`)
    : profe ? `Pegatina «${r.n}»${oro ? ', dorada' : ''}.` : nueva ? (antes ? `Tu pegatina «${r.n}» ahora es dorada.` : `Has ganado la pegatina «${r.n}»${oro ? ', dorada por hacerlo perfecto' : ''}.`) : `Ya tenías la pegatina «${r.n}».`;
  $c.innerHTML = `<div class="rn-fin"><h2 tabindex="-1">${gana ? (final ? '¡El trineo despega!' : '¡Casa encendida!') : '¡Casi!'}</h2><p class="rn-nota"><b>${bien}</b> de ${total} a la primera</p>
      ${gana ? `<span class="peg-premio">${dibPegatina(r, { oro: oro || antes?.oro })}</span>` : '<span class="rn-casi" aria-hidden="true">🌬️❄️</span>'}<p id="rn-txt">${esc(txt)}</p>
      ${extra ? `<div class="rn-extra">${dibPegatina(extra)}<p><b>¡Y la ${esc(extra.n)}!</b> Tienes doradas todas las pegatinas de los retos.</p></div>` : ''}
      <div id="rn-sobre"></div>${ley ? rnPuerta() : ''}${nueva && !antes && !final && todas && !ley ? '<p class="rn-abre">🛷 ¡Has encendido todo el pueblo! Se ha abierto el gran reto del trineo.</p>' : ''}
      <p class="acciones">${profe && gana ? '<button type="button" class="boton principal" id="rn-clase">🏅 Dársela a todas mis libretas</button>' : ''}<button type="button" class="boton${gana ? '' : ' principal'}" id="rn-otra">🔄 Jugar otra vez</button><a class="boton${gana && !profe ? ' principal' : ''}" href="#/retos">🏘️ Volver al pueblo</a>${gana ? `<a class="boton" href="${profe ? '#/clase' : '#/libreta'}">📒 Ver ${profe ? 'las libretas' : 'mi libreta'}</a>` : ''}</p></div>`;
  $c.querySelector('h2').focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'smooth' });
  if (gana) confeti();
  const sobre = elegirSobre(oro ? 2 : 1); if (!profe) guardarSobre(sobre); rnSobre(sobre);
  rnPuertaAbrir($c, () => ({ nombre: libreta().nombre, oro: !!libreta().peg[LEYENDA.id]?.oro }));
  document.getElementById('rn-otra').onclick = () => rnJugar(r);
  const $p = document.getElementById('rn-clase');
  if ($p) $p.onclick = () => { $p.disabled = true; const va = rnDar(r, oro), ps = completarRetos(), e = ps.includes('r-polar') && RETOS_NAV[9]; $p.textContent = va ? '✅ Está en todas las libretas' : '✅ Ya la tenían todas'; confeti(); if (ps.includes(LEYENDA.id)) { $p.closest('.acciones').insertAdjacentHTML('beforebegin', rnPuerta()); rnPuertaAbrir($c, () => ({ clase: libreta().id === 'clase', nombre: libreta().id === 'clase' ? '' : libreta().nombre, oro: !!libreta().peg[LEYENDA.id]?.oro })); } if (e) toast(`${e.e} ¡Y la «${e.n}»! Toda la clase tiene doradas las pegatinas de los retos.`); };
}

// ---------- El sobre sorpresa ----------
// Sale solo siempre que se termina un reto, se gane o no. Las del alumno ya están guardadas en su libreta: aquí solo se abre.
// El profe lo ve igual, y las pone en todas sus libretas con un botón. Si se cierra sin abrir, queda el botón en la página.
function rnSobre(ps) {
  const $s = document.getElementById('rn-sobre'); if (!$s || !ps.length) return;
  const abierto = () => { $s.innerHTML = `<div class="rn-cromos">${ps.map((p) => `<figure>${dibPegatina({ ...p, lazy: 0 })}<figcaption>${esc(p.n)}</figcaption></figure>`).join('')}</div>`; };
  $s.innerHTML = '<button type="button" class="rn-sobre"><span aria-hidden="true">🎁</span><b>¡Un sobre de pegatinas!</b><small>Tócalo para abrirlo</small></button>';
  const abre = () => rnPack(ps, abierto);
  $s.firstChild.onclick = abre;
  const sale = () => { if (!$s.isConnected) return; if (document.querySelector('dialog[open]')) setTimeout(sale, 500); else abre(); }; // si hay una ventana abierta, espera a que se cierre
  setTimeout(sale, 1100);
}
async function rnPack(ps, alAbrir = () => {}) { // acaba al cerrarse
  const profe = sobreProfe(), rep = ps.every((p) => p.rep), todas = !profe && !rep && CROMOS.every((p) => tengo(p.id)), varias = ps.length > 1, $d = document.createElement('dialog');
  $d.className = 'nv-escena rn-pack'; $d.setAttribute('aria-label', 'Sobre de pegatinas');
  $d.innerHTML = `<div class="rn-pack-luz" aria-hidden="true"></div><h2 aria-live="polite">¡${profe ? 'Habéis' : 'Has'} ganado un sobre!</h2>
    <div class="rn-pack-centro"><div class="rn-cromos">${ps.map((p) => `<figure>${dibPegatina({ ...p, lazy: 0 })}<figcaption>${esc(p.n)}</figcaption></figure>`).join('')}</div>
      <button type="button" class="rn-bolsa" aria-label="Abrir el sobre de pegatinas"><span class="rn-tira-sobre"></span><span class="rn-cuerpo"><b>Pegatinas<br>de Navidad</b><img src="figuras/cromos/as-buho.webp" alt=""><small>${ps.length} ${varias ? 'pegatinas' : 'pegatina'}</small></span></button></div>
    <p class="rn-pack-pie">👆 Toca el sobre para abrirlo</p><p class="acciones" hidden><button type="button" class="boton principal" data-k="seguir">📒 ¡${varias ? 'Pegarlas' : 'Pegarla'} en ${profe ? 'las libretas' : 'mi libreta'}!</button>${profe ? '<button type="button" class="boton" data-cierra>Solo mirar</button>' : ''}</p>`;
  document.body.append($d); $d.showModal();
  const cerrado = new Promise((ok) => $d.addEventListener('close', () => { $d.remove(); ok(); }));
  const $ = (q) => $d.querySelector(q), $b = $('.rn-bolsa'), $c = $('.rn-cuerpo'), figs = [...$d.querySelectorAll('figure')], son = (hz, ms = 0) => { if (pref.get('rn-sonido', true) && typeof nvCampana === 'function') setTimeout(() => $d.isConnected && nvCampana(hz, 0.15, 1), ms); };
  cargarNavidad().then(() => { nvSonar(); [659, 784, 1047].forEach((h, i) => son(h, i * 140)); }).catch(() => {});
  const listas = Promise.race([Promise.all([...$d.querySelectorAll('figure img')].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 4000))]);
  // Cae del cielo, rebota y se menea hasta que lo tocan
  $b.animate([{ transform: 'translateY(-110vh) rotate(-30deg)' }, { transform: 'translateY(0) rotate(5deg)', offset: 0.6, easing: 'ease-out' }, { transform: 'translateY(-46px) rotate(-4deg)', offset: 0.78, easing: 'ease-in' }, { transform: 'none' }], { duration: 1200, easing: 'ease-in' });
  const menea = $b.animate([{ transform: 'none' }, { transform: 'none', offset: 0.55 }, { transform: 'rotate(-5deg) scale(1.05)', offset: 0.65 }, { transform: 'rotate(5deg) scale(1.05)', offset: 0.75 }, { transform: 'rotate(-4deg) scale(1.04)', offset: 0.85 }, { transform: 'none' }], { duration: 1700, delay: 1300, iterations: Infinity });
  $b.focus({ preventScroll: true });
  const fin = (a) => a.finished.catch(() => {});
  $b.onclick = async () => {
    $b.onclick = null; menea.cancel(); $('.rn-pack-pie').style.visibility = 'hidden'; if (!profe) alAbrir();
    // Tiembla cada vez más
    [392, 440, 494, 523].forEach((h, i) => son(h, i * 150));
    await Promise.all([listas, fin($b.animate(Array.from({ length: 15 }, (_, i) => ({ transform: i % 14 ? `translate(${(i % 2 ? 1 : -1) * i * 0.8}px, 0) rotate(${(i % 2 ? 1 : -1) * i * 0.45}deg) scale(${1 + i * 0.008})` : 'none' })), { duration: 750 }))]);
    if (!$d.isConnected) return;
    // Se rasga la tira de arriba
    await fin($('.rn-tira-sobre').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(20px, -24px) rotate(14deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(70vw, -60vh) rotate(400deg)', opacity: 0 }], { duration: 650, easing: 'ease-in', fill: 'forwards' }));
    if (!$d.isConnected) return;
    $d.classList.add('abierto', 'saliendo'); [1047, 1319, 1568, 2093].forEach((h, i) => son(h, i * 110));
    const b = $b.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height * 0.2;
    // Chispas
    for (let i = 0; i < 60; i++) { const s = document.createElement('i'), a = Math.random() * Math.PI * 2, l = 120 + Math.random() * Math.max(innerWidth, innerHeight) * 0.5; s.className = 'rn-chispa'; s.style.cssText = `left:${x}px;top:${y}px;background:${['#ffd43b', '#ff6b6b', '#63e6be', '#74c0fc', '#f783ac', '#fff'][i % 6]};border-radius:${i % 3 ? '50%' : '2px'}`; $d.append(s); s.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * l}px, ${Math.sin(a) * l * 0.8 + 90}px) rotate(${a * 200}deg) scale(.3)`, opacity: 0 }], { duration: 1100 + Math.random() * 900, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }); }
    // Las pegatinas suben desde dentro del sobre y van a su sitio dando una vuelta
    const vuelan = figs.map((f, i) => {
      const r = f.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = b.top + b.height / 2 - r.top - r.height / 2;
      f.style.opacity = 1;
      return fin(f.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.45)`, opacity: 0 }, { transform: `translate(${dx}px, ${dy}px) scale(.45)`, opacity: 1, offset: 0.05 }, { transform: `translate(${dx}px, ${dy - b.height * 0.75}px) scale(.7) rotate(${i % 2 ? 12 : -12}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in-out' }, { transform: 'scale(1.15) rotate(360deg)', opacity: 1, offset: 0.85 }, { transform: 'rotate(360deg)', opacity: 1 }], { duration: 1600, delay: i * 320, fill: 'backwards' }));
    });
    $b.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.55 }, { transform: 'translateY(90vh) rotate(14deg)', opacity: 0 }], { duration: 1500 + ps.length * 200, easing: 'ease-in', fill: 'forwards' });
    await Promise.all(vuelan); if (!$d.isConnected) return;
    $b.style.visibility = 'hidden'; $d.classList.remove('saliendo');
    $('h2').textContent = todas ? '¡Colección completa!' : rep ? (varias ? '¡Dos repetidas!' : '¡Repetida!') : varias ? '¡Dos pegatinas nuevas!' : '¡Pegatina nueva!';
    if (todas || rep) { $('.rn-pack-pie').textContent = '🎉 Ya están las 24 pegatinas de España y Asturias.'; $('.rn-pack-pie').style.visibility = ''; }
    $('.acciones').hidden = false; $('[data-k]').focus({ preventScroll: true });
  };
  $('[data-k]').onclick = async (e) => { // se pegan: encogen hacia abajo y se cierra
    e.target.disabled = true; son(1568); if (profe) { guardarSobre(ps); alAbrir(); }
    await Promise.all(figs.map((f, i) => fin(f.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.3 }, { transform: 'translateY(60vh) scale(.1) rotate(60deg)', opacity: 0 }], { duration: 600, delay: i * 90, easing: 'ease-in', fill: 'forwards' }))));
    $d.close();
  };
  if (profe) $('[data-cierra]').onclick = () => $d.close();
  return cerrado;
}

// ---------- La gran fiesta ----------
// Al superar los nueve retos: se encienden las casas al son de «Jingle Bells», pasa el trineo soltando las pegatinas, llegan
// la aurora y los fuegos artificiales, y sale la gran pegatina con el diploma. Dorada, si los nueve retos están dorados.
const rnPuerta = () => '<div class="rn-puerta"><p><b>👑 ¡Has superado los nueve retos!</b> El pueblo te ha preparado algo.</p><button type="button" class="boton principal" data-rn-abrir>🎆 ¡Que empiece la gran fiesta!</button></div>';
function rnPuertaAbrir($c, op) { const b = $c.querySelector('[data-rn-abrir]'); if (b) { b.onclick = () => rnFiesta(op()); b.focus({ preventScroll: true }); } }
const RN_MUSICA = (() => { // [nota en semitonos desde do, duración en corcheas]
  const a = [[4, 2], [4, 2], [4, 4], [4, 2], [4, 2], [4, 4], [4, 2], [7, 2], [0, 3], [2, 1], [4, 8]], b = [[5, 2], [5, 2], [5, 3], [5, 1], [5, 2], [4, 2], [4, 2], [4, 1], [4, 1]];
  return [...a, ...b, [4, 2], [2, 2], [2, 2], [4, 2], [2, 4], [7, 4], ...a, ...b, [7, 2], [7, 2], [5, 2], [2, 2], [0, 8]];
})();
async function rnFiesta({ nombre = '', clase = false, oro = false, ensayo: prueba = false } = {}) {
  await cargarNavidad();
  if (typeof nvFuegos === 'undefined') return toast('No se ha podido cargar la fiesta. Revisa la conexión y recarga la página.', true);
  document.querySelector('.rn-fiesta')?.close();
  const quien = clase ? (prueba ? '5.º A' : libretasProfe().nombre || 'Nuestra clase') : nombre, pegs = RETOS_NAV.filter((r) => oro || r.id !== 'r-polar');
  const mias = prueba ? {} : libreta().peg, temas = RN_TEMAS(), $d = document.createElement('dialog');
  $d.className = `nv-escena rn-fiesta${oro ? ' oro' : ''}`; $d.setAttribute('aria-label', 'La gran fiesta de los retos');
  $d.innerHTML = `<canvas aria-hidden="true"></canvas><div class="rn-aurora" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="rn-calle" aria-hidden="true">${temas.map((t) => `<span><b>${rnCasa(t, false)}</b><b>${rnCasa(t, true)}</b></span>`).join('')}</div><div class="rn-nevada" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--s:${3 + (i % 4) * 2}px;--d:${-(i * 1.7) % 11}s;--v:${8 + (i % 5) * 2}s"></i>`).join('')}</div>
    <div class="nv-trineo rn-vuela" aria-hidden="true">${NV_TRINEO}</div><p class="rn-intro">Has devuelto la luz a todo el pueblo…</p>
    <div class="rn-gala"><h2>${quien ? `<span>${esc(quien)}</span>` : ''}${oro ? '¡Leyenda de oro de la Navidad!' : '¡Leyenda de la Navidad!'}</h2><div class="rn-medalla"><i aria-hidden="true"></i>${dibPegatina(LEYENDA, { oro })}</div>
      <div class="rn-tira">${pegs.map((p) => dibPegatina(p, { oro: oro || mias[p.id]?.oro })).join('')}</div><p>${clase ? 'Habéis' : 'Has'} superado los nueve retos de Navidad${oro ? ' sin un solo fallo' : ''}.</p>
      <p class="acciones"><button type="button" class="boton principal" data-f="diploma">📜 ${clase ? 'Nuestro diploma' : 'Mi diploma'}</button><button type="button" class="boton" data-f="otra">🔁 Verla otra vez</button><button type="button" class="boton" data-f="fin">Cerrar</button></p></div>
    <div class="rn-mando"><button type="button" data-f="son" aria-label="Quitar el sonido">🔊</button><button type="button" data-f="salta">Saltar ⏭</button></div>${prueba ? '<p class="rn-prueba">🎬 Ensayo: no se guarda nada</p>' : ''}`;
  document.body.append($d); $d.showModal(); nvSonar();
  let vivo = true, son = pref.get('rn-sonido', true); const relojes = [], $ = (q) => $d.querySelector(q), $$ = (q) => [...$d.querySelectorAll(q)], luego = (ms, f) => relojes.push(setTimeout(() => vivo && f(), ms));
  const mueve = (el, k, o) => el.animate(k, { fill: 'both', ...o });
  const pintaSon = () => { $('[data-f=son]').textContent = son ? '🔊' : '🔇'; $('[data-f=son]').setAttribute('aria-label', son ? 'Quitar el sonido' : 'Poner el sonido'); };
  pintaSon();
  const cerrar = () => { if (!vivo) return; vivo = false; relojes.forEach(clearTimeout); $d.remove(); };
  $d.addEventListener('close', cerrar);
  // Música
  let nota = 0; (function toca() { if (!vivo || nota >= RN_MUSICA.length) return; const [n, c] = RN_MUSICA[nota++]; if (son) { nvCampana(523.25 * 2 ** (n / 12), 0.16, 1.1); if (nota % 2) nvCampana(130.81 * 2 ** ((n % 5 ? 7 : 0) / 12), 0.07, 0.8); } luego(c * 125, toca); })();
  // Primero, las casas
  const casas = $$('.rn-calle span'); casas.forEach((c, i) => luego(700 + i * 480, () => c.classList.add('on')));
  let gala = false;
  const ponGala = (rapido) => {
    if (gala) return; gala = true;
    $d.classList.add('gala'); $('[data-f=salta]').hidden = true; casas.forEach((c) => c.classList.add('on'));
    nvFuegos($('canvas'), () => vivo);
    mueve($('.rn-medalla'), [{ transform: 'scale(0) rotate(-200deg)', opacity: 0 }, { transform: 'scale(1.18) rotate(8deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 1500, easing: 'cubic-bezier(.2,.8,.3,1)' });
    mueve($('h2'), [{ transform: 'translateY(-60px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 900, easing: 'cubic-bezier(.2,.8,.3,1.4)' });
    $$('.rn-gala > p').forEach((p, i) => mueve(p, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 1900 + i * 300 }));
    // Las pegatinas giran alrededor de la grande y bajan a su sitio
    const m = $('.rn-medalla').getBoundingClientRect(), cx = innerWidth / 2, cy = m.top + m.height / 2, rx = Math.min(innerWidth * 0.4, innerHeight * 0.62), ry = Math.min(innerHeight * 0.3, innerWidth * 0.5);
    $$('.rn-tira .peg').forEach((p, i, l) => {
      const r = p.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, en = (v, e) => { const a = (i / l.length + v) * Math.PI * 2; return { transform: `translate(${cx + Math.cos(a) * rx - ox}px,${cy + Math.sin(a) * ry - oy}px) scale(${e})`, opacity: 1 }; };
      mueve(p, [{ transform: `translate(${cx - ox}px,${-oy - 100}px) scale(.3)`, opacity: 0 }, ...[0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96].map((v) => en(v, 1.5)), { transform: 'none', opacity: 1 }], { duration: rapido ? 1200 : 6500, delay: i * 70, easing: 'linear' });
    });
    $('[data-f=diploma]').focus({ preventScroll: true });
  };
  luego(700 + casas.length * 480 + 200, () => {
    $d.classList.add('cielo');
    const $t = $('.rn-vuela'), w = innerWidth, a = $t.offsetWidth;
    mueve($t, [0, 0.25, 0.5, 0.75, 1].map((p, i) => ({ transform: `translate(${-a + (w + a * 1.1) * p}px,${innerHeight * (0.34 - p * 0.24) + (i % 2 ? 20 : 0)}px) rotate(${-7 + i}deg)`, visibility: 'visible' })), { duration: 4200, easing: 'linear' });
    const deja = () => { // el trineo va soltando las pegatinas
      const r = $t.getBoundingClientRect(), n = $$('.rn-suelta').length; if (n >= pegs.length || gala) return;
      if (r.right > 60) { const s = document.createElement('div'); s.className = 'rn-suelta'; s.innerHTML = dibPegatina(pegs[n], { oro }); $d.append(s); const x = Math.max(10, Math.min(w - 90, r.left + r.width * 0.15)); mueve(s, [{ transform: `translate(${x}px,${r.top + r.height / 2}px) scale(.3) rotate(0)`, opacity: 1 }, { transform: `translate(${x - 30}px,${innerHeight * 0.55}px) scale(1) rotate(200deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${w / 2 - 40}px,${innerHeight * 0.4}px) scale(.2) rotate(360deg)`, opacity: 0 }], { duration: 2200, easing: 'ease-in-out' }); }
      luego(330, deja);
    }; deja();
    luego(4700, () => ponGala(false));
  });
  $d.onclick = (e) => {
    const f = e.target.closest('[data-f]')?.dataset.f;
    if (f === 'son') { son = !son; pref.set('rn-sonido', son); nvSonar(); pintaSon(); }
    if (f === 'salta') ponGala(true);
    if (f === 'fin') { cerrar(); if (location.hash === '#/retos') paginaRetosNav(); }
    if (f === 'otra') { cerrar(); rnFiesta({ nombre, clase, oro, ensayo: prueba }); }
    if (f === 'diploma') rnDiploma({ quien, oro, pegs, prueba });
  };
}

// ---------- El diploma: se dibuja en el propio dispositivo y el nombre no sale de él ----------
async function rnDiploma({ quien, oro, pegs, prueba }) {
  const W = 1754, H = 1240, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const foto = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const mias = libreta().peg, [, gran, ...peq] = await Promise.all([document.fonts.load('700 60px Fredoka').catch(() => {}), foto(oro ? LEYENDA.oro : LEYENDA.img), ...pegs.map((p) => foto(oro || (!prueba && mias[p.id]?.oro) ? p.oro : p.img))]);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#10143f'); g.addColorStop(1, '#4c3fb5'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { x.globalAlpha = 0.3 + (i % 5) / 8; x.beginPath(); x.arc((i * 397) % W, (i * 211) % H, 2 + (i % 4), 0, 7); x.fill(); } x.globalAlpha = 1;
  const marco = (m, r, f, t, a) => { x.beginPath(); x.roundRect(m, m, W - m * 2, H - m * 2, r); if (f) { x.fillStyle = f; x.fill(); } if (t) { x.strokeStyle = t; x.lineWidth = a; x.stroke(); } };
  marco(58, 50, '#fffdf4', '#1d1b2c', 8); marco(78, 36, '', oro ? '#f0a500' : '#e03131', 12); marco(98, 24, '', oro ? '#ffd43b' : '#2f9e44', 5);
  const txt = (t, y, tam, col, max = 900, cx = 1165) => { x.textAlign = 'center'; x.fillStyle = col; let s = tam; do { x.font = `700 ${s}px Fredoka, sans-serif`; s -= 2; } while (x.measureText(t).width > max && s > 20); x.fillText(t, cx, y); };
  if (gran) x.drawImage(gran, 125, 190, 560, 560 * gran.height / gran.width);
  txt('Diploma', 260, 120, oro ? '#c77700' : '#c2255c'); txt('Se entrega a', 345, 42, '#5c5870');
  if (quien) txt(quien, 470, 110, '#1864ab'); else { x.strokeStyle = '#1864ab'; x.lineWidth = 4; x.beginPath(); x.moveTo(820, 470); x.lineTo(1510, 470); x.stroke(); }
  txt(`por superar los nueve retos de Navidad${oro ? ' sin un solo fallo' : ''}`, 560, 42, '#1d1b2c'); txt('y encender todas las luces del pueblo.', 618, 42, '#1d1b2c');
  txt(oro ? 'Leyenda de oro de la Navidad' : 'Leyenda de la Navidad', 715, 62, '#2f9e44');
  txt(new Date(diaFiesta() + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), 785, 36, '#5c5870');
  const t = Math.min(168, (W - 260) / peq.length); peq.forEach((im, i) => { if (im) x.drawImage(im, W / 2 - (peq.length * t) / 2 + i * t, 900, t - 4, t - 4); });
  const b = await new Promise((r) => c.toBlob(r, 'image/png')), url = URL.createObjectURL(b);
  const $v = document.createElement('dialog'); $v.className = 'rn-diploma'; $v.setAttribute('aria-label', 'Diploma');
  $v.innerHTML = `<img src="${url}" alt="Diploma de ${esc(quien || 'los retos de Navidad')}"><p class="acciones"><button type="button" class="boton principal" data-d="imp">🖨️ Imprimir</button><a class="boton" href="${url}" download="Diploma de Navidad${quien ? ` - ${esc(quien.replace(/[\\/:*?"<>|]/g, ''))}` : ''}.png">⬇️ Guardar</a><button type="button" class="boton" data-d="fin">Cerrar</button></p>`;
  document.body.append($v); $v.showModal();
  $v.addEventListener('close', () => { $v.remove(); document.body.classList.remove('imprime-diploma'); setTimeout(() => URL.revokeObjectURL(url), 60000); });
  $v.onclick = (e) => { const d = e.target.closest('[data-d]')?.dataset.d; if (d === 'fin') $v.close(); if (d === 'imp') { document.body.classList.add('imprime-diploma'); addEventListener('afterprint', () => document.body.classList.remove('imprime-diploma'), { once: true }); print(); } };
}
