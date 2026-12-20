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
const nvPref = { get: (k, d) => (ensayo ? ensayo.p[k] ?? d : pref.get(k, d)), set: (k, v) => { if (ensayo) ensayo.p[k] = v; else pref.set(k, v); } }; // en un ensayo no se guarda nada
const nvSegundos = () => { // segundos desde medianoche
  if (ensayo) return ensayo.seg + (performance.now() - ensayo.t0) / 1000;
  const q = new URLSearchParams(location.search), h = (q.get('hora') || '').match(/^(\d\d):(\d\d)$/);
  if (h) return h[1] * 3600 + h[2] * 60 + performance.now() / 1000;
  if (q.get('dia')) return 86399;
  const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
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
    return `<g class="nv-luz${on ? ' on' : ''}${es ? ' hoy' : ''}${tengo(`a${d}`) ? ' hecha' : ''}" style="--k:${k};--d:${(d * 0.37) % 2}s" data-nv-luz="${d}" role="button" tabindex="0" aria-label="Día ${d} de diciembre${on ? ', encendida' : ', apagada'}">
      ${on ? `<circle class="halo" cx="${x}" cy="${yy}" r="46" fill="url(#nv-h${d % colores.length})"/>` : ''}<path d="M${x} ${yy - 25}v-5a4 4 0 1 1 4-4" fill="none" stroke="#d9b650" stroke-width="1.8"/><rect x="${x - 6.5}" y="${yy - 27}" width="13" height="8" rx="2" fill="url(#nv-oro)"/><circle cx="${x}" cy="${yy}" r="21" fill="${on ? k : '#24423f'}"/><ellipse class="vidrio" cx="${x}" cy="${yy}" rx="21" ry="21" fill="url(#nv-vidrio)"/><ellipse class="vidrio" cx="${x - 7}" cy="${yy - 11}" rx="7" ry="4" fill="#fff" opacity="${on ? 0.75 : 0.3}" transform="rotate(-32 ${x - 7} ${yy - 11})"/><text x="${x}" y="${yy + 7.5}" text-anchor="middle" font-size="20" font-weight="700">${d}</text><path class="nv-hecha" d="M${x + 8} ${yy + 14}l5 5 9-11"/></g>`;
  }).join('')).join('');
  const fig = (k, x, y, w, h, extra = '') => `<g class="nv-figura${extra}" data-nv-cara="${k}" role="button" tabindex="0" aria-label="${NV_CARAS[k][0]}"><image href="figuras/nv-${k}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/></g>`;
  // luces pequeñas repartidas por las ramas y algunas estrellas que parpadean (el paisaje es figuras/arbol.webp)
  const suerte = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
  const mini = n ? Array.from({ length: 90 }, (_, i) => { const q = Math.sqrt(0.03 + 0.97 * suerte(i)), w = (suerte(i + 200) * 2 - 1) * (12 + q * 262), y = 104 + q * 560 + Math.abs(w) * 0.1; return `<circle cx="${(450 + w).toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.8 + suerte(i + 90) * 1.3).toFixed(1)}" style="--d:${(-4 * suerte(i + 50)).toFixed(2)}s"/>`; }).join('') : '';
  const estrellas = Array.from({ length: 16 }, (_, i) => `<circle cx="${Math.round(suerte(i + 400) * 900)}" cy="${Math.round(suerte(i + 500) * 330)}" r="1.6" style="--d:${(-4 * suerte(i + 600)).toFixed(2)}s"/>`).join('');
  const ultima = n >= 25;
  return `<section class="nv-arbol" id="arbol"><h2 class="seccion">🎄 El árbol de Navidad gigante</h2>
    <p class="nv-arbol-txt">${!enero && n < +f.slice(8) ? `⏰ La luz <b>${n + 1}</b> se enciende hoy a las <b>9:30</b>. Faltan <b id="nv-espera">${nvEspera()}</b>.` : enero || n === 31 ? '¡Todas las luces están encendidas!' : `Cada día de diciembre se enciende una luz. Hoy, la <b>${n}</b>${n < 25 ? '. El día 25 brillará la estrella.' : '. ¡Y la estrella ya brilla!'}`} Cada luz encendida guarda un reto de 5.º: si aciertas, ganas una pegatina.${nvDiaRegalo(f) ? ` <b>🎁 ${nvDiaRegalo(f) === 'r' ? 'Los Reyes han dejado' : 'Papá Noel ha dejado'} regalos: tócalos para abrirlos.</b>` : ''}${n ? ' <button type="button" class="boton peque nv-ver" data-nv-encender>✨ Ver cómo se enciende</button>' : ''} <a class="boton peque nv-ver" id="arbol-peg" href="#/libreta">📒 Mi libreta (${cuantas()})</a></p>
    <div class="nv-marco"><svg viewBox="0 0 900 800" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Árbol de Navidad con ${n} de 31 luces encendidas">
      <defs>${colores.map((k, i) => `<radialGradient id="nv-h${i}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="${k}" stop-opacity=".75"/><stop offset="1" stop-color="${k}" stop-opacity="0"/></radialGradient>`).join('')}
        <radialGradient id="nv-vidrio" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity=".06"/><stop offset=".75" stop-color="#05102a" stop-opacity=".16"/><stop offset="1" stop-color="#05102a" stop-opacity=".6"/></radialGradient>
        <linearGradient id="nv-oro"><stop offset="0" stop-color="#9a7320"/><stop offset=".4" stop-color="#ffe9a8"/><stop offset="1" stop-color="#8a6415"/></linearGradient>
        <radialGradient id="nv-brillo-e"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd95e" stop-opacity=".55"/><stop offset="1" stop-color="#ffc21a" stop-opacity="0"/></radialGradient></defs>
      <image href="figuras/arbol.webp" width="900" height="800" preserveAspectRatio="none"/><g class="nv-mini fria">${estrellas}</g><g class="nv-mini">${mini}</g>
      <g class="nv-estrella${ultima ? ' on' : ''}"><circle class="halo" cx="450" cy="78" r="120" fill="url(#nv-brillo-e)"/>${Array.from({ length: 10 }, (_, i) => { const p = (k) => { const q = ((k - 2.5) * Math.PI) / 5, z = k % 2 ? 19 : 46; return `${(450 + Math.cos(q) * z).toFixed(1)} ${(78 + Math.sin(q) * z).toFixed(1)}`; }; const cs = ultima ? ['#fff3b0', '#f2b21b'] : ['#b9ad84', '#6f6748']; return `<path d="M450 78L${p(i)}L${p(i + 1)}z" fill="${cs[i % 2]}"/>`; }).join('')}</g>
      ${bolas}
      ${nvRegalosArbol(f)}
      ${fig('pinguino', 32, 636, 92, 127, ' nv-ancho')}${fig('oso', 108, 560, 168, 202)}${fig('nieve', 640, 512, 172, 241)}
    </svg></div></section>`;
}

// ---------- Escenas a pantalla completa ----------
const nvEscenaDe = (f = diaFiesta()) => ({ '12-25': 'noel', '12-31': nvSegundos() < NV_CAMPANADAS + 37 ? 'campanadas' : 'fuegos', '01-01': 'fuegos', '01-06': 'reyes' }[f.slice(5)] || null);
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
  if (tipo === 'campanadas') return nvPuertaDelSol();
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
  const cerrar = () => { if (!vivo) return; vivo = false; nvParar = null; $d.remove(); document.dispatchEvent(new Event('nv-cerrada')); };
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
  if (tipo === 'fuegos') nvFuegos($d.querySelector('canvas'), () => vivo, String(anyo));
}
function nvFuegos(cv, vivo, texto = '') { // «texto»: de vez en cuando, los cohetes lo escriben en el cielo
  const x = cv.getContext('2d'), P = [], cohetes = [], cs = ['#ff5252', '#ffd43b', '#4dabf7', '#69db7c', '#f783ac', '#b197fc', '#ffa94d', '#ffffff'];
  let W, H, antes = performance.now(), prox = 0, proxT = 0.6;
  const escribe = () => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), an = Math.min(W * 0.86, 820), al = an * 0.36; c.width = an; c.height = al;
    g.font = `800 ${al * 0.95}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, an / 2, al / 2, an);
    const b = g.getImageData(0, 0, c.width, c.height), paso = Math.max(6, Math.round(an / 110));
    for (let y = 0; y < b.height; y += paso) for (let z = 0; z < b.width; z += paso) if (b.data[(y * b.width + z) * 4 + 3] > 130) P.push({ x: W / 2, y: H * 0.2, x0: W / 2, y0: H * 0.2, tx: (W - an) / 2 + z, ty: H * 0.2 - al / 2 + y, t: 0, d: 4.2 + Math.random() * 0.8, c: cs[Math.floor((z / an) * 4) + (Math.random() < 0.25 ? 4 : 0)] });
  };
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
    if (texto && (proxT -= dt) <= 0) { escribe(); proxT = 7.5; }
    for (let i = cohetes.length - 1; i >= 0; i--) { const c = cohetes[i]; c.y += c.vy * dt; x.fillStyle = '#ffe8a3'; x.fillRect(c.x - 1.5, c.y, 3, 10); if (c.y <= c.meta) { estalla(c); cohetes.splice(i, 1); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.d) { P.splice(i, 1); continue; } if (p.tx !== undefined) { const q = 1 - Math.pow(1 - Math.min(1, p.t / 0.9), 3); p.x = p.x0 + (p.tx - p.x0) * q; p.y = p.y0 + (p.ty - p.y0) * q + Math.max(0, p.t - 3.2) ** 2 * 22; x.globalAlpha = Math.min(1, (p.d - p.t) * 1.2); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 2.6, 0, 7); x.fill(); continue; } p.vx *= 1 - 1.1 * dt; p.vy = p.vy * (1 - 1.1 * dt) + 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = 1 - p.t / p.d; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 2.3, 0, 7); x.fill(); }
    requestAnimationFrame(pinta);
  })(antes);
}
// Al abrir la web ese día sale sola una vez. Si el dispositivo pide menos movimiento, solo con el botón.
function nvEscenaDelDia() {
  const t = nvEscenaDe(), f = diaFiesta();
  if (!t || t === 'campanadas' || nvPref.get('campanadas-vistas', '') === f || !fiestaActiva() || Nube.isAdmin() || nvPref.get('escena-vista', '') === f || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('dialog[open]')) return;
  nvPref.set('escena-vista', f);
  nvEscena(t);
}
function nvVerArbol() {
  const ir = () => document.getElementById('arbol')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (document.getElementById('arbol')) return ir();
  location.hash = '#/';
  setTimeout(ir, 350);
}
// ---------- Encendido de la luz del día ----------
// Se hace de noche, una estrella fugaz baja en espiral desde la punta del árbol despertando las luces de los días
// anteriores y, al llegar a la de hoy, la enciende con un destello que recorre todo el árbol.
// Se ve a las 9:30 si el árbol está en pantalla; si no, la primera vez que se llega al árbol ese día.
// En equipos con «reducir movimiento» sale sola una versión tranquila (solo luces que se encienden); el botón da la completa.
let nvApagarMagia = null, nvOjo = null;
const nvQuieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function nvArbolALaVista() {
  const r = document.querySelector('.nv-marco')?.getBoundingClientRect();
  return !!r && r.height > 0 && !document.querySelector('dialog[open]') && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > Math.min(r.height, innerHeight) * 0.5;
}
function nvVigilarLuz() {
  nvOjo?.disconnect(); nvOjo = null;
  const $m = document.querySelector('.nv-marco'), f = diaFiesta(), n = nvLuces(f);
  if (!$m || f.slice(5, 7) !== '12' || n !== +f.slice(8) || nvPref.get('luz-vista', '') === f) return;
  nvOjo = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting) || !nvArbolALaVista()) return;
    nvOjo.disconnect(); nvOjo = null;
    nvPref.set('luz-vista', f);
    nvEncender(n);
  }, { threshold: [0.5, 0.6, 0.75, 0.9] });
  nvOjo.observe($m);
}
function nvEncender(n, completa = !nvQuieto()) {
  nvApagarMagia?.();
  const $m = document.querySelector('.nv-marco'), $hoy = $m?.querySelector(`[data-nv-luz="${n}"]`);
  if (!$hoy) return;
  const aviso = () => toast(`💡 ¡Se ha encendido la luz ${n}!${n === 25 ? ' ¡Y la estrella!' : ''}`);
  const centro = (g) => { const c = g.querySelector('circle:last-of-type'); return [+c.getAttribute('cx'), +c.getAttribute('cy')]; };
  const [hx, hy] = centro($hoy), color = $hoy.style.getPropertyValue('--k');
  const luces = [...$m.querySelectorAll('.nv-luz.on')].filter((g) => g !== $hoy).map((g) => { const [x, y] = centro(g); return { g, x, y, d: Math.hypot(x - hx, y - hy), dormida: true }; });
  const $estrella = $m.querySelector('.nv-estrella');
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.className = 'nv-magia'; cv.setAttribute('aria-hidden', 'true');
  const W = $m.clientWidth, H = $m.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), esc2 = Math.max(W / 900, H / 800); // como el «slice» del dibujo
  cv.width = W * dpr; cv.height = H * dpr;
  $m.append(cv);
  $hoy.classList.add('dormida'); luces.forEach((l) => l.g.classList.add('dormida')); $estrella.classList.add('dormida');
  const salto = (g, k = 1.45) => completa && g.animate([{ transform: 'scale(1)' }, { transform: `scale(${k})` }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 650, easing: 'ease-out' });
  // brillo redondo ya dibujado: mucho más rápido que hacer un degradado por chispa
  const bola = (c) => { const b = document.createElement('canvas'); b.width = b.height = 64; const z = b.getContext('2d'), g = z.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.22, c); g.addColorStop(1, c + '00'); z.fillStyle = g; z.fillRect(0, 0, 64, 64); return b; };
  const oro = bola('#ffd43b'), suya = bola(color), blanca = bola('#dbeafe');
  const brilla = (b, px, py, r, a) => { if (a <= 0) return; x.globalAlpha = Math.min(1, a); x.drawImage(b, px - r, py - r, r * 2, r * 2); };
  const chispas = [], BAJA = 700, LLEGA = 3500, FIN = 6800;
  const chispa = (px, py, vx, vy, vida, r, b, g = 60) => { if (completa && chispas.length < 620) chispas.push({ px, py, vx, vy, vida, t: 0, r, b, g, f: Math.random() * 7 }); };
  const sitio = (p) => { // espiral de la punta del árbol a la luz de hoy
    const s = p * p * (3 - 2 * p), y = 78 + (hy - 78) * s, vueltas = 1.5 + Math.round((hy - 78) / 170), fin = Math.atan2(0, 1);
    const ang = fin + (1 - s) * vueltas * 2 * Math.PI, ancho = (40 + (y - 78) * 0.46) * Math.sin(Math.PI * Math.min(1, (1 - s) * 2.2) / 2);
    return [450 + (hx - 450) * s + Math.sin(ang) * ancho, y + Math.cos(ang) * 9 * (1 - s), Math.cos(ang)]; // el tercero: delante (1) o detrás (-1)
  };
  let t0 = null, antes = 0, llego = false, pedido = 0, vivo = true, ux = 450, uy = 78;
  const acabar = () => { if (!vivo) return; vivo = false; cancelAnimationFrame(pedido); cv.remove(); $m.querySelectorAll('.dormida').forEach((g) => g.classList.remove('dormida')); nvApagarMagia = null; };
  nvApagarMagia = acabar;
  const cuadro = (ahora) => {
    if (!vivo) return;
    if (!$m.isConnected) return acabar();
    t0 ??= ahora;
    const t = ahora - t0, dt = Math.min(0.05, (t - antes) / 1000); antes = t;
    if (t > FIN) return acabar();
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H);
    const noche = 0.5 * Math.min(1, t / BAJA) * (t < LLEGA ? 1 : Math.max(0, 1 - (t - LLEGA) / 900));
    if (noche > 0) { x.fillStyle = `rgba(6,10,32,${noche})`; x.fillRect(0, 0, W, H); }
    x.setTransform(dpr * esc2, 0, 0, dpr * esc2, (dpr * (W - 900 * esc2)) / 2, (dpr * (H - 800 * esc2)) / 2);
    x.globalCompositeOperation = 'lighter';
    if (!completa && t < LLEGA) luces.forEach((l) => { if (l.dormida && t > BAJA + (LLEGA - BAJA) * 0.85 * ((l.y - 78) / (hy - 78 || 1))) { l.dormida = false; l.g.classList.remove('dormida'); } });
    else if (t < BAJA) { const p = t / BAJA; brilla(oro, 450, 78, 20 + 70 * p, p); brilla(blanca, 450, 78, 12 + 20 * p, p); } // la punta se carga de luz
    else if (t < LLEGA) {
      const [cx, cy, z] = sitio((t - BAJA) / (LLEGA - BAJA)), cerca = 0.72 + 0.28 * z;
      for (let i = 1; i <= 5; i++) { const q = i / 5; chispa(ux + (cx - ux) * q + (Math.random() - 0.5) * 8, uy + (cy - uy) * q + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 26, Math.random() * 18, 0.7 + Math.random() * 0.9, (2.5 + Math.random() * 5) * cerca, i % 3 ? oro : suya, 34); }
      brilla(oro, cx, cy, 52 * cerca, 0.9); brilla(blanca, cx, cy, 20 * cerca, 1);
      for (const l of luces) if (l.dormida && cy > l.y - 12) { l.dormida = false; l.g.classList.remove('dormida'); salto(l.g, 1.3); for (let i = 0; i < 5; i++) chispa(l.x, l.y, (Math.random() - 0.5) * 120, (Math.random() - 0.7) * 110, 0.6, 5, blanca); }
      ux = cx; uy = cy;
    } else {
      const s = (t - LLEGA) / 1000;
      if (!llego) {
        llego = true;
        $hoy.classList.remove('dormida'); salto($hoy, 2);
        luces.forEach((l) => { l.g.classList.remove('dormida'); setTimeout(() => vivo && salto(l.g, 1.35), 160 + l.d * 2); }); // la onda recorre el árbol
        for (let i = 0; i < 110; i++) { const a = Math.random() * 2 * Math.PI, v = 60 + Math.random() * 270; chispa(hx, hy, Math.cos(a) * v, Math.sin(a) * v - 40, 0.9 + Math.random() * 1.5, 3 + Math.random() * 7, i % 3 === 0 ? blanca : i % 3 === 1 ? oro : suya, 95); }
        if ($estrella.classList.contains('on')) for (let i = 0; i < 60; i++) { const a = Math.random() * 2 * Math.PI, v = 50 + Math.random() * 170; chispa(450, 78, Math.cos(a) * v, Math.sin(a) * v, 1 + Math.random() * 1.3, 3 + Math.random() * 6, oro, 60); }
        $estrella.classList.remove('dormida');
        aviso();
      }
      if (completa) brilla(blanca, hx, hy, 60 + 260 * s, 0.9 - s * 1.7);
      brilla(suya, hx, hy, completa ? 130 - 30 * Math.min(1, s) : 110, completa ? 0.75 - s * 0.26 : 0.7 * Math.sin(Math.PI * Math.min(1, s / 3.2)));
      if (completa && s < 1.5) { // rayos que giran despacio
        x.save(); x.translate(hx, hy); x.rotate(s * 0.5); x.fillStyle = color;
        for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); const l = (i % 2 ? 110 : 165) * Math.min(1, s * 3.2); x.globalAlpha = 0.34 * (1 - s / 1.5); x.beginPath(); x.moveTo(24, -4); x.lineTo(24 + l, 0); x.lineTo(24, 4); x.fill(); }
        x.restore();
      }
      if (completa) for (const [tarde, b] of [[0, color], [0.22, '#ffe8a3']]) { const q = s - tarde; if (q > 0 && q < 1.5) { x.globalAlpha = 0.65 * (1 - q / 1.5); x.strokeStyle = b; x.lineWidth = 7 * (1 - q / 1.5) + 1; x.beginPath(); x.arc(hx, hy, 24 + 430 * (1 - Math.pow(1 - q / 1.5, 2)), 0, 2 * Math.PI); x.stroke(); } }
    }
    for (let i = chispas.length - 1; i >= 0; i--) {
      const c = chispas[i];
      c.t += dt; if (c.t >= c.vida) { chispas.splice(i, 1); continue; }
      c.vx *= 1 - 1.1 * dt; c.vy = c.vy * (1 - 1.1 * dt) + c.g * dt; c.px += c.vx * dt; c.py += c.vy * dt;
      const q = 1 - c.t / c.vida;
      brilla(c.b, c.px, c.py, c.r * (0.6 + q), q * (0.65 + 0.35 * Math.sin(c.t * 16 + c.f)));
    }
    pedido = requestAnimationFrame(cuadro);
  };
  pedido = requestAnimationFrame(cuadro);
}
// Con la web abierta, la luz se enciende sola a su hora
let nvAntes = null;
setInterval(() => {
  const $a = document.getElementById('arbol'), f = diaFiesta(), n = nvLuces(f), antes = nvAntes;
  nvAntes = [f, n].join();
  if (!$a || !enNavidad()) return;
  const $e = document.getElementById('nv-espera');
  if ($e) $e.textContent = nvEspera();
  if (!antes || antes === nvAntes) return;
  const $n = document.createElement('div'); $n.innerHTML = nvArbol(); // sin tocar el título, que puede llevar figuras
  nvApagarMagia?.();
  ['.nv-arbol-txt', '.nv-marco'].forEach((s) => $a.querySelector(s).replaceWith($n.querySelector(s)));
  esconderPanda('portada');
  const [fa, na] = antes.split(',');
  if (fa === f && n > +na && f.slice(5, 7) === '12') {
    if (nvArbolALaVista()) { nvPref.set('luz-vista', f); nvEncender(n); } else { toast(`💡 ¡Se ha encendido la luz ${n}! Baja hasta el árbol para verla.`); nvVigilarLuz(); }
  }
}, 1000);
function nvPulsarLuz(g) {
  const d = +g.dataset.nvLuz, f = diaFiesta();
  if (!g.classList.contains('on')) { toast(`🔒 La luz ${d} se enciende ${d === +f.slice(8) ? 'hoy' : `el ${d} de diciembre`} a las 9:30.`); return; }
  retoLuz(d, `${f.slice(5, 7) === '01' ? +f.slice(0, 4) - 1 : f.slice(0, 4)}-12-${String(d).padStart(2, '0')}`);
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-nv-cara]'), l = e.target.closest('[data-nv-luz]'), r = e.target.closest('[data-nv-regalo]');
  if (r) return nvAbrirRegalo(r);
  if (e.target.closest('[data-nv-sol]')) return nvPuertaDelSol(e.target.closest('[data-nv-sol]').dataset.nvSol === 'otra');
  if (c) {
    toast(`${NV_CARAS[c.dataset.nvCara][0]}: «${NV_CARAS[c.dataset.nvCara][1]}»`);
    c.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-22px) rotate(-12deg) scale(1.15)' }, { transform: 'translateY(0) rotate(8deg)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
  } else if (l) nvPulsarLuz(l);
  else if (e.target.closest('[data-nv-encender]')) { document.querySelector('.nv-marco').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => nvEncender(nvLuces(diaFiesta()), true), 450); }
  else if (e.target.closest('[data-nv-arbol]')) nvVerArbol();
  else if (e.target.closest('[data-nv-escena]')) nvEscena(nvEscenaDe());
});
document.addEventListener('keydown', (e) => { const l = e.target.closest?.('[data-nv-luz], [data-nv-regalo]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (l.dataset.nvRegalo) nvAbrirRegalo(l); else nvPulsarLuz(l); } });

// ---------- Guirnalda de bombillas ----------
// Se enciende por pasos cambiando clases, así que también funciona en equipos con «reducir movimiento».
const NV_BOMBILLAS = [['#ff3b3b', '#8f1d1d'], ['#ffc21a', '#8a6410'], ['#25c45a', '#125c2b'], ['#2f8dff', '#153f78'], ['#ff5fb0', '#82295a']];
let nvReloj = null;
function nvGuirnalda() {
  clearInterval(nvReloj);
  document.querySelector('.guirnalda')?.remove();
  const g = document.createElement('div'), W = innerWidth, tramos = Math.max(2, Math.round(W / (W < 600 ? 125 : 190))), a = W / tramos, caida = W < 600 ? 17 : 24, n = W < 600 ? 4 : 6, e = W < 600 ? 0.8 : 1;
  g.className = 'guirnalda bombillas';
  g.setAttribute('aria-hidden', 'true');
  const y = (t) => 5 + caida * 4 * t * (1 - t);
  let cable = 'M0 5', luces = '', k = 0;
  for (let i = 0; i < tramos; i++) {
    cable += `Q${(i + 0.5) * a} ${5 + caida * 2} ${(i + 1) * a} 5`;
    for (let j = 0; j < n; j++, k++) {
      const t = (j + 0.5) / n, c = k % NV_BOMBILLAS.length, giro = (0.5 - t) * 26;
      luces += `<g transform="translate(${((i + t) * a).toFixed(1)} ${y(t).toFixed(1)}) rotate(${giro.toFixed(1)}) scale(${e})"><g class="bombilla" style="--k:${NV_BOMBILLAS[c][0]};--o:${NV_BOMBILLAS[c][1]};--d:${(k % 7) * -0.5}s"><circle class="brillo" cy="19" r="25" fill="url(#nv-b${c})"/><path class="vidrio" d="M-5.5 8C-10 15-8.5 25 0 32 8.5 25 10 15 5.5 8z"/><path class="reflejo" d="M-4 13q-2.5 5 0 10"/><rect x="-5.5" y="-2" width="11" height="11" rx="2.5" fill="#1f5135" stroke="#12301f" stroke-width="1.5"/><path d="M-5 2h10M-5 5.5h10" stroke="#3b8058" stroke-width="1.2"/></g></g>`;
    }
  }
  const ganchos = Array.from({ length: tramos + 1 }, (_, i) => `<circle cx="${i * a}" cy="5" r="4" fill="#c9a227" stroke="#5c4a10" stroke-width="1.5"/>`).join('');
  g.innerHTML = `<svg width="${W}" height="76" viewBox="0 0 ${W} 76"><defs>${NV_BOMBILLAS.map(([c], i) => `<radialGradient id="nv-b${i}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".45" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><path d="${cable}" fill="none" stroke="#12301f" stroke-width="4"/><path d="${cable}" fill="none" stroke="#3b8058" stroke-width="1.8" stroke-dasharray="5 4"/>${luces}${ganchos}</svg>`;
  document.querySelector('.arcoiris').after(g);
  const bs = [...g.querySelectorAll('.bombilla')];
  const dibujos = [(i, p) => (i + p) % 2 === 0, (i, p) => (i + 300 - p) % 3 !== 0, (i, p) => i % 5 !== p % 5, (i, p) => Math.floor(i / n) % 2 === p % 2, () => true];
  let p = 0;
  const paso = () => { const d = dibujos[Math.floor(p / 12) % dibujos.length]; bs.forEach((b, i) => b.classList.toggle('on', d(i, p))); p++; };
  paso();
  nvReloj = setInterval(() => { if (!document.hidden) paso(); }, 1150);
}

// ---------- Nieve que se acumula y quitanieves ----------
// Cae por detrás de la página, cuaja abajo y, cuando hay mucha, pasa la quitanieves y vuelta a empezar.
// Se apaga con «🎈 Quitar decoración». Para verlo deprisa: ?nieve=rapida
let nvPararNieve = null;
function nvNieve() {
  nvPararNieve?.();
  const fondo = document.createElement('canvas'), suelo = document.createElement('canvas');
  fondo.className = 'fiesta-cae nv-copos'; suelo.className = 'fiesta-cae nv-cuajada';
  [fondo, suelo].forEach((c) => c.setAttribute('aria-hidden', 'true'));
  document.body.prepend(fondo, suelo);
  const x = fondo.getContext('2d'), s = suelo.getContext('2d'), COL = 4, rapida = new URLSearchParams(location.search).get('nieve') === 'rapida' ? 8 : 1;
  const camion = new Image(); camion.src = `figuras/nv-quitanieves.webp${VERSION_WEB}`;
  const copo = (crist) => { // dibujo de un copo, una sola vez
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64; q.translate(32, 32);
    if (crist) { q.strokeStyle = '#7fb2ea'; q.lineWidth = 4.5; q.lineCap = 'round'; for (let i = 0; i < 6; i++) { q.rotate(Math.PI / 3); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, 27); q.moveTo(-7, 24); q.lineTo(0, 16); q.lineTo(7, 24); q.stroke(); } } else { const g = q.createRadialGradient(0, 0, 4, 0, 0, 30); g.addColorStop(0, '#d3e6fb'); g.addColorStop(0.45, '#bcd9f7'); g.addColorStop(0.75, 'rgba(175,209,245,.45)'); g.addColorStop(1, 'rgba(150,195,240,0)'); q.fillStyle = g; q.fillRect(-32, -32, 64, 64); }
    return c;
  };
  const dibs = [copo(0), copo(1)];
  let W, H, HS, tope, h, copos = [], polvo = [], maq = null, vivo = true, antes = 0, t = 0, lento = 0, ruido = [];
  const nuevo = (arriba) => { const z = Math.random(); return { x: Math.random() * W, y: arriba ? -20 : Math.random() * H, z, r: 2.5 + z * z * 9, v: 34 + z * 70, f: Math.random() * 7, a: Math.random() * 6, g: Math.random() - 0.5, d: z > 0.45 && Math.random() < 0.45 ? 1 : 0 }; };
  const medir = () => {
    const viejo = h, e = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight; tope = W < 600 ? 46 : 74; HS = tope + (W < 600 ? 120 : 170);
    [[fondo, H, x], [suelo, HS, s]].forEach(([c, al, q]) => { c.width = W * e; c.height = al * e; c.style.height = `${al}px`; q.setTransform(e, 0, 0, e, 0, 0); });
    const n = Math.ceil(W / COL) + 1;
    h = Float32Array.from({ length: n }, (_, i) => viejo?.[Math.floor(i * viejo.length / n)] ?? 0);
    ruido = Array.from({ length: n }, (_, i) => 0.8 + 0.2 * Math.sin(i * 0.021 + 1) + 0.14 * Math.sin(i * 0.057) + 0.05 * Math.sin(i * 0.19));
    const total = Math.round(Math.min(150, Math.max(45, W * H / 8500)));
    copos = Array.from({ length: total }, (_, i) => copos[i] || nuevo(false));
  };
  const trozo = (px, py, vx, vy, r) => { if (polvo.length < 260) polvo.push({ x: px, y: py, vx, vy, r, t: 0 }); };
  const cuadro = (ahora) => {
    if (!vivo) return;
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (!suelo.offsetWidth) return; // oculta (visor, pizarra…)
    t += dt;
    if (dt > 0.034) { if (++lento > 90 && copos.length > 40) { copos.length = Math.round(copos.length * 0.6); lento = 0; } } else if (lento) lento--;
    const viento = 16 * Math.sin(t * 0.23) + 9 * Math.sin(t * 0.71), noche = document.documentElement.dataset.tema === 'noche';
    // copos
    x.clearRect(0, 0, W, H);
    for (const c of copos) {
      c.y += c.v * dt; c.x += (viento * (0.4 + c.z) + Math.sin(t * 1.3 + c.f) * 14) * dt; c.a += c.g * dt * 1.6;
      if (c.x < -20) c.x += W + 40; else if (c.x > W + 20) c.x -= W + 40;
      if (c.y > H - h[Math.max(0, Math.min(h.length - 1, Math.round(c.x / COL)))]) { const i = Math.round(c.x / COL); for (let k = -5; k <= 5; k++) if (h[i + k] < tope * 1.3) h[i + k] += c.r * 0.05 * (1 - Math.abs(k) / 6); Object.assign(c, nuevo(true)); continue; }
      x.globalAlpha = 0.55 + c.z * 0.45; x.save(); x.translate(c.x, c.y); x.rotate(c.a); const d = c.r * 2.4; x.drawImage(dibs[c.d], -d / 2, -d / 2, d, d); x.restore();
    }
    // va cuajando (unos 50 segundos hasta que hace falta la quitanieves)
    const sube = (tope / 50) * dt * rapida, n = h.length;
    let suma = 0;
    for (let i = 0; i < n; i++) {
      if (!(maq && i * COL < maq.x + maq.w)) h[i] += sube * ruido[i] * (h[i] > tope * 1.25 ? 0 : 1); else if (i * COL < maq.x) h[i] += sube * ruido[i] * 0.4;
      suma += h[i];
    }
    for (let i = 1; i < n - 1; i++) { const m = (h[i - 1] + h[i + 1]) / 2 - h[i]; if (Math.abs(m) > 0.25 && !(maq && Math.abs(i * COL - maq.x - maq.w) < 60)) h[i] += m * 0.12; }
    if (!maq && suma / n > tope * 0.8 && camion.complete) { const w = W < 600 ? 150 : 250; maq = { x: -w - 20, w, al: w * 150 / 260, carga: 0 }; }
    s.clearRect(0, 0, W, HS);
    let pala = 0;
    if (maq) {
      maq.x += Math.max(95, W / 9) * dt; pala = maq.x + maq.w * 0.95;
      for (let i = Math.max(0, Math.floor((pala - 80) / COL)); i < n && i * COL < pala; i++) if (h[i] > 3) { maq.carga = Math.min(1, maq.carga + h[i] / 4500); h[i] = 2 + Math.random(); }
      if (pala < W + 20) for (let k = 0; k < 3; k++) trozo(pala + Math.random() * 14, HS - 12 - Math.random() * tope * 0.8, 70 + Math.random() * 190, -90 - Math.random() * 190, 1.5 + Math.random() * 3.5);
    }
    // nieve cuajada, con el montón que empuja la pala
    const alto = (i) => { const d = i * COL - pala; return h[i] + (maq && d >= 0 && d < 120 ? (18 + 40 * maq.carga) * (tope / 74) * Math.pow(Math.sin(Math.min(1, (d + 22) / 142) * Math.PI), 0.8) : 0); };
    s.beginPath(); s.moveTo(-6, HS + 6);
    for (let i = 0; i < n; i++) s.lineTo(i * COL, HS - alto(i));
    s.lineTo(W + 6, HS + 6); s.closePath();
    const g = s.createLinearGradient(0, HS - tope * 1.2, 0, HS); g.addColorStop(0, noche ? '#eaf2fd' : '#ffffff'); g.addColorStop(1, noche ? '#a9bfdd' : '#cfe3fa');
    s.fillStyle = g; s.fill(); s.strokeStyle = noche ? '#8fa9cc' : '#8dbbec'; s.lineWidth = 2.5; s.lineJoin = 'round'; s.stroke();
    if (maq) {
      const bote = Math.sin(t * 17) * 0.9;
      s.drawImage(camion, maq.x, HS - maq.al + bote + 1, maq.w, maq.al);
      if (Math.sin(t * 7) > 0) { const lx = maq.x + maq.w * 0.508, ly = HS - maq.al * 0.88, l = s.createRadialGradient(lx, ly, 2, lx, ly, maq.w * 0.16); l.addColorStop(0, 'rgba(255,190,60,.95)'); l.addColorStop(1, 'rgba(255,170,40,0)'); s.fillStyle = l; s.fillRect(lx - 50, ly - 50, 100, 100); }
      if (maq.x > W + 40) maq = null;
    }
    s.fillStyle = noche ? '#dfeafa' : '#d5e7fb';
    for (let i = polvo.length - 1; i >= 0; i--) { const p = polvo[i]; p.t += dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > HS || p.t > 2) { polvo.splice(i, 1); continue; } s.beginPath(); s.arc(p.x, p.y, p.r, 0, 7); s.fill(); }
  };
  let espera = 0, ancho = innerWidth;
  const alCambiar = () => { clearTimeout(espera); espera = setTimeout(() => { medir(); if (innerWidth !== ancho) { ancho = innerWidth; nvGuirnalda(); } }, 150); };
  medir(); addEventListener('resize', alCambiar); requestAnimationFrame(cuadro);
  nvPararNieve = () => { vivo = false; nvPararNieve = null; clearTimeout(espera); clearInterval(nvReloj); removeEventListener('resize', alCambiar); fondo.remove(); suelo.remove(); };
}

// ---------- Los regalos del árbol ----------
// Están pintados en figuras/arbol.webp. Se abren desde el 25 de diciembre (Papá Noel) y, el 6 de enero, los Reyes los
// rellenan. Cada uno guarda una pegatina especial. Con un profe dentro, la pegatina es para toda la clase.
const NV_REGALOS = [ // x, y, ancho, alto, fondo (dx, dy), arriba del lazo, color, oscuro, cinta
  [292, 694, 70, 56, 14, -14, 668, '#d62839', '#8f1420', '#f2c14e'], [370, 716, 52, 39, 11, -8, 696, '#2f7fd6', '#174a86', '#e9eef7'],
  [520, 689, 76, 58, 15, -11, 662, '#7546c9', '#3c1d7d', '#f2c14e'], [604, 717, 46, 34, 10, -8, 698, '#249455', '#0f5a31', '#e03131'],
];
const nvDiaRegalo = (f = diaFiesta()) => { const md = f.slice(5); return md >= '12-25' ? 'n' : md <= '01-05' ? 'n' : md <= '01-07' ? 'r' : ''; };
function nvRegalosArbol(f) {
  const q = nvDiaRegalo(f);
  return NV_REGALOS.map(([x, y, w, h, dx, dy, lazo, c, os, ci], i) => {
    const id = q && `e-${q}${i + 1}`, p = id && pegatina(id), m = x + (w + dx) / 2;
    return `<g class="nv-don${q ? ' listo' : ''}${id && tengo(id) ? ' abierto' : ''}" data-nv-regalo="${i + 1}" data-p="${id}" role="button" tabindex="0" aria-label="Regalo ${i + 1} del árbol${q ? '' : ', cerrado hasta el 25 de diciembre'}" style="--d:${-i * 0.6}s">
      ${q ? `<g class="don-aura"><ellipse cx="${m}" cy="${y + h / 2 - 6}" rx="${w * 0.95}" ry="${h * 1.05}" fill="url(#nv-brillo-e)"/></g>` : ''}<rect x="${x - 4}" y="${lazo - 2}" width="${w + dx + 8}" height="${y + h - lazo + 8}" fill="transparent"/>
      ${q ? `<g class="don-lleno"><text x="${x - 2}" y="${lazo + 8}">✨</text><text x="${x + w}" y="${y + h - 4}" style="--d:-1s">✨</text></g>
      <g class="don-abierto"><path d="M${x} ${y}l${dx} ${dy}h${w}l${-dx} ${-dy}z" fill="${os}"/><path d="M${x + 6} ${y}L${x - 22} ${lazo - 44}H${x + w + dx + 22}L${x + w - 4} ${y}z" fill="url(#nv-rayo)"/><path d="M${x} ${y}l-13 11v14l13-9zM${x + w} ${y}l${dx + 9} 2v13l${-dx - 9} 3z" fill="${c}"/><path d="M${x} ${y}h${w}v7h${-w}z" fill="${ci}"/><text class="don-peg" x="${m - 4}" y="${lazo + 4}" text-anchor="middle">${p.e}</text></g>` : ''}</g>`;
  }).join('') + '<defs><linearGradient id="nv-rayo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3bf" stop-opacity=".98"/><stop offset=".45" stop-color="#ffe066" stop-opacity=".8"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></linearGradient></defs>';
}
async function nvAbrirRegalo(g) {
  const q = nvDiaRegalo(), i = +g.dataset.nvRegalo;
  if (!q) return toast('🎁 ¡No se puede mirar! Los regalos del árbol se abren el 25 de diciembre y el 6 de enero.');
  leerPegProfe();
  const p = pegatina(`e-${q}${i}`), [, , , , , , , c, os, ci] = NV_REGALOS[i - 1], profe = Nube.isAdmin();
  if (tengo(p.id)) return toast(`${p.e} Este ya está abierto: tenía la pegatina «${p.n}».`);
  const espera = dialogo({ title: q === 'r' ? '👑 Un regalo de los Reyes Magos' : '🎅 Un regalo de Papá Noel', ok: 'Cerrar', sinCancelar: true,
    html: `<button type="button" class="caja" style="--c:${c};--os:${os};--ci:${ci}" aria-label="Abrir el regalo"><span class="caja-rayos"></span><span class="caja-peg">${dibPegatina(p)}</span><span class="caja-base"></span><span class="caja-tapa"><i></i></span></button><b class="peg-nombre" aria-live="polite">Tócalo para abrirlo</b><span class="caja-txt"></span>` });
  const $c = document.querySelector('#dlg-text .caja');
  $c.focus();
  $c.onclick = () => {
    if ($c.classList.contains('abre')) return;
    $c.classList.add('abre'); ganar(p.id);
    setTimeout(() => { confeti(); const $n = document.querySelector('#dlg-text .peg-nombre'), $x = document.querySelector('#dlg-text .caja-txt'); if ($n) { $n.textContent = p.n; $x.textContent = ensayo ? 'Es un ensayo: el regalo sigue cerrado para la clase.' : profe ? 'Pegatina especial para todas las libretas de la clase.' : 'Pegatina especial para tu libreta.'; document.getElementById('dlg-ok').textContent = '¡Gracias!'; } }, nvQuieto() ? 0 : 750);
  };
  await espera;
  marcarLucesHechas();
}

// ---------- Las campanadas en la Puerta del Sol: 31 de diciembre a las 17:40 ----------
// La primera campanada suena a las 17:40:00. Antes baja la bola (30 s) y suenan los cuartos. Quien llega tarde se une por
// donde vayan. Después se pueden repetir hasta el 7 de enero. Para probarlas: ?dia=2026-12-31&hora=17:39
const NV_CAMPANADAS = 17 * 3600 + 40 * 60, NV_FINAL = 37;
const nvAnyoNuevo = (f = diaFiesta()) => +f.slice(0, 4) + (f.slice(5, 7) === '12' ? 1 : 0);
const nvCuenta = (s) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = String(Math.floor((s % 3600) / 60)).padStart(2, '0'); return `${h ? `${h}:` : ''}${m}:${String(s % 60).padStart(2, '0')}`; };
function nvPanelSol() {
  const f = diaFiesta(), md = f.slice(5), a = nvAnyoNuevo(f), deseo = nvPref.get(`deseo-${a}`, '');
  if (md === '12-31' && nvSegundos() < NV_CAMPANADAS + NV_FINAL) return `<div class="sol-panel"><span class="sol-reloj" aria-hidden="true">🕛</span><span><b>Las campanadas del cole, hoy a las 17:40</b><small>Preparad doce uvas. Faltan <strong id="sol-cuenta">${nvCuenta(NV_CAMPANADAS - nvSegundos())}</strong></small></span><button type="button" class="boton principal" data-nv-sol="hoy">🔔 Ir a la Puerta del Sol</button></div>`;
  if (md === '12-31' || md < '01-08') return `<div class="sol-panel"><span class="sol-reloj" aria-hidden="true">🥳</span><span><b>¡Feliz ${a}!</b><small>${deseo ? `${Nube.isAdmin() ? 'El deseo de la clase' : 'Tu deseo'}: «${esc(deseo)}»` : '¿Te perdiste las campanadas del cole? Puedes verlas ahora.'}</small></span><button type="button" class="boton" data-nv-sol="otra">🔔 Ver las campanadas</button></div>`;
  return '';
}
setInterval(() => {
  const $c = document.getElementById('sol-cuenta'), f = diaFiesta();
  if ($c) $c.textContent = nvCuenta(NV_CAMPANADAS - nvSegundos());
  const s = nvSegundos() - NV_CAMPANADAS;
  if (f.slice(5) !== '12-31' || s < -60 || s > 30 || !fiestaActiva() || nvPref.get('campanadas-vistas', '') === f || document.querySelector('dialog[open]') || document.querySelector('.nv-escena')) return;
  nvPref.set('campanadas-vistas', f);
  nvPuertaDelSol();
}, 1000);

// Sonido hecho con osciladores: no hay ningún archivo que descargar
let nvAudio = null;
const nvSonar = () => { try { nvAudio ||= new (window.AudioContext || window.webkitAudioContext)(); if (nvAudio.state !== 'running') nvAudio.resume(); } catch { /* sin sonido */ } };
function nvCampana(hz, fuerza = 0.3, dura = 3.2, cuando = 0) {
  if (!nvAudio || nvAudio.state !== 'running') return;
  const t = nvAudio.currentTime + cuando;
  [[0.5, 0.5, 1.3], [1, 1, 1], [1.19, 0.6, 0.8], [1.5, 0.35, 0.65], [2, 0.5, 0.55], [2.74, 0.22, 0.35], [3.76, 0.14, 0.22]].forEach(([k, v, d]) => {
    const o = nvAudio.createOscillator(), g = nvAudio.createGain();
    o.frequency.value = hz * k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza * v * 0.5, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dura * d);
    o.connect(g).connect(nvAudio.destination); o.start(t); o.stop(t + dura * d + 0.05);
  });
}
function nvPlaza() { // la Casa de Correos, con su torre, el reloj y la bola
  const v = (x, y, w, h, arco = 0) => `<path d="M${x} ${y + h}V${y + (arco ? w / 2 : 0)}${arco ? `a${w / 2} ${w / 2} 0 0 1 ${w} 0` : `h${w}`}V${y + h}z" fill="url(#sol-ventana)" stroke="#f3dfb8" stroke-width="4"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.5}h${w}" stroke="#6b3a1d" stroke-width="2"/>`;
  const xs = [262, 338, 414, 490, 572, 654, 730, 806, 882], gente = Array.from({ length: 46 }, (_, i) => { const x = (i * 67) % 1240 - 20, y = 742 + ((i * 29) % 44), g = i % 3; return `<g class="sol-gente" style="--d:${-(i % 7) * 0.23}s"><circle cx="${x}" cy="${y}" r="15"/><path d="M${x - 25} ${y + 70}q0-52 25-52t25 52z"/>${g === 0 ? `<path d="M${x - 11} ${y - 11}l11-30 11 30z" fill="${['#ff6b6b', '#fcc419', '#4dabf7', '#51cf66'][i % 4]}"/>` : g === 1 ? `<path d="M${x + 14} ${y + 26}l17-44" stroke="#0d0b1e" stroke-width="9" stroke-linecap="round"/>` : ''}</g>`; }).join('');
  return `<svg class="sol-plaza" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>
    <linearGradient id="sol-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a24"/><stop offset=".6" stop-color="#1c2560"/><stop offset="1" stop-color="#5a3f78"/></linearGradient>
    <linearGradient id="sol-pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c4a33"/><stop offset="1" stop-color="#d27a4c"/></linearGradient>
    <linearGradient id="sol-piedra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b99d74"/><stop offset=".4" stop-color="#fbeccb"/><stop offset="1" stop-color="#a98c63"/></linearGradient>
    <linearGradient id="sol-ventana" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#f5a63c"/></linearGradient>
    <radialGradient id="sol-bola" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff8d6"/><stop offset=".35" stop-color="#ffd43b"/><stop offset="1" stop-color="#9a6a00"/></radialGradient>
    <radialGradient id="sol-esfera"><stop offset="0" stop-color="#fffef4"/><stop offset=".8" stop-color="#fff3cf"/><stop offset="1" stop-color="#f0d494"/></radialGradient><radialGradient id="sol-halo"><stop offset="0" stop-color="#fff0b8" stop-opacity=".85"/><stop offset="1" stop-color="#ffd43b" stop-opacity="0"/></radialGradient></defs>
    <rect width="1200" height="800" fill="url(#sol-cielo)"/>${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 83) % 380}" r="${1 + (i % 3) * 0.6}" fill="#fff" opacity="${0.4 + (i % 5) * 0.12}"/>`).join('')}
    <path d="M0 800V560h60v-40h70v30h60v250zM1200 800V540h-70v-30h-60v50h-70v240z" fill="#171638"/>${Array.from({ length: 20 }, (_, i) => `<rect x="${i < 10 ? 14 + (i % 5) * 34 : 1018 + (i % 5) * 34}" y="${590 + Math.floor((i % 10) / 5) * 50}" width="13" height="20" fill="#ffd98a" opacity="${0.35 + (i % 4) * 0.18}"/>`).join('')}
    <g><rect x="236" y="440" width="728" height="290" fill="url(#sol-pared)"/><rect x="222" y="424" width="756" height="20" fill="url(#sol-piedra)"/><path d="M236 408h728v16H236z" fill="#cdb084"/>${Array.from({ length: 46 }, (_, i) => `<rect x="${240 + i * 15.8}" y="396" width="6" height="28" fill="#e8d3a8"/>`).join('')}<rect x="232" y="390" width="736" height="8" fill="#f3dfb8"/>
      ${xs.map((x) => v(x, 468, 40, 62)).join('')}<rect x="236" y="548" width="728" height="10" fill="#e8d3a8"/>${xs.map((x) => v(x, 574, 40, 66)).join('')}<rect x="236" y="656" width="728" height="84" fill="#c9ad7f"/>${xs.map((x) => v(x, 668, 40, 72, 1)).join('')}
      ${[236, 462, 712, 946].map((x) => `<rect x="${x}" y="444" width="18" height="296" fill="url(#sol-piedra)"/>`).join('')}
      <path d="M470 424h260l-130-58z" fill="url(#sol-piedra)" stroke="#8b6f47" stroke-width="3"/></g>
    <g><rect x="520" y="256" width="160" height="150" fill="url(#sol-piedra)"/><rect x="508" y="394" width="184" height="16" fill="#e8d3a8"/><rect x="508" y="244" width="184" height="16" fill="#f3dfb8"/><rect x="528" y="262" width="12" height="130" fill="#b5543c"/><rect x="660" y="262" width="12" height="130" fill="#b5543c"/>
      <path d="M552 244v-58h96v58z" fill="url(#sol-piedra)"/><path d="M576 244v-30a24 24 0 0 1 48 0v30z" fill="#2a1c38"/><g class="sol-campana"><path d="M584 236c5-6 4-26 16-26s11 20 16 26z" fill="#d9a441" stroke="#7a5200" stroke-width="2"/><circle cx="600" cy="239" r="4" fill="#7a5200"/></g>
      <path d="M542 188h116l-22-22h-72z" fill="#6c7a96"/><path d="M568 166h64l-18-18h-28z" fill="#8896b3"/>
      <path d="M572 148L594 46M628 148L606 46M580 112h40M586 82h28" stroke="#c9d2e6" stroke-width="4" fill="none"/><path d="M600 148V22" stroke="#e7ecf8" stroke-width="5"/><circle cx="600" cy="20" r="5" fill="#ffd43b"/></g>
    <circle class="sol-halo" cx="600" cy="327" r="150" fill="url(#sol-halo)"/>
    <g><circle cx="600" cy="327" r="62" fill="#6b4a1f"/><circle cx="600" cy="327" r="56" fill="url(#sol-esfera)"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<text x="${(600 + Math.sin(a) * 43).toFixed(1)}" y="${(327 - Math.cos(a) * 43 + 4.5).toFixed(1)}" text-anchor="middle">${['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>`; }).join('')}
      <path id="sol-hora" d="M600 331V301" stroke="#1d1b2c" stroke-width="7" stroke-linecap="round"/><path id="sol-min" d="M600 333V287" stroke="#1d1b2c" stroke-width="4.5" stroke-linecap="round"/><circle cx="600" cy="327" r="5" fill="#1d1b2c"/></g>
    <g id="sol-bola-g"><circle cx="600" cy="50" r="46" fill="url(#sol-halo)"/><circle cx="600" cy="50" r="21" fill="url(#sol-bola)" stroke="#7a5200" stroke-width="2"/><path d="M579 50h42M600 29c-12 12-12 30 0 42 12-12 12-30 0-42" fill="none" stroke="#9a6a00" stroke-width="2"/></g>
    <path d="M0 735h1200v65H0z" fill="#2b2550"/><g fill="#0d0b1e">${gente}</g></svg>`;
}
function nvPuertaDelSol(otra = false) {
  nvParar?.();
  const f = diaFiesta(), a = nvAnyoNuevo(f), profe = Nube.isAdmin(), ini = performance.now();
  const ya = !otra && f.slice(5) === '12-31' && nvSegundos() < NV_CAMPANADAS + NV_FINAL;
  if (ya && nvSegundos() > NV_CAMPANADAS - 60) nvPref.set('campanadas-vistas', f);
  const reloj = () => (ya ? nvSegundos() - NV_CAMPANADAS : (performance.now() - ini) / 1000 - 34);
  nvSonar(); leerPegProfe();
  const $d = document.createElement('dialog');
  $d.className = 'nv-escena plaza'; $d.setAttribute('aria-label', 'Las campanadas en la Puerta del Sol');
  $d.innerHTML = `${nvPlaza()}<canvas aria-hidden="true" hidden></canvas><div class="sol-faroles" aria-hidden="true"></div><button type="button" class="boton mini sol-cerrar" data-s="cerrar">✕ Salir</button><button type="button" class="boton mini sol-sonido" data-s="sonido">🔊 Activar el sonido</button>
    <div class="sol-mando"><p class="sol-txt" role="status" aria-live="polite"></p><p class="sol-sub"></p><div class="sol-uvas" aria-hidden="true">${'<i>🟢</i>'.repeat(12)}</div><button type="button" class="boton principal sol-comer" data-s="uva" disabled>🍇 ¡Comer la uva!</button></div>`;
  document.body.append($d); $d.showModal();
  const $ = (s) => $d.querySelector(s), $txt = $('.sol-txt'), $sub = $('.sol-sub'), $uva = $('.sol-comer');
  let vivo = true, uvas = 0, sonadas = 0, fin = false, visto = '';
  const cerrar = () => { if (!vivo) return; vivo = false; nvParar = null; clearInterval(tic); if (ya && reloj() > -60) nvPref.set('campanadas-vistas', f); $d.remove(); document.dispatchEvent(new Event('nv-cerrada')); if (/^#?\/?$/.test(location.hash)) ruta(); marcarLucesHechas(); };
  nvParar = cerrar;
  $d.addEventListener('close', cerrar); $d.addEventListener('cancel', cerrar);
  const pon = (t, s) => { if (visto === t + s) return; visto = t + s; $txt.textContent = t; $sub.textContent = s; };
  const pintaUvas = () => { [...$('.sol-uvas').children].forEach((u, i) => { u.className = i < uvas ? 'comida' : i < sonadas ? 'toca' : ''; }); $uva.disabled = uvas >= sonadas; $uva.textContent = uvas >= 12 ? '¡Las doce!' : `🍇 ¡Comer la uva ${uvas + 1}!`; };
  const golpe = () => { if (nvQuieto()) return; $('.sol-campana').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-in-out' }); $('.sol-halo').animate([{ opacity: 1, transform: 'scale(1.25)' }, { opacity: 0.35, transform: 'scale(1)' }], { duration: 1500, easing: 'ease-out' }); };
  // Lo que pasa en cada momento (en segundos desde la primera campanada)
  const pasos = [
    ...Array.from({ length: 22 }, (_, i) => [-30 + i * 0.62, () => nvCampana([1047, 1319, 1568, 2093, 1760, 1397][i % 6], 0.1, 1.2)]), // el carillón, mientras baja la bola
    ...[-12, -9, -6, -3].map((t) => [t, () => { nvCampana(523, 0.25, 1.8); nvCampana(392, 0.25, 2, 0.7); golpe(); }]),
    ...Array.from({ length: 12 }, (_, i) => [i * 3, () => { sonadas = i + 1; nvCampana(196, 0.6, 4.6); golpe(); pintaUvas(); }]),
    [NV_FINAL, () => final()],
  ];
  let sig = 0; { const t = reloj(); while (sig < pasos.length - 1 && pasos[sig][0] < t - 1) sig++; sonadas = Math.max(0, Math.min(12, Math.floor(t / 3) + 1)); pintaUvas(); }
  const marca = () => {
    if (!vivo) return;
    const t = reloj();
    while (sig < pasos.length && pasos[sig][0] <= t) pasos[sig++][1]();
    $('.sol-sonido').hidden = !nvAudio || nvAudio.state === 'running';
    if (fin) return;
    const m = Math.min(0, t) / 60; // el reloj de la torre marca nuestra medianoche
    $('#sol-min').setAttribute('transform', `rotate(${m * 6} 600 327)`); $('#sol-hora').setAttribute('transform', `rotate(${m * 0.5} 600 327)`);
    $('#sol-bola-g').setAttribute('transform', `translate(0 ${t < -30 ? 0 : t > -15 ? 88 : ((t + 30) / 15) * 88})`);
    if (t < -30) pon(nvCuenta(-t), 'Preparad las doce uvas. A las 17:40, una con cada campanada.');
    else if (t < -13) pon('¡Baja la bola!', 'Ahora suenan los cuartos. Todavía no se come ninguna uva.');
    else if (t < 0) pon('¡Los cuartos!', 'Ding, dong. ¡Quietos con las uvas!');
    else pon(String(Math.min(12, Math.floor(t / 3) + 1)), t < 33 ? '¡Una uva con cada campanada!' : '¡La última!');
    $('.sol-mando').classList.toggle('grande', t < -30 || (t >= 0 && t < 36));
  };
  const tic = setInterval(marca, 60);
  function final() {
    fin = true; $d.classList.add('fin');
    const todas = uvas === 12, nueva = ganar('e-campanadas', todas), cv = $('canvas');
    cv.hidden = false; nvFuegos(cv, () => vivo, String(a)); confeti();
    [0, 0.25, 0.5, 0.75, 1].forEach((s, i) => nvCampana([523, 659, 784, 1047, 1319][i], 0.22, 2.4, s));
    const deseo = nvPref.get(`deseo-${a}`, '');
    $('.sol-mando').className = 'sol-mando sol-fin';
    $('.sol-mando').innerHTML = `<h2>¡Feliz ${a}!</h2><p>${todas ? '¡Las doce uvas a tiempo! Este año viene con suerte.' : uvas ? `${uvas === 1 ? 'Una uva' : `${uvas} uvas`} de doce. ¡El año que viene, todas!` : '¡Que sea un año estupendo para toda la clase!'}</p>
      ${nueva ? `<p class="sol-premio">${dibPegatina(pegatina('e-campanadas'), { oro: todas })}<span>Pegatina especial «Las doce campanadas»${todas ? ', dorada' : ''}${profe ? ', para toda la clase' : ''}.</span></p>` : ''}
      <form class="sol-deseo"><label for="sol-deseo">🏮 ${profe ? `El deseo de la clase para ${a}` : `Mi deseo para ${a}`}</label><span><input id="sol-deseo" maxlength="60" autocomplete="off" placeholder="Aprender a…" value="${esc(deseo)}"><button class="boton principal">Soltar el farolillo</button></span><small>Se guarda solo en este dispositivo.</small></form>`;
    $('.sol-deseo').onsubmit = (e) => {
      e.preventDefault();
      const t = $('#sol-deseo').value.trim(); if (!t) return $('#sol-deseo').focus();
      nvPref.set(`deseo-${a}`, t); const otraPeg = ganar('e-farol');
      $('.sol-deseo').innerHTML = `<p class="sol-premio">${dibPegatina(pegatina('e-farol'))}<span>Tu farolillo ya vuela sobre la plaza.${otraPeg ? ' Has ganado la pegatina «Farolillo de los deseos».' : ''}</span></p><button type="button" class="boton" data-s="cerrar">Volver a la web</button>`;
      nvFarolillos($('.sol-faroles'), t);
    };
  }
  $d.addEventListener('click', (e) => {
    nvSonar();
    const s = e.target.closest('[data-s]')?.dataset.s;
    if (s === 'cerrar') cerrar();
    else if (s === 'uva' && uvas < sonadas) { uvas++; pintaUvas(); }
  });
  marca();
}
function nvFarolillos($f, texto) { // el del deseo sube despacio, acompañado de otros
  const uno = (t, x, tam, dur, espera) => {
    const el = document.createElement('div'); el.className = 'farol'; el.style.cssText = `left:${x}%;--t:${tam}px`; el.innerHTML = '<span></span>'; el.firstChild.textContent = t; $f.append(el);
    const a = el.animate([{ transform: 'translate(-50%, 20vh)' }, { transform: `translate(calc(-50% + ${Math.random() * 16 - 8}vw), -125vh)` }], { duration: dur, delay: espera, easing: 'linear', fill: 'both' });
    a.onfinish = () => el.remove();
  };
  uno(texto, 50, Math.min(210, innerWidth * 0.48), 17000, 0);
  for (let i = 0; i < 16; i++) uno('', 4 + ((i * 23) % 93), 30 + ((i * 17) % 44), 12000 + ((i * 1300) % 9000), 500 + i * 450);
}

// ---------- La carta del búho ----------
// Solo el lunes 21 y el martes 22 de diciembre de 2026, la primera vez que alguien abre la web: el búho llega volando con
// la carta del profe, se posa y la suelta, y la carta (figuras/nv-carta.webp) se despliega en grande. ?carta la fuerza.
// El búho que vuela (nv-buho-vuela.png) está recortado de la propia carta, así que al posarse encaja con el de la imagen.
const NV_CARTA = 'Buenos días, chicos: Os dejo una serie de retos interactivos para que consigáis unas pegatinas únicas. ¡Enhorabuena a todos por el esfuerzo y el trabajo de este trimestre! Os deseo unas felices fiestas. Os echo mucho de menos y espero que lo paséis genial durante las vacaciones. ¡Un abrazo!';
const NV_CARTA_DIAS = ['2026-12-21', '2026-12-22'];
function nvCartaBuho({ forzar = false } = {}) {
  if (location.hash.startsWith('#/ver')) return;
  if (!forzar && (!NV_CARTA_DIAS.includes(diaFiesta()) || nvPref.get('carta-buho', ''))) return;
  const abierto = document.querySelector('dialog[open]');
  if (abierto) { abierto.addEventListener('close', () => setTimeout(() => nvCartaBuho({ forzar }), 400), { once: true }); return; }
  if (!forzar) nvPref.set('carta-buho', diaFiesta());
  const quieto = nvQuieto(), $d = document.createElement('dialog');
  const ala = (lado) => `<svg class="bu-ala ${lado}" viewBox="0 0 120 90" aria-hidden="true"><g${lado === 'der' ? ' transform="matrix(-1 0 0 1 120 0)"' : ''}><path d="M110 20C70 0 20 10 4 60c18-10 30-8 40-2-8 4-14 12-16 22 16-8 30-8 44-2 12-16 30-30 38-58z" fill="#8a5a32" stroke="#3b2414" stroke-width="3" stroke-linejoin="round"/><path d="M100 26C70 16 36 24 18 50M96 34C70 30 48 40 36 60M90 44c-16 2-30 12-40 26" fill="none" stroke="#e7c79b" stroke-width="4" stroke-linecap="round" opacity=".8"/></g></svg>`;
  $d.className = 'nv-escena bu-carta'; $d.setAttribute('aria-label', 'Carta del profe');
  $d.innerHTML = `<div class="bu-fondo" aria-hidden="true"></div><div class="bu-nieve" aria-hidden="true"><i></i><i></i></div>
    <h2 class="bu-titulo">¡Ha llegado una carta!</h2>
    <div class="bu-escena">
      <img class="bu-papel" src="figuras/nv-carta.webp" alt="${esc(NV_CARTA)}">
      <div class="bu-vuelo"><div class="bu-bota">${ala('izq')}${ala('der')}<span class="bu-plegada" aria-hidden="true"></span><img class="bu-buho" src="figuras/nv-buho-vuela.png" alt=""></div></div>
    </div>
    <p class="acciones"><a class="boton principal" href="#/retos" data-cierra>🏘️ ¡Ir a los retos!</a><button type="button" class="boton" data-cierra>Cerrar</button></p>`;
  document.body.append($d); $d.showModal();
  $d.addEventListener('close', () => $d.remove());
  $d.addEventListener('click', (e) => { if (e.target.closest('[data-cierra]')) $d.close(); });
  const $v = $d.querySelector('.bu-vuelo'), $p = $d.querySelector('.bu-papel'), $ir = $d.querySelector('.boton.principal');
  const fin = () => { $d.classList.add('posado', 'suelta', 'leida'); $ir.focus({ preventScroll: true }); };
  if (quieto) return fin();
  $d.classList.add('volando');
  const imgs = [...$d.querySelectorAll('img')].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; })));
  Promise.all(imgs).then(() => {
    const vuelo = $v.animate([
      { transform: 'translate(-85vw, 30vh) rotate(-14deg) scale(.45)' },
      { transform: 'translate(-55vw, -6vh) rotate(8deg) scale(.55)', offset: 0.25 },
      { transform: 'translate(-25vw, 22vh) rotate(-8deg) scale(.65)', offset: 0.5 },
      { transform: 'translate(-6vw, -10vh) rotate(6deg) scale(.85)', offset: 0.75 },
      { transform: 'translate(0, -3vh) rotate(-2deg) scale(1)', offset: 0.92 },
      { transform: 'none' }], { duration: 4200, easing: 'ease-in-out', fill: 'backwards' });
    vuelo.onfinish = () => {
      $d.classList.replace('volando', 'posado');
      setTimeout(() => {
        $d.classList.add('suelta');
        $p.animate([{ clipPath: 'inset(27% 3% 72% 37%)', filter: 'brightness(1.4)' }, { clipPath: 'inset(0 0 0 0)', filter: 'none' }], { duration: 1500, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' })
          .onfinish = () => { fin(); nvSonar(); };
      }, 500);
    };
  });
}
