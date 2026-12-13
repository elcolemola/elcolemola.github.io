// navidad.js — Personajes, árbol gigante (una luz por cada día de diciembre) y escenas: Papá Noel (25 dic),
// fuegos artificiales (31 dic y 1 ene) y Reyes Magos (6 ene). Solo se descarga en Navidad (fiestas.js lo pide).
// Para probar una escena: ?dia=2026-12-25 · ?dia=2026-12-31 · ?dia=2027-01-06
'use strict';
const NV_B = 'stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const nvGorro = (c = '#e03131') => `<path d="M26 46C28 16 62 0 92 20c12 8 17 20 15 34-8-9-14-11-20-10l3 6z" fill="${c}" ${NV_B}/><rect x="19" y="40" width="82" height="17" rx="8.5" fill="#fff" ${NV_B}/><circle cx="108" cy="58" r="9" fill="#fff" ${NV_B}/>`;
const nvBufanda = (a, b) => `<path d="M28 112c20 12 44 12 64 0l3 14c-22 12-48 12-70 0z" fill="${a}" ${NV_B}/><path d="M76 122l15-4 6 22-16 3z" fill="${b}" ${NV_B}/>`;
const nvOjos = (y, dx = 12, r = 8) => [60 - dx, 60 + dx].map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${NV_B.replace('"4"', '"3"')}/><circle cx="${x + 1.5}" cy="${y + 1}" r="${r * 0.48}" fill="#1d1b2c"/><circle cx="${x + 3}" cy="${y - 1}" r="1.3" fill="#fff"/>`).join('');
const NV_CARAS = {
  noel: ['Papá Noel', '¡Jo, jo, jo! ¿Os estáis portando bien?', `<ellipse cx="60" cy="76" rx="35" ry="30" fill="#f8cda6" ${NV_B}/><path d="M25 68c-10 44 14 66 35 70 21-4 45-26 35-70-6 14-17 18-35 17-18 1-29-3-35-17z" fill="#fff" ${NV_B}/><path d="M51 104q9 10 18 0z" fill="#b3261e" ${NV_B.replace('"4"', '"3"')}/><path d="M60 90c-8-7-20-4-25 5 9 5 19 5 25-1 6 6 16 6 25 1-5-9-17-12-25-5z" fill="#fff" ${NV_B.replace('"4"', '"3"')}/>${nvOjos(69, 12, 6)}<circle cx="60" cy="82" r="7" fill="#f08c7a" ${NV_B.replace('"4"', '"3"')}/>${nvGorro()}`],
  reno: ['El reno', '¡Mi nariz es la luz del trineo!', `<path d="M36 44C20 36 14 20 16 6M22 28L6 24M84 44c16-8 22-24 20-38M98 28l16-4" fill="none" stroke="#1d1b2c" stroke-width="13" stroke-linecap="round"/><path d="M36 44C20 36 14 20 16 6M22 28L6 24M84 44c16-8 22-24 20-38M98 28l16-4" fill="none" stroke="#c99655" stroke-width="6" stroke-linecap="round"/><path d="M30 66C14 54 4 60 4 70c8 10 18 10 28 8zM90 66c16-12 26-6 26 4-8 10-18 10-28 8z" fill="#9c6b3c" ${NV_B}/><path d="M60 44c24 0 32 16 30 36-2 12-4 18-4 30 0 16-12 24-26 24s-26-8-26-24c0-12-2-18-4-30-2-20 6-36 30-36z" fill="#a9733f" ${NV_B}/><ellipse cx="60" cy="112" rx="25" ry="21" fill="#e7c79b" ${NV_B}/><path d="M48 120q12 11 24 0" fill="none" ${NV_B}/>${nvOjos(78)}<circle cx="60" cy="103" r="11" fill="#e03131" ${NV_B}/><circle cx="56" cy="99" r="3" fill="#ffc9c9"/><g transform="translate(22 10) scale(.64)">${nvGorro()}</g>`],
  nieve: ['El muñeco de nieve', '¡No me acerques a la calefacción!', `<circle cx="60" cy="86" r="41" fill="#fff" ${NV_B}/><circle cx="46" cy="76" r="5.5" fill="#1d1b2c"/><circle cx="74" cy="76" r="5.5" fill="#1d1b2c"/><path d="M58 84l36 9-36 7c-5-4-5-12 0-16z" fill="#ff922b" ${NV_B}/><path d="M38 100q18 20 38 6" fill="none" stroke="#1d1b2c" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round"/><circle cx="36" cy="92" r="5" fill="#ffb3c1"/>${nvBufanda('#2f9e44', '#e03131')}${nvGorro()}`],
  trasgu: ['El trasgu', '¡Ji, ji! Esta noche os escondo los calcetines.', `<path d="M30 72L2 46c-2 26 8 42 30 44zM90 72l28-26c2 26-8 42-30 44z" fill="#b97a48" ${NV_B}/><path d="M26 66c0-16 14-22 34-22s34 6 34 22c0 30-10 48-34 66-24-18-34-36-34-66z" fill="#cd8f5c" ${NV_B}/><path d="M36 69q9-9 18-3M84 64q-9-8-18-2" fill="none" ${NV_B}/>${nvOjos(80, 14, 7)}<path d="M60 82c8 6 10 14 0 16-8 0-8-8 0-16z" fill="#b97a48" ${NV_B.replace('"4"', '"3"')}/><path d="M42 104c12 7 24 7 36 0-2 13-9 18-18 18s-16-5-18-18z" fill="#b3261e" ${NV_B}/><path d="M54 108h12v6H54z" fill="#fff"/><circle cx="36" cy="96" r="5" fill="#f08c5a"/><circle cx="84" cy="96" r="5" fill="#f08c5a"/>${nvGorro()}`],
  pinguino: ['El pingüino', '¡Brrr! ¡Qué a gusto se está en invierno!', `<path d="M60 40c30 0 42 20 42 46s-14 44-42 44-42-18-42-44 12-46 42-46z" fill="#2b3350" ${NV_B}/><path d="M60 72c-6-14-32-12-32 12 0 20 14 34 32 34s32-14 32-34c0-24-26-26-32-12z" fill="#fff"/>${nvOjos(82, 13, 7)}<path d="M46 94q14-9 28 0-6 14-14 14t-14-14z" fill="#ff922b" ${NV_B}/><circle cx="38" cy="99" r="5" fill="#ffb3c1"/><circle cx="82" cy="99" r="5" fill="#ffb3c1"/>${nvBufanda('#e03131', '#fff')}${nvGorro()}`],
  oso: ['La osa asturiana', '¡Despertadme cuando haya turrón!', `<circle cx="24" cy="54" r="15" fill="#7a4a26" ${NV_B}/><circle cx="96" cy="54" r="15" fill="#7a4a26" ${NV_B}/><circle cx="60" cy="86" r="41" fill="#8f5a30" ${NV_B}/><ellipse cx="60" cy="101" rx="22" ry="17" fill="#e7c79b" ${NV_B}/>${nvOjos(78, 15, 7)}<ellipse cx="60" cy="94" rx="9" ry="6.5" fill="#1d1b2c"/><path d="M50 106q10 9 20 0" fill="none" ${NV_B.replace('"4"', '"3"')}/>${nvBufanda('#1f6fb2', '#f7c531')}${nvGorro()}`],
  galleta: ['La galleta de jengibre', '¡Corre, corre, que no me pillas!', `<circle cx="60" cy="86" r="40" fill="#c9803f" ${NV_B}/><circle cx="60" cy="86" r="33" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="7 6" stroke-linecap="round"/><circle cx="47" cy="80" r="5.5" fill="#1d1b2c"/><circle cx="73" cy="80" r="5.5" fill="#1d1b2c"/><path d="M42 95q18 18 36 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="93" r="5" fill="#ff8787"/><circle cx="82" cy="93" r="5" fill="#ff8787"/>${nvGorro('#2f9e44')}`],
  elfa: ['La elfa', '¡Ya he envuelto 3.482 regalos!', `<path d="M24 62c-12 30-8 54 2 64h68c10-10 14-34 2-64z" fill="#e8590c" ${NV_B}/><path d="M32 82L6 70c2 18 10 26 26 24zM88 82l26-12c-2 18-10 26-26 24z" fill="#f8cda6" ${NV_B}/><ellipse cx="60" cy="86" rx="33" ry="36" fill="#f8cda6" ${NV_B}/><path d="M27 78c4-20 20-26 33-26s30 6 33 26c-12-4-18-10-22-16-8 10-24 16-44 16z" fill="#e8590c" ${NV_B}/>${nvOjos(88, 13, 7)}<path d="M46 105q14 14 28 0z" fill="#fff" ${NV_B.replace('"4"', '"3"')}/><path d="M60 94v4" ${NV_B.replace('"4"', '"3"')}/><circle cx="38" cy="100" r="4.5" fill="#ff9f9f"/><circle cx="82" cy="100" r="4.5" fill="#ff9f9f"/>${nvGorro('#2f9e44')}`],
};
const nvCara = (k, atr = '') => `<svg viewBox="-2 -4 124 152" aria-hidden="true" ${atr}>${NV_CARAS[k][2]}</svg>`;
const nvBoton = (k, cls = '') => `<button type="button" class="nv-cara ${cls}" data-nv-cara="${k}" aria-label="${NV_CARAS[k][0]}" title="${NV_CARAS[k][0]}">${nvCara(k)}</button>`;
// Figuras que ve todo el mundo en Navidad (t: junto al título, dos a cada lado; a: se asoma por la derecha).
// Si en un dispositivo hay «Mis dibujos», allí salen esos en su lugar.
const NV_FIGURAS = [['donald', 1], ['goofy', 1], ['mickey', 1], ['minnie', 1], ['homer'], ['pluto'], ['grinch', 0, 1]].map(([n, t = 0, a = 0]) => ({ s: `figuras/${n}.webp`, t, a }));
const NV_TITULO = ['noel', 'reno', 'nieve', 'elfa']; // junto al título, dos a cada lado
const NV_RESTO = ['galleta', 'pinguino', 'trasgu', 'oso'];

// ---------- Árbol gigante ----------
// Cada luz se enciende a las 9:30 de su día, con los niños ya en clase. En enero están todas encendidas.
// Para probarlo: ?dia=2026-12-14&hora=09:29 (con ?dia y sin hora, la luz de ese día sale encendida)
const NV_HORA = 9.5 * 3600;
const nvSegundos = () => { // segundos desde medianoche
  const q = new URLSearchParams(location.search), h = (q.get('hora') || '').match(/^(\d\d):(\d\d)$/);
  if (h) return h[1] * 3600 + h[2] * 60 + performance.now() / 1000;
  if (q.get('dia')) return 86399;
  const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
};
const nvLuces = (f) => (f.slice(5, 7) !== '12' ? 31 : +f.slice(8) - (nvSegundos() < NV_HORA ? 1 : 0));
function nvEspera() { // lo que falta para la luz de hoy
  const s = Math.max(0, Math.ceil(NV_HORA - nvSegundos())), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
}
const NV_FILAS = [[178, 1, 0], [226, 2, 34], [288, 3, 68], [352, 4, 112], [418, 4, 96], [484, 5, 148], [550, 6, 196], [616, 6, 205]]; // y, cuántas, mitad del ancho (31 en total)
function nvArbol() {
  const f = diaFiesta(), n = nvLuces(f), enero = f.slice(5, 7) === '01';
  const colores = ['#ff5252', '#ffd43b', '#4dabf7', '#ff922b', '#f783ac', '#b197fc'];
  let d = 0;
  const bolas = NV_FILAS.map(([y, c, w]) => Array.from({ length: c }, (_, i) => {
    d++;
    const x = 450 + (c === 1 ? 0 : -w + (2 * w * i) / (c - 1)), k = colores[d % colores.length], on = d <= n, es = d === n && d === +f.slice(8) && !enero;
    const yy = y + (c > 2 ? 10 * Math.sin((Math.PI * i) / (c - 1)) : 0);
    return `<g class="nv-luz${on ? ' on' : ''}${es ? ' hoy' : ''}" style="--k:${k};--d:${(d * 0.37) % 2}s" data-nv-luz="${d}" role="button" tabindex="0" aria-label="Día ${d} de diciembre${on ? ', encendida' : ', apagada'}">
      ${on ? `<circle class="halo" cx="${x}" cy="${yy}" r="33" fill="${k}"/>` : ''}<rect x="${x - 6}" y="${yy - 28}" width="12" height="10" rx="2" fill="${on ? '#f1c40f' : '#52705c'}" stroke="#1d1b2c" stroke-width="2.5"/><circle cx="${x}" cy="${yy}" r="20" fill="${on ? k : '#21483a'}" stroke="#1d1b2c" stroke-width="3"/><text x="${x}" y="${yy + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="${on ? '#1d1b2c' : '#8fb3a0'}">${d}</text></g>`;
  }).join('')).join('');
  const piso = (a, b, w, c) => { const ondas = 8, p = []; for (let i = 0; i < ondas; i++) { const x0 = 450 + w - (2 * w * i) / ondas, x1 = 450 + w - (2 * w * (i + 1)) / ondas; p.push(`Q${(x0 + x1) / 2} ${b + 26} ${x1} ${b}`); } return `<path d="M450 ${a}L${450 + w} ${b}${p.join('')}Z" fill="${c}" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/>`; };
  const regalo = (x, y, w, h, c, l) => `<g stroke="#1d1b2c" stroke-width="4" stroke-linejoin="round"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/><rect x="${x + w / 2 - 7}" y="${y}" width="14" height="${h}" fill="${l}"/><path d="M${x + w / 2} ${y}c-26-26-34-2 0 0 34-2 26-26 0 0z" fill="${l}"/></g>`;
  const cara = (k, x, y, t) => nvCara(k, `x="${x}" y="${y}" width="${t}" height="${t * 1.22}"`);
  const estrellas = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 197) % 900}" cy="${(i * 89) % 520}" r="${1 + (i % 3)}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`).join('');
  const ultima = n >= 25;
  return `<section class="nv-arbol" id="arbol"><h2 class="seccion">🎄 El árbol de Navidad gigante</h2>
    <p class="nv-arbol-txt">${!enero && n < +f.slice(8) ? `⏰ La luz <b>${n + 1}</b> se enciende hoy a las <b>9:30</b>. Faltan <b id="nv-espera">${nvEspera()}</b>.` : enero || n === 31 ? '¡Todas las luces están encendidas!' : `Cada día de diciembre se enciende una luz. Hoy, la <b>${n}</b>${n < 25 ? '. El día 25 brillará la estrella.' : '. ¡Y la estrella ya brilla!'}`} Toca una luz encendida para ver su sorpresa.</p>
    <div class="nv-marco"><svg viewBox="0 0 900 800" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Árbol de Navidad con ${n} de 31 luces encendidas">
      <rect width="900" height="800" fill="#14234a"/>${estrellas}<circle cx="775" cy="115" r="46" fill="#fff3bf"/><circle cx="757" cy="103" r="40" fill="#14234a"/>
      <path d="M0 690Q180 610 420 680T900 650V800H0z" fill="#cfe3fb"/><path d="M0 730Q240 680 470 725T900 715V800H0z" fill="#fff"/>
      <rect x="418" y="660" width="64" height="86" fill="#8f5a30" stroke="#1d1b2c" stroke-width="5"/>
      ${piso(400, 676, 290, '#1f7a43')}${piso(268, 530, 235, '#25894c')}${piso(170, 400, 180, '#2b9a56')}${piso(80, 268, 112, '#35ab62')}
      <g class="nv-estrella${ultima ? ' on' : ''}"><circle class="halo" cx="450" cy="78" r="82" fill="#ffe066"/><path d="M450 18l18 39 43 5-32 29 9 42-38-21-38 21 9-42-32-29 43-5z" fill="${ultima ? '#ffd43b' : '#7d8a6a'}" stroke="#1d1b2c" stroke-width="5" stroke-linejoin="round"/></g>
      ${bolas}
      ${cara('oso', 20, 575, 135)}<g class="nv-ancho">${cara('elfa', 128, 640, 110)}${cara('nieve', 745, 580, 135)}${cara('trasgu', 668, 645, 105)}</g>
      ${regalo(300, 700, 70, 58, '#e03131', '#ffd43b')}${regalo(378, 718, 54, 44, '#4dabf7', '#fff')}${regalo(500, 704, 76, 56, '#9b5de5', '#ffd43b')}${regalo(584, 724, 46, 38, '#2ec27e', '#ff5252')}
    </svg></div></section>`;
}

// ---------- Escenas a pantalla completa ----------
const nvEscenaDe = (f = diaFiesta()) => ({ '12-25': 'noel', '12-31': 'fuegos', '01-01': 'fuegos', '01-06': 'reyes' }[f.slice(5)] || null);
const NV_ESC_BOTON = { noel: '🎅 ¡Ver a Papá Noel!', fuegos: '🎆 ¡Ver los fuegos artificiales!', reyes: '👑 ¡Ver a los Reyes Magos!' };
const nvPata = (x, y, h, a, c) => `<path d="M${x} ${y}l${a} ${h}" stroke="#1d1b2c" stroke-width="15" stroke-linecap="round"/><path d="M${x} ${y}l${a} ${h}" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`;
const nvRenoVolando = (x, y) => `<g transform="translate(${x} ${y})">${nvPata(28, 62, 26, -18, '#9c6b3c')}${nvPata(40, 64, 28, -10, '#9c6b3c')}${nvPata(86, 62, 24, 20, '#9c6b3c')}${nvPata(96, 58, 18, 26, '#9c6b3c')}<ellipse cx="62" cy="52" rx="46" ry="24" fill="#a9733f" ${NV_B}/><path d="M18 44q-12-8-10-16 10 2 16 12z" fill="#fff" ${NV_B}/><path d="M88 44l18-32 22 10-18 36z" fill="#a9733f" ${NV_B}/><path d="M108 2c-8-12-8-22-4-30M103-14l-14-6M120 2c2-14 8-20 16-26M126-14l16 2" fill="none" stroke="#1d1b2c" stroke-width="5" stroke-linecap="round"/><ellipse cx="126" cy="18" rx="24" ry="17" fill="#b98048" ${NV_B}/><circle cx="124" cy="12" r="3.5" fill="#1d1b2c"/><circle cx="149" cy="20" r="8" fill="#e03131" ${NV_B}/><path d="M86 34l14 42" stroke="#e03131" stroke-width="8"/></g>`;
const NV_TRINEO = `<svg viewBox="-10 -60 640 270" aria-hidden="true"><path d="M190 70Q300 60 560 40M190 84Q290 96 400 64" fill="none" stroke="#6b3e1d" stroke-width="5"/>${nvRenoVolando(270, 30)}${nvRenoVolando(450, 4)}
  <path d="M30 44q-34-74 14-84 42-4 46 60z" fill="#8d5524" ${NV_B}/>${['#4dabf7', '#ffd43b', '#f783ac'].map((c, i) => `<rect x="${24 + i * 22}" y="${-6 - (i % 2) * 20}" width="30" height="34" rx="4" fill="${c}" ${NV_B}/>`).join('')}
  <path d="M106 96c-6-50 8-72 36-72s42 26 36 72z" fill="#e03131" ${NV_B}/><path d="M166 52l36 14" stroke="#1d1b2c" stroke-width="25" stroke-linecap="round"/><path d="M166 52l34 13" stroke="#e03131" stroke-width="17" stroke-linecap="round"/><circle cx="206" cy="68" r="10" fill="#fff" ${NV_B}/>
  <svg x="98" y="-56" width="88" height="108" viewBox="-2 -4 124 152">${NV_CARAS.noel[2]}</svg>
  <path d="M4 40c0 60 30 84 70 84h110c24 0 36-20 34-46-24 8-34 4-60 4-60 0-70-6-90-42-16-18-64-24-64 0z" fill="#c92a2a" ${NV_B}/><path d="M18 60c10 34 30 46 60 46h110" fill="none" stroke="#ffd43b" stroke-width="6" stroke-linecap="round"/>
  <path d="M60 124v22M170 124v22M14 146h196q30 0 30-30" fill="none" stroke="#1d1b2c" stroke-width="15" stroke-linecap="round"/><path d="M60 124v22M170 124v22M14 146h196q30 0 30-30" fill="none" stroke="#ffd43b" stroke-width="7" stroke-linecap="round"/></svg>`;
const nvRegalo = (c, l) => `<svg viewBox="0 0 60 64" aria-hidden="true"><g ${NV_B}><rect x="5" y="22" width="50" height="38" rx="4" fill="${c}"/><rect x="24" y="22" width="12" height="38" fill="${l}"/><path d="M30 22C6-2-2 20 30 22c32-2 24-24 0 0z" fill="${l}"/></g></svg>`;
function nvRey({ manto, piel, barba, corona, don }) { // un rey sobre su camello, mirando a la derecha
  const p = '#d9a860';
  return `<svg viewBox="0 -40 260 330" aria-hidden="true"><g class="nv-patas">${nvPata(64, 190, 84, -6, '#c08f48')}${nvPata(166, 190, 84, 8, '#c08f48')}${nvPata(82, 194, 82, 10, p)}${nvPata(150, 194, 82, -8, p)}</g>
    <path d="M40 150q-20 10-18 44" fill="none" stroke="#1d1b2c" stroke-width="6" stroke-linecap="round"/>
    <path d="M40 176c-8-36 20-50 44-50 8-30 46-30 56 0 22 2 34 14 42 26 14-8 14-34 18-58l28 4c-2 50-10 92-46 108-40 14-128 14-142-30z" fill="${p}" ${NV_B}/>
    <path d="M196 98c-4-20 8-34 26-32 22 2 34 16 32 28-4 12-30 12-44 8z" fill="${p}" ${NV_B}/><path d="M202 72l-4-16 14 10z" fill="${p}" ${NV_B}/><circle cx="220" cy="80" r="4" fill="#1d1b2c"/><path d="M232 94q10 2 18-4" fill="none" ${NV_B.replace('"4"', '"3"')}/>
    <path d="M78 128h70l10 48H68z" fill="#c2255c" ${NV_B}/><path d="M70 168h86" stroke="#ffd43b" stroke-width="7" stroke-dasharray="3 8" stroke-linecap="round"/>
    <path d="M82 134c-4-46 8-70 30-70s36 24 32 70q-32 12-62 0z" fill="${manto}" ${NV_B}/><path d="M112 68v66" stroke="#fff" stroke-width="9"/>
    <path d="M128 92l36 12" stroke="#1d1b2c" stroke-width="23" stroke-linecap="round"/><path d="M128 92l34 11" stroke="${manto}" stroke-width="15" stroke-linecap="round"/><circle cx="168" cy="105" r="8" fill="${piel}" ${NV_B}/>${don}
    <circle cx="112" cy="40" r="27" fill="${piel}" ${NV_B}/><path d="M85 40c0 36 14 48 28 50 14-4 26-16 26-50-8 12-16 14-26 14s-20-2-28-14z" fill="${barba}" ${NV_B}/><path d="M106 62q7 6 14 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="106" cy="38" r="3.6" fill="#1d1b2c"/><circle cx="124" cy="38" r="3.6" fill="#1d1b2c"/>
    <path d="M84 22l-5-34 17 14 16-22 16 22 17-14-5 34z" fill="#ffd43b" ${NV_B}/><circle cx="112" cy="10" r="5" fill="${corona}" ${NV_B.replace('"4"', '"2.5"')}/></svg>`;
}
const nvDones = (c) => `<g transform="translate(158 66)"><rect x="0" y="12" width="32" height="24" rx="4" fill="${c}" ${NV_B}/><path d="M0 14q16-20 32 0z" fill="#ffd43b" ${NV_B}/></g>`;
const NV_REYES = [
  { manto: '#7048e8', piel: '#f3c9a5', barba: '#f1f3f5', corona: '#e03131', don: nvDones('#f59f00') },
  { manto: '#2f9e44', piel: '#f0bd93', barba: '#b5651d', corona: '#4dabf7', don: nvDones('#e64980') },
  { manto: '#e8590c', piel: '#7b4a2b', barba: '#2b1d16', corona: '#2ec27e', don: nvDones('#1c7ed6') },
];
const NV_ESTRELLA = '<svg class="nv-cometa" viewBox="0 0 520 300" aria-hidden="true"><defs><linearGradient id="nv-cola" x1="0" x2="1"><stop offset="0" stop-color="#ffe066" stop-opacity="0"/><stop offset="1" stop-color="#ffe066"/></linearGradient><radialGradient id="nv-luz"><stop offset="0" stop-color="#fff3bf" stop-opacity=".9"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></radialGradient></defs><path d="M0 40Q200 60 380 130L372 190Q180 120 0 40z" fill="url(#nv-cola)"/><path d="M40 130Q200 130 380 150L370 180Q200 170 40 130z" fill="url(#nv-cola)" opacity=".7"/><circle cx="380" cy="160" r="135" fill="url(#nv-luz)"/><path d="M380 62l24 66 70 3-55 43 19 68-58-39-58 39 19-68-55-43 70-3z" fill="#ffd43b" stroke="#1d1b2c" stroke-width="6" stroke-linejoin="round"/></svg>';

let nvParar = null;
function nvEscena(tipo) {
  nvParar?.();
  const f = diaFiesta(), anyo = +f.slice(0, 4) + (f.slice(5, 7) === '12' ? 1 : 0);
  const T = {
    noel: ['¡Feliz Navidad!', '¡Jo, jo, jo! Papá Noel ha pasado por el cole.'],
    fuegos: [`¡Feliz ${anyo}!`, 'Que este año aprendáis mucho, juguéis todavía más y cumpláis vuestros sueños. ¡Feliz año nuevo, chicos y chicas!'],
    reyes: ['¡Feliz día de Reyes!', 'Melchor, Gaspar y Baltasar han seguido la estrella hasta vuestro cole.'],
  }[tipo];
  const $d = document.createElement('dialog');
  $d.className = `nv-escena ${tipo}`;
  $d.setAttribute('aria-label', T[0]);
  $d.innerHTML = `${tipo === 'fuegos' ? '<canvas aria-hidden="true"></canvas>' : `<div class="nv-cielo" aria-hidden="true">${Array.from({ length: 50 }, (_, i) => `<i style="left:${(i * 61) % 100}%;top:${(i * 37) % 70}%;--t:${2 + (i % 3)}px"></i>`).join('')}</div><div class="nv-suelo"></div>`}
    ${tipo === 'reyes' ? `${NV_ESTRELLA}<div class="nv-reyes">${NV_REYES.map(nvRey).join('')}</div>` : ''}${tipo === 'noel' ? `<div class="nv-trineo">${NV_TRINEO}</div>` : ''}
    <div class="nv-texto"><h2>${T[0]}</h2><p>${T[1]}</p><button type="button" class="boton principal">Entrar en la web</button></div>`;
  document.body.append($d);
  $d.showModal();
  let vivo = true;
  const cerrar = () => { if (!vivo) return; vivo = false; nvParar = null; $d.remove(); };
  nvParar = cerrar;
  $d.addEventListener('close', cerrar);
  $d.addEventListener('cancel', cerrar);
  $d.querySelector('button').onclick = cerrar;
  $d.querySelector('button').focus();
  const anima = (el, k, o) => el.animate(k, { fill: 'both', ...o });
  anima($d.querySelector('.nv-texto'), [{ opacity: 0, transform: 'translate(-50%,30px) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { duration: 900, delay: tipo === 'fuegos' ? 900 : 2200, easing: 'cubic-bezier(.2,.8,.3,1.3)' });
  if (tipo === 'noel') {
    const $t = $d.querySelector('.nv-trineo'), cs = [['#e03131', '#ffd43b'], ['#4dabf7', '#fff'], ['#2ec27e', '#ff5252'], ['#9b5de5', '#ffd43b'], ['#ff922b', '#fff']];
    const volar = (vuelta) => {
      if (!vivo) return;
      const w = innerWidth, ancho = $t.offsetWidth, alto = vuelta % 2 ? innerHeight * 0.14 : innerHeight * 0.04, dur = 8500;
      const a = anima($t, [0, 0.25, 0.5, 0.75, 1].map((p, i) => ({ transform: `translate(${-ancho + (w + ancho * 1.1) * p}px,${alto + (i % 2 ? 26 : 0)}px) rotate(${i % 2 ? 3 : -4}deg)` })), { duration: dur, easing: 'linear' });
      const t = setInterval(() => {
        if (!vivo) return clearInterval(t);
        const r = $t.getBoundingClientRect(), x = r.left + r.width * 0.12;
        if (x < 0 || x > w - 40 || $d.querySelectorAll('.nv-regalo').length > 60) return;
        const g = document.createElement('div'), tam = 34 + Math.random() * 34, suelo = innerHeight - tam - 8 - Math.random() * innerHeight * 0.1, giro = Math.random() * 60 - 30;
        g.className = 'nv-regalo'; g.style.width = `${tam}px`;
        g.innerHTML = nvRegalo(...cs[Math.floor(Math.random() * cs.length)]);
        $d.querySelector('.nv-suelo').after(g);
        anima(g, [{ transform: `translate(${x}px,${r.top + r.height * 0.5}px) rotate(0)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x + giro}px,${suelo}px) rotate(${giro * 8}deg)`, offset: 0.75, easing: 'ease-out' }, { transform: `translate(${x + giro * 1.3}px,${suelo - 30}px) rotate(${giro * 4}deg)`, offset: 0.87, easing: 'ease-in' }, { transform: `translate(${x + giro * 1.5}px,${suelo}px) rotate(${giro / 3}deg)` }], { duration: 2300 });
      }, 260);
      a.onfinish = () => { clearInterval(t); setTimeout(() => volar(vuelta + 1), 1200); };
    };
    volar(0);
  }
  if (tipo === 'reyes') {
    anima($d.querySelector('.nv-cometa'), [{ transform: 'translate(-110vw,-10vh)' }, { transform: 'none' }], { duration: 4500, easing: 'cubic-bezier(.2,.7,.3,1)' });
    $d.querySelector('.nv-cometa').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.25) drop-shadow(0 0 24px #ffe066)' }], { duration: 1400, direction: 'alternate', iterations: Infinity });
    [...$d.querySelectorAll('.nv-reyes > svg')].forEach((s, i) => {
      anima(s, [{ transform: 'translateX(-115vw)' }, { transform: 'none' }], { duration: 8000, delay: (2 - i) * 500, easing: 'cubic-bezier(.3,.5,.5,1)' });
      s.firstElementChild.animate([{ transform: 'skewX(-5deg)' }, { transform: 'skewX(5deg)' }], { duration: 480, direction: 'alternate', iterations: 18, easing: 'ease-in-out' });
    });
  }
  if (tipo === 'fuegos') nvFuegos($d.querySelector('canvas'), () => vivo);
}
function nvFuegos(cv, vivo) {
  const x = cv.getContext('2d'), P = [], cohetes = [], cs = ['#ff5252', '#ffd43b', '#4dabf7', '#69db7c', '#f783ac', '#b197fc', '#ffa94d', '#ffffff'];
  let W, H, antes = performance.now(), prox = 0;
  const medir = () => { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = '#0b1030'; x.fillRect(0, 0, W, H); };
  medir(); addEventListener('resize', medir);
  const estalla = (c) => {
    const n = 90, dos = Math.random() < 0.4 ? cs[Math.floor(Math.random() * cs.length)] : c.c, v = 120 + Math.random() * 120, anillo = Math.random() < 0.3;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = v * (anillo ? 1 : Math.sqrt(Math.random())); P.push({ x: c.x, y: c.y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, d: 1.3 + Math.random() * 0.9, c: i % 2 ? c.c : dos }); }
  };
  (function pinta(ahora) {
    if (!vivo()) { removeEventListener('resize', medir); return; }
    const dt = Math.min(0.04, Math.max(0, (ahora - antes) / 1000)); antes = ahora;
    x.globalAlpha = 1; x.fillStyle = 'rgba(11,16,48,.2)'; x.fillRect(0, 0, W, H);
    if ((prox -= dt) <= 0) { cohetes.push({ x: W * (0.12 + Math.random() * 0.76), y: H, vy: -H * (0.75 + Math.random() * 0.3), meta: H * (0.12 + Math.random() * 0.33), c: cs[Math.floor(Math.random() * cs.length)] }); prox = 0.45 + Math.random() * 0.6; }
    for (let i = cohetes.length - 1; i >= 0; i--) { const c = cohetes[i]; c.y += c.vy * dt; x.fillStyle = '#ffe8a3'; x.fillRect(c.x - 1.5, c.y, 3, 10); if (c.y <= c.meta) { estalla(c); cohetes.splice(i, 1); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.d) { P.splice(i, 1); continue; } p.vx *= 1 - 1.1 * dt; p.vy = p.vy * (1 - 1.1 * dt) + 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - p.t / p.d; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 2.3, 0, 7); x.fill(); }
    requestAnimationFrame(pinta);
  })(antes);
}
// Al abrir la web ese día sale sola una vez. Si el dispositivo pide menos movimiento, solo con el botón.
function nvEscenaDelDia() {
  const t = nvEscenaDe(), f = diaFiesta();
  if (!t || !fiestaActiva() || Nube.isAdmin() || pref.get('escena-vista', '') === f || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('dialog[open]')) return;
  pref.set('escena-vista', f);
  nvEscena(t);
}
function nvVerArbol() {
  const ir = () => document.getElementById('arbol')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (document.getElementById('arbol')) return ir();
  location.hash = '#/';
  setTimeout(ir, 350);
}
// Con la web abierta, la luz se enciende sola a su hora, con confeti
let nvAntes = null;
setInterval(() => {
  const $a = document.getElementById('arbol'), f = diaFiesta(), n = nvLuces(f), antes = nvAntes;
  nvAntes = [f, n].join();
  if (!$a || !enNavidad()) return;
  const $e = document.getElementById('nv-espera');
  if ($e) $e.textContent = nvEspera();
  if (!antes || antes === nvAntes) return;
  const $n = document.createElement('div'); $n.innerHTML = nvArbol(); // sin tocar el título, que puede llevar figuras
  ['.nv-arbol-txt', '.nv-marco'].forEach((s) => $a.querySelector(s).replaceWith($n.querySelector(s)));
  const [fa, na] = antes.split(',');
  if (fa === f && n > +na && f.slice(5, 7) === '12') {
    confeti();
    toast(`💡 ¡Se ha encendido la luz ${n}!${n === 25 ? ' ¡Y la estrella!' : ''}`);
    document.querySelector(`[data-nv-luz="${n}"] .halo`)?.animate([{ r: '0px', opacity: 1 }, { r: '95px', opacity: 0.8 }, { r: '33px', opacity: 0.6 }], { duration: 1600, easing: 'ease-out' });
  }
}, 1000);
function nvPulsarLuz(g) {
  const d = +g.dataset.nvLuz, f = diaFiesta();
  if (!g.classList.contains('on')) { toast(`🔒 La luz ${d} se enciende ${d === +f.slice(8) ? 'hoy' : `el ${d} de diciembre`} a las 9:30.`); return; }
  abrirSorpresa(`${f.slice(5, 7) === '01' ? +f.slice(0, 4) - 1 : f.slice(0, 4)}-12-${String(d).padStart(2, '0')}`);
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-nv-cara]'), l = e.target.closest('[data-nv-luz]');
  if (c) {
    toast(`${NV_CARAS[c.dataset.nvCara][0]}: «${NV_CARAS[c.dataset.nvCara][1]}»`);
    c.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-12deg) scale(1.15)' }, { transform: 'translateY(0) rotate(8deg)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
  } else if (l) nvPulsarLuz(l);
  else if (e.target.closest('[data-nv-arbol]')) nvVerArbol();
  else if (e.target.closest('[data-nv-escena]')) nvEscena(nvEscenaDe());
});
document.addEventListener('keydown', (e) => { const l = e.target.closest?.('[data-nv-luz]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nvPulsarLuz(l); } });
