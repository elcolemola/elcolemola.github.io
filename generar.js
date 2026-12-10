// generar.js — Zona del profe: generador de fichas (cuentas, tablas, problemas, series, sopas de letras, crucigramas,
// caligrafía y completar) y generador de exámenes con banco de preguntas, versiones A/B y solucionario.

const LINEA_NOMBRE = '<div class="nombre"><span>Nombre:</span><span class="c">Fecha:</span></div>';
const CSS_FICHA = `.enun{font-weight:700;margin:2mm 0 5mm}
.ops{display:grid;grid-template-columns:repeat(var(--col,4),1fr);gap:9mm 5mm;align-items:start}
.op{font-family:"Courier New",monospace;font-size:19pt;line-height:1.25;justify-self:center;text-align:right;min-width:30mm;position:relative}
.op .n{position:absolute;left:-7mm;top:0;font:9pt Arial,sans-serif;color:#666}
.op .l{border-top:2.5px solid #111;margin-top:1mm;height:15mm}
.oph{display:grid;grid-template-columns:repeat(var(--col,2),1fr);gap:6mm 10mm;font-size:16pt}.oph div{white-space:nowrap}
.dv{display:inline-grid;grid-template-columns:auto auto;font-family:"Courier New",monospace;font-size:19pt;justify-self:center;position:relative}
.dv .n{position:absolute;left:-7mm;top:0;font:9pt Arial,sans-serif;color:#666}.dv .a{padding-right:2mm}.dv .b{border-left:2.5px solid #111;border-bottom:2.5px solid #111;padding:0 3mm}.dv .h{height:24mm}
.prob{border:1.5px solid #333;border-radius:3mm;padding:3mm 4mm;margin:0 0 5mm;break-inside:avoid}.prob p{margin:0 0 2mm}
.prob .zona{display:grid;grid-template-columns:1fr 1fr;gap:3mm}.prob .zona div{border:1px dashed #888;border-radius:2mm;height:26mm;padding:1mm 2mm;font-size:9pt;color:#666}.prob .sol{grid-column:1/-1;height:10mm!important}
.serie{font-size:16pt;margin:0 0 6mm;letter-spacing:.5px}
.sopa,.cruci{border-collapse:collapse;margin:0 auto 5mm;width:auto}.sopa td{width:8.5mm;height:8.5mm;padding:0;text-align:center;font:600 15pt "Courier New",monospace;border:1px solid #bbb}
.sopa td.s{background:#ffe58f;font-weight:800}.palabras{columns:3;font-size:13pt;margin:0;padding-left:5mm}
.cruci td{width:9mm;height:9mm;padding:0;border:0;position:relative;text-align:center;font:700 14pt Arial,sans-serif;vertical-align:middle}.cruci td.c{border:1.5px solid #111}.cruci td i{position:absolute;left:.6mm;top:0;font:8pt Arial,sans-serif}
.pistas{display:grid;grid-template-columns:1fr 1fr;gap:6mm}.pistas ol{padding-left:0;list-style:none}.pistas li b{display:inline-block;min-width:6mm}
.pauta{height:var(--alto,15mm);margin:0 0 4mm;background:linear-gradient(#9fc1e8,#9fc1e8) 0 0/100% 1px no-repeat,linear-gradient(#cfe0f3,#cfe0f3) 0 33.3%/100% 1px no-repeat,linear-gradient(#e8f1fb,#e8f1fb) 0 33.3%/100% 33.4% no-repeat,linear-gradient(#3f7fc4,#3f7fc4) 0 66.6%/100% 1.5px no-repeat,linear-gradient(#9fc1e8,#9fc1e8) 0 100%/100% 1px no-repeat;
  font-size:calc(var(--alto,15mm) * .62);line-height:calc(var(--alto,15mm) * 1.02);padding-left:2mm;white-space:nowrap;overflow:hidden;font-family:"Comic Sans MS","Segoe Print","Chalkboard SE",cursive}
.pauta.gris{color:#b8b8b8}.texto-huecos{font-size:15pt;line-height:2.1}
.sols{font-size:11pt}.sols ol{columns:2}`;

const FI_TIPOS = {
  operaciones: ['➕', 'Cuentas'], tablas: ['✖️', 'Tablas de multiplicar'], problemas: ['🧮', 'Problemas'], series: ['🔢', 'Series'],
  sopa: ['🔤', 'Sopa de letras'], crucigrama: ['🧩', 'Crucigrama'], caligrafia: ['✍️', 'Caligrafía'], huecos: ['📝', 'Completar palabras'],
};
const FI = { tipo: 'operaciones', datos: null };
const FI_OPC = (tipo) => ({
  operaciones: [
    { name: 'op', label: 'Operación', type: 'select', value: 'suma', options: [['suma', 'Sumas'], ['resta', 'Restas'], ['multi', 'Multiplicaciones'], ['divi', 'Divisiones'], ['mezcla', 'Sumas y restas']] },
    { name: 'c1', label: 'Cifras del primer número', type: 'select', value: '3', options: [1, 2, 3, 4, 5, 6].map((n) => [n, n]) },
    { name: 'c2', label: 'Cifras del segundo número (o del divisor)', type: 'select', value: '2', options: [1, 2, 3, 4].map((n) => [n, n]) },
    { name: 'llevar', label: 'Sumas y restas', type: 'select', value: 'si', options: [['si', 'Con llevadas'], ['no', 'Sin llevadas']] },
    { name: 'resto', label: 'Divisiones', type: 'select', value: 'no', options: [['no', 'Exactas'], ['si', 'Con resto']] },
    { name: 'formato', label: 'Cómo se escriben', type: 'select', value: 'v', options: [['v', 'En vertical (para hacerlas)'], ['h', 'En línea']] },
    { name: 'n', label: 'Cuántas', type: 'number', value: 12, min: 2, max: 40 }],
  tablas: [
    { name: 'tablas', label: 'Tablas (separadas por comas)', value: '2, 3, 4, 5' },
    { name: 'modo', label: 'Qué falta', type: 'select', value: 'res', options: [['res', 'El resultado'], ['mezcla', 'El resultado o un factor']] },
    { name: 'n', label: 'Cuántas', type: 'number', value: 30, min: 5, max: 60 }],
  problemas: [
    { name: 'op', label: 'Operación', type: 'select', value: 'mezcla', options: [['suma', 'Sumar'], ['resta', 'Restar'], ['multi', 'Multiplicar'], ['divi', 'Dividir'], ['mezcla', 'De todo un poco']] },
    { name: 'nivel', label: 'Números hasta', type: 'select', value: '100', options: [['20', '20'], ['100', '100'], ['1000', '1.000'], ['10000', '10.000'], ['100000', '100.000']] },
    { name: 'n', label: 'Cuántos', type: 'number', value: 4, min: 1, max: 10 }],
  series: [
    { name: 'modo', label: 'Tipo', type: 'select', value: 'mezcla', options: [['suma', 'Sumando'], ['resta', 'Restando'], ['mezcla', 'Sumando y restando']] },
    { name: 'paso', label: 'De cuánto en cuánto, como mucho', type: 'number', value: 10, min: 1, max: 1000 },
    { name: 'inicio', label: 'Empezar como mucho en', type: 'number', value: 100, min: 1, max: 100000 },
    { name: 'n', label: 'Cuántas series', type: 'number', value: 8, min: 1, max: 16 }],
  sopa: [
    { name: 'palabras', label: 'Palabras (una por línea o separadas por comas)', type: 'textarea', value: '' },
    { name: 'tam', label: 'Tamaño', type: 'select', value: '12', options: [8, 10, 12, 14, 16].map((n) => [n, `${n} × ${n}`]) },
    { name: 'dif', label: 'Direcciones', type: 'select', value: '2', options: [['1', 'Horizontal y vertical'], ['2', 'También en diagonal'], ['3', 'También al revés']] }],
  crucigrama: [
    { name: 'pares', label: 'Palabra y pista, una por línea: «gato: animal que maúlla»', type: 'textarea', value: '', rows: 8 }],
  caligrafia: [
    { name: 'texto', label: 'Texto (cada línea va en un renglón)', type: 'textarea', value: '' },
    { name: 'modo', label: 'Modo', type: 'select', value: 'repasar', options: [['repasar', 'Repasar (en gris) y copiar'], ['copiar', 'Copiar debajo']] },
    { name: 'alto', label: 'Tamaño de la pauta', type: 'select', value: '15', options: [['20', 'Grande'], ['15', 'Mediana'], ['11', 'Pequeña']] },
    { name: 'vacios', label: 'Renglones para copiar después de cada línea', type: 'number', value: 2, min: 0, max: 6 }],
  huecos: [
    { name: 'texto', label: 'Texto', type: 'textarea', value: '', rows: 6 },
    { name: 'modo', label: 'Qué se quita', type: 'select', value: 'vocales', options: [['vocales', 'Las vocales'], ['letra', 'Una letra de cada palabra'], ['palabras', 'Algunas palabras']] }],
})[tipo];
const FI_ENUN = { operaciones: 'Resuelve las operaciones.', tablas: 'Completa.', problemas: 'Lee y resuelve los problemas.', series: 'Completa las series.', sopa: 'Encuentra las palabras en la sopa de letras.', crucigrama: 'Completa el crucigrama.', caligrafia: 'Repasa y copia con buena letra.', huecos: 'Completa las palabras que faltan.' };

async function paginaFichas() {
  await paginaZP('fichas', { sala: false, pintar: async ($c) => {
    $c.innerHTML = `<div class="chips fi-tipos">${Object.entries(FI_TIPOS).map(([k, [e, t]]) => `<button class="chip${k === FI.tipo ? ' on' : ''}" type="button" data-fi-tipo="${k}">${e} ${t}</button>`).join('')}</div>
      <div class="pl-rellenar"><form id="fi-form" class="panel zp-form"></form>
      <div class="pl-vista"><iframe id="fi-vista" title="Vista previa de la ficha" sandbox="allow-same-origin"></iframe></div></div>`;
    pintarFormFicha();
  } });
}
function pintarFormFicha() {
  const $f = document.getElementById('fi-form'), prev = pref.get(`ficha-${FI.tipo}`, {});
  $f.innerHTML = `<div class="zp-rejilla">${campoZP({ name: 'titulo', label: 'Título', value: prev.titulo ?? FI_TIPOS[FI.tipo][1], ancho: true })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: prev.curso ?? '', options: opCursos('—'), optional: true })}
      ${campoZP({ name: 'enun', label: 'Enunciado', value: prev.enun ?? FI_ENUN[FI.tipo], ancho: true })}
      ${FI_OPC(FI.tipo).map((o) => campoZP({ ...o, value: prev[o.name] ?? o.value, ancho: o.type === 'textarea' })).join('')}</div>
    <label class="dlg-check"><input type="checkbox" name="sols"${prev.sols === false ? '' : ' checked'}> Imprimir también las soluciones (en otra hoja)</label>
    <p class="dlg-error" id="fi-error"></p>
    ${botonesDoc('<button class="boton" type="button" data-fi-otra>🎲 Otra versión</button>')}
    <p class="pista">Las fichas se hacen en tu dispositivo. Al guardarlas en la sala, las soluciones se guardan aparte con «_» delante para que nunca se publiquen.</p>`;
  let t;
  $f.addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => generarFicha(e.target.name === 'titulo' || e.target.name === 'enun' || e.target.name === 'curso'), 400); });
  $f.addEventListener('change', () => generarFicha(false));
  $f.onsubmit = (e) => e.preventDefault();
  activarSalida($f, (accion) => {
    const v = leerFicha(), r = FI.datos;
    if (!r || r.error) { toast(r?.error || 'Rellena la ficha.', true); return []; }
    const ficha = { nombre: v.titulo || 'Ficha', html: docFicha(v, r, accion === 'imprimir' && v.sols) };
    return accion === 'imprimir' ? ficha : [ficha, { nombre: `_Soluciones - ${v.titulo || 'Ficha'}`, html: docFicha(v, r, false, true) }];
  }, { carpeta: 'Fichas' });
  generarFicha(false);
}
function leerFicha() {
  const $f = document.getElementById('fi-form'), v = {};
  $f.querySelectorAll('[name]').forEach((x) => { v[x.name] = x.type === 'checkbox' ? x.checked : x.value; });
  pref.set(`ficha-${FI.tipo}`, v);
  return v;
}
// soloTexto: si solo ha cambiado el título o el enunciado, no se vuelven a sortear los números
function generarFicha(soloTexto) {
  const v = leerFicha();
  if (!soloTexto || !FI.datos) {
    try { FI.datos = GEN[FI.tipo](v); } catch (e) { FI.datos = { error: e.message }; }
  }
  document.getElementById('fi-error').textContent = FI.datos.error || FI.datos.aviso || '';
  document.getElementById('fi-vista').srcdoc = FI.datos.error ? docCompleto('Ficha', `<p class="peque">${esc(FI.datos.error)}</p>`) : docFicha(v, FI.datos, v.sols);
}
function docFicha(v, r, conSols, soloSols = false) {
  const cab = `${cabDoc(esc(nomCurso(v.curso)), esc(v.titulo))}${soloSols ? '' : LINEA_NOMBRE}`;
  const sols = `<h1>Soluciones: ${esc(v.titulo)}</h1><div class="sols">${r.sols}</div>`;
  return docCompleto(v.titulo || 'Ficha', soloSols ? `${cabDoc(esc(nomCurso(v.curso)), 'Soluciones')}${sols}` : `${cab}<h1>${esc(v.titulo)}</h1>${v.enun ? `<p class="enun">${esc(v.enun)}</p>` : ''}${r.html}${conSols ? `<div class="salto">${cabDoc(esc(nomCurso(v.curso)), 'Soluciones')}${sols}</div>` : ''}`, { css: CSS_FICHA });
}
const numES = (n) => n.toLocaleString('es-ES');
const conCifras = (c) => azar(c === 1 ? 1 : 10 ** (c - 1), 10 ** c - 1);
const solsLista = (l) => `<ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const GEN = {
  operaciones(v) {
    const n = Math.max(2, Math.min(40, +v.n || 12)), c1 = +v.c1, c2 = Math.min(+v.c2, v.op === 'resta' || v.op === 'mezcla' ? c1 : 9);
    const items = [];
    for (let i = 0; i < n; i++) {
      const op = v.op === 'mezcla' ? (i % 2 ? 'resta' : 'suma') : v.op;
      let a, b, res, resto = 0;
      for (let intento = 0; intento < 200; intento++) {
        if (op === 'divi') {
          const d = conCifras(Math.min(c2, 3)) || 2, minA = c1 === 1 ? 1 : 10 ** (c1 - 1), maxA = 10 ** c1 - 1;
          if (d < 2 || d > maxA) continue;
          const q = azar(Math.max(1, Math.ceil(minA / d)), Math.floor(maxA / d));
          resto = v.resto === 'si' ? azar(1, d - 1) : 0;
          a = d * q + resto; b = d; res = q;
          if (a > maxA || a < minA || (v.resto === 'si' && d < 2)) continue;
        } else {
          a = conCifras(c1); b = conCifras(c2);
          if (op === 'resta' && b > a) [a, b] = [b, a];
          if (op === 'resta' && a === b) continue;
          if (v.llevar === 'no' && (op === 'suma' || op === 'resta')) {
            const da = String(a).split('').reverse(), db = String(b).split('').reverse();
            if (db.some((x, k) => (op === 'suma' ? +x + +(da[k] || 0) > 9 : +x > +(da[k] || 0)))) continue;
          }
          res = op === 'suma' ? a + b : op === 'resta' ? a - b : a * b;
        }
        break;
      }
      items.push({ op, a, b, res, resto });
    }
    const sig = { suma: '+', resta: '−', multi: '×', divi: ':' };
    const html = v.formato === 'h'
      ? `<div class="oph">${items.map((x, i) => `<div>${i + 1}) ${numES(x.a)} ${sig[x.op]} ${numES(x.b)} = ________</div>`).join('')}</div>`
      : `<div class="ops" style="--col:${items[0].op === 'divi' ? 3 : c1 > 4 ? 3 : 4}">${items.map((x, i) => (x.op === 'divi'
        ? `<div class="dv"><span class="n">${i + 1})</span><span class="a">${x.a}</span><span class="b">${x.b}</span><span class="h"></span><span></span></div>`
        : `<div class="op"><span class="n">${i + 1})</span>${x.a}<br>${sig[x.op]}&nbsp;${x.b}<div class="l"></div></div>`)).join('')}</div>`;
    return { html, sols: solsLista(items.map((x) => `${numES(x.a)} ${sig[x.op]} ${numES(x.b)} = <b>${numES(x.res)}</b>${x.resto ? ` (resto <b>${x.resto}</b>)` : ''}`)) };
  },
  tablas(v) {
    const t = (v.tablas.match(/\d+/g) || []).map(Number).filter((x) => x >= 0 && x <= 12);
    if (!t.length) throw new Error('Escribe qué tablas quieres (por ejemplo 2, 3, 4).');
    const n = Math.max(5, Math.min(60, +v.n || 30)), items = [];
    for (let i = 0; i < n; i++) { const a = t[azar(0, t.length - 1)], b = azar(1, 10); items.push({ a, b, falta: v.modo === 'mezcla' ? azar(0, 2) : 2 }); }
    const hueco = '<span style="display:inline-block;min-width:12mm;border-bottom:1.5px solid #111">&nbsp;</span>';
    return { html: `<div class="oph" style="--col:3">${items.map((x) => `<div>${x.falta === 0 ? hueco : x.a} × ${x.falta === 1 ? hueco : x.b} = ${x.falta === 2 ? hueco : x.a * x.b}</div>`).join('')}</div>`,
      sols: solsLista(items.map((x) => `${x.a} × ${x.b} = <b>${x.a * x.b}</b>`)) };
  },
  problemas(v) {
    const max = +v.nivel || 100, n = Math.max(1, Math.min(10, +v.n || 4));
    const nombres = barajar(['Lucía', 'Mateo', 'Sara', 'Hugo', 'Martina', 'Leo', 'Carla', 'Daniel', 'Aitana', 'Pelayo', 'Noa', 'Marcos', 'Covadonga', 'Iker']);
    const cosas = barajar([['canicas', 'f'], ['cromos', 'm'], ['lápices', 'm'], ['pegatinas', 'f'], ['galletas', 'f'], ['manzanas', 'f'], ['globos', 'm'], ['castañas', 'f'], ['caramelos', 'm'], ['cuentos', 'm']]);
    // c: [cosa, género] → «Cuántas canicas» / «Cuántos cromos»
    const cu = (c) => (c[1] === 'f' ? 'Cuántas' : 'Cuántos');
    const T = {
      suma: [(a, b, p, c) => `${p} tiene ${numES(a)} ${c[0]}. Le regalan ${numES(b)} más. ¿${cu(c)} ${c[0]} tiene ahora?`,
        (a, b, p, c) => `En una caja hay ${numES(a)} ${c[0]} y en otra hay ${numES(b)}. ¿${cu(c)} ${c[0]} hay en total?`,
        (a, b) => `Una biblioteca tenía ${numES(a)} libros y ha comprado ${numES(b)} más. ¿Cuántos libros tiene ahora?`],
      resta: [(a, b, p, c) => `${p} tenía ${numES(a)} ${c[0]} y ha dado ${numES(b)} a sus amigos. ¿${cu(c)} ${c[0]} le quedan?`,
        (a, b) => `En un tren viajan ${numES(a)} personas. En la estación se bajan ${numES(b)}. ¿Cuántas personas quedan en el tren?`,
        (a, b, p) => `${p} quiere comprar algo que cuesta ${numES(a)} euros. Tiene ahorrados ${numES(b)} euros. ¿Cuánto dinero le falta?`],
      multi: [(a, b, p, c) => `En cada bolsa hay ${numES(b)} ${c[0]}. ¿${cu(c)} ${c[0]} hay en ${numES(a)} bolsas?`,
        (a, b) => `Un autobús lleva ${numES(b)} pasajeros en cada viaje. ¿Cuántos pasajeros lleva en ${numES(a)} viajes?`,
        (a, b, p) => `${p} lee ${numES(b)} páginas cada día. ¿Cuántas páginas lee en ${numES(a)} días?`],
      divi: [(a, b, p, c) => `${p} quiere repartir ${numES(a)} ${c[0]} entre ${numES(b)} amigos, a partes iguales. ¿${cu(c)} le tocan a cada uno?`,
        (a, b) => `Hay ${numES(a)} alumnos y se hacen equipos de ${numES(b)}. ¿Cuántos equipos salen?`,
        (a, b) => `Se colocan ${numES(a)} sillas en ${numES(b)} filas iguales. ¿Cuántas sillas hay en cada fila?`],
    };
    const items = [];
    for (let i = 0; i < n; i++) {
      const op = v.op === 'mezcla' ? ['suma', 'resta', 'multi', 'divi'][i % (max <= 20 ? 2 : 4)] : v.op;
      let a, b, res;
      if (op === 'suma') { a = azar(2, Math.floor(max * 0.6)); b = azar(1, max - a); res = a + b; }
      else if (op === 'resta') { a = azar(Math.ceil(max * 0.3), max); b = azar(1, a - 1); res = a - b; }
      else if (op === 'multi') { b = azar(2, max <= 100 ? 10 : max <= 1000 ? 50 : 99); a = azar(2, Math.max(2, Math.min(max <= 100 ? 10 : 99, Math.floor(max / b)))); res = a * b; }
      else { b = azar(2, max <= 100 ? 9 : 25); res = azar(2, Math.max(2, Math.floor(max / b))); a = b * res; }
      const plant = T[op][azar(0, T[op].length - 1)];
      items.push({ texto: plant(a, b, nombres[i % nombres.length], cosas[i % cosas.length]), op, a, b, res });
    }
    const sig = { suma: '+', resta: '−', multi: '×', divi: ':' };
    return { html: items.map((x, i) => `<div class="prob"><p><b>${i + 1}.</b> ${esc(x.texto)}</p><div class="zona"><div>Datos</div><div>Operación</div><div class="sol">Solución:</div></div></div>`).join(''),
      sols: solsLista(items.map((x) => `${numES(x.a)} ${sig[x.op]} ${numES(x.b)} = <b>${numES(x.res)}</b>`)) };
  },
  series(v) {
    const n = Math.max(1, Math.min(16, +v.n || 8)), pasoMax = Math.max(1, +v.paso || 10), iniMax = Math.max(1, +v.inicio || 100), items = [];
    for (let i = 0; i < n; i++) {
      const baja = v.modo === 'resta' || (v.modo === 'mezcla' && i % 2 === 1), paso = azar(Math.min(2, pasoMax), pasoMax), largo = 8;
      const ini = baja ? azar(paso * largo, Math.max(paso * largo, iniMax + paso * largo)) : azar(0, iniMax);
      const nums = Array.from({ length: largo }, (_, k) => ini + (baja ? -1 : 1) * paso * k);
      const huecos = new Set(barajar([...Array(largo - 2).keys()].map((k) => k + 2)).slice(0, 3));
      items.push({ nums, huecos, paso, baja });
    }
    return { html: items.map((x, i) => `<p class="serie"><b>${i + 1})</b> ${x.nums.map((m, k) => (x.huecos.has(k) ? '_____' : numES(m))).join(', ')} …</p>`).join(''),
      sols: solsLista(items.map((x) => `${x.nums.map((m, k) => (x.huecos.has(k) ? `<b>${numES(m)}</b>` : numES(m))).join(', ')} (${x.baja ? '−' : '+'}${x.paso})`)) };
  },
  sopa(v) {
    const pal = [...new Set(v.palabras.split(/[\n,;]+/).map((p) => p.trim().toUpperCase().normalize('NFD').replace(/([AEIOU])́/g, '$1').replace(/Ñ/g, 'Ñ').replace(/[̀-ͯ]/g, '').replace(/[^A-ZÑ]/g, '')).filter((p) => p.length >= 2))];
    if (!pal.length) throw new Error('Escribe las palabras de la sopa de letras.');
    const N = +v.tam || 12, dif = +v.dif;
    const largas = pal.filter((p) => p.length > N);
    const dirs = [[0, 1], [1, 0], ...(dif >= 2 ? [[1, 1], [-1, 1]] : []), ...(dif >= 3 ? [[0, -1], [-1, 0], [-1, -1], [1, -1]] : [])];
    const g = Array.from({ length: N }, () => Array(N).fill('')), marca = Array.from({ length: N }, () => Array(N).fill(false)), puestas = [];
    for (const p of [...pal.filter((x) => x.length <= N)].sort((a, b) => b.length - a.length)) {
      let ok = false;
      for (let t = 0; t < 400 && !ok; t++) {
        const [dy, dx] = dirs[azar(0, dirs.length - 1)], y = azar(0, N - 1), x = azar(0, N - 1);
        const ey = y + dy * (p.length - 1), ex = x + dx * (p.length - 1);
        if (ey < 0 || ey >= N || ex < 0 || ex >= N) continue;
        if ([...p].every((ch, k) => !g[y + dy * k][x + dx * k] || g[y + dy * k][x + dx * k] === ch)) {
          [...p].forEach((ch, k) => { g[y + dy * k][x + dx * k] = ch; marca[y + dy * k][x + dx * k] = true; });
          ok = true; puestas.push(p);
        }
      }
    }
    const ABC = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
    const llena = g.map((f) => f.map((c) => c || ABC[azar(0, ABC.length - 1)]));
    const tabla = (sol) => `<table class="sopa">${llena.map((f, y) => `<tr>${f.map((c, x) => `<td${sol && marca[y][x] ? ' class="s"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    const faltan = pal.filter((p) => !puestas.includes(p));
    return { html: `${tabla(false)}<ul class="palabras">${puestas.sort().map((p) => `<li>${p}</li>`).join('')}</ul>`, sols: tabla(true),
      aviso: faltan.length ? `No caben: ${faltan.join(', ')}${largas.length ? ' (son más largas que la sopa)' : ''}. Prueba con una sopa más grande.` : '' };
  },
  crucigrama(v) {
    const pares = v.pares.split('\n').map((l) => l.split(/[:=]/)).filter((x) => x.length >= 2).map(([p, ...r]) => ({ p: p.trim().toUpperCase().normalize('NFD').replace(/Ñ/g, 'Ñ').replace(/[̀-ͯ]/g, '').replace(/[^A-ZÑ]/g, ''), pista: r.join(':').trim() })).filter((x) => x.p.length >= 2 && x.pista);
    if (pares.length < 2) throw new Error('Escribe al menos dos palabras con su pista, así: «gato: animal que maúlla».');
    let mejor = null;
    for (let intento = 0; intento < 30; intento++) {
      const orden = intento ? barajar(pares) : [...pares].sort((a, b) => b.p.length - a.p.length);
      const celdas = new Map(), puestas = [];
      const k = (y, x) => `${y},${x}`;
      const cabe = (p, y, x, d) => {
        const [dy, dx] = d ? [1, 0] : [0, 1];
        if (celdas.has(k(y - dy, x - dx)) || celdas.has(k(y + dy * p.length, x + dx * p.length))) return false;
        let cruces = 0;
        for (let i = 0; i < p.length; i++) {
          const cy = y + dy * i, cx = x + dx * i, c = celdas.get(k(cy, cx));
          if (c) { if (c.l !== p[i] || c[d ? 'v' : 'h']) return false; cruces++; }
          else if (celdas.has(k(cy + dx, cx + dy)) || celdas.has(k(cy - dx, cx - dy))) return false;
        }
        return cruces > 0 || !puestas.length;
      };
      const poner = (w, y, x, d) => { const [dy, dx] = d ? [1, 0] : [0, 1]; for (let i = 0; i < w.p.length; i++) { const kk = k(y + dy * i, x + dx * i), c = celdas.get(kk) || { l: w.p[i] }; c[d ? 'v' : 'h'] = true; celdas.set(kk, c); } puestas.push({ ...w, y, x, d }); };
      for (const w of orden) {
        if (!puestas.length) { poner(w, 0, 0, 0); continue; }
        let hecho = false;
        for (const q of barajar(puestas)) {
          for (let i = 0; i < q.p.length && !hecho; i++) for (let j = 0; j < w.p.length && !hecho; j++) {
            if (q.p[i] !== w.p[j]) continue;
            const d = q.d ? 0 : 1, y = q.y + (q.d ? i : 0) - (d ? j : 0), x = q.x + (q.d ? 0 : i) - (d ? 0 : j);
            if (cabe(w.p, y, x, d)) { poner(w, y, x, d); hecho = true; }
          }
          if (hecho) break;
        }
      }
      if (!mejor || puestas.length > mejor.puestas.length) mejor = { puestas, celdas };
      if (puestas.length === pares.length) break;
    }
    const { puestas, celdas } = mejor;
    const ys = puestas.flatMap((w) => [w.y, w.y + (w.d ? w.p.length - 1 : 0)]), xs = puestas.flatMap((w) => [w.x, w.x + (w.d ? 0 : w.p.length - 1)]);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const inicios = new Map();
    let num = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (puestas.some((w) => w.y === y && w.x === x)) inicios.set(`${y},${x}`, ++num);
    puestas.forEach((w) => { w.n = inicios.get(`${w.y},${w.x}`); });
    const tabla = (sol) => `<table class="cruci">${Array.from({ length: y1 - y0 + 1 }, (_, i) => `<tr>${Array.from({ length: x1 - x0 + 1 }, (_, j) => { const c = celdas.get(`${y0 + i},${x0 + j}`), n = inicios.get(`${y0 + i},${x0 + j}`); return c ? `<td class="c">${n ? `<i>${n}</i>` : ''}${sol ? c.l : ''}</td>` : '<td></td>'; }).join('')}</tr>`).join('')}</table>`;
    const lista = (d) => puestas.filter((w) => w.d === d).sort((a, b) => a.n - b.n).map((w) => `<li><b>${w.n}.</b> ${esc(w.pista)}</li>`).join('');
    const faltan = pares.filter((x) => !puestas.some((w) => w.p === x.p)).map((x) => x.p);
    return { html: `${tabla(false)}<div class="pistas"><div><h3>➡️ Horizontales</h3><ol>${lista(0)}</ol></div><div><h3>⬇️ Verticales</h3><ol>${lista(1)}</ol></div></div>`, sols: tabla(true),
      aviso: faltan.length ? `No se han podido cruzar: ${faltan.join(', ')}. Añade palabras que compartan letras o pulsa 🎲 Otra versión.` : '' };
  },
  caligrafia(v) {
    const lineas = v.texto.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lineas.length) throw new Error('Escribe el texto para practicar.');
    const alto = `${+v.alto || 15}mm`, vacios = Math.max(0, Math.min(6, +v.vacios || 0));
    return { html: lineas.map((l) => `<div class="pauta${v.modo === 'repasar' ? ' gris' : ''}" style="--alto:${alto}">${esc(l)}</div>${'<div class="pauta" style="--alto:' + alto + '"></div>'.repeat(vacios)}`).join(''), sols: `<p>${lineas.map(esc).join('<br>')}</p>` };
  },
  huecos(v) {
    const t = v.texto.trim();
    if (!t) throw new Error('Escribe el texto.');
    const VOC = /[aeiouáéíóúü]/gi;
    let i = 0;
    const out = t.replace(/[\p{L}]+/gu, (w) => {
      i++;
      if (v.modo === 'vocales') return w.replace(VOC, '_');
      if (v.modo === 'letra') { if (w.length < 3) return w; const k = azar(1, w.length - 2); return w.slice(0, k) + '_' + w.slice(k + 1); }
      return w.length > 3 && i % 4 === 0 ? '_'.repeat(Math.max(4, w.length)) : w;
    });
    return { html: `<div class="texto-huecos">${esc(out).replace(/_/g, '<span style="display:inline-block;width:.8em;border-bottom:1.5px solid #111">&nbsp;</span>').replace(/\n/g, '<br>')}</div>`, sols: `<p class="texto-huecos">${esc(t).replace(/\n/g, '<br>')}</p>` };
  },
};
document.addEventListener('click', (e) => {
  if (!location.hash.startsWith('#/fichas')) return;
  const b = e.target.closest('[data-fi-tipo]');
  if (b) { FI.tipo = b.dataset.fiTipo; FI.datos = null; document.querySelectorAll('[data-fi-tipo]').forEach((x) => x.classList.toggle('on', x === b)); pintarFormFicha(); }
  else if (e.target.closest('[data-fi-otra]')) generarFicha(false);
});

// ---------- 📝 Generador de exámenes: banco de preguntas ----------
const PR_TIPOS = { abierta: '✍️ Respuesta abierta', test: '🔘 Tipo test', vf: '✅ Verdadero o falso', huecos: '▁ Completar huecos', unir: '🔗 Unir con flechas' };
const PR = { lista: [], curso: '', asig: '', tema: '', texto: '', marcadas: new Set() };
async function paginaPreguntas() {
  await paginaZP('preguntas', { pintar: async ($c, vigente) => {
    const d = await run(() => Nube.sala.json('preguntas.json', { lista: [] }));
    if (!vigente()) return;
    PR.lista = d.lista || [];
    $c.innerHTML = `<section class="panel"><h2>1️⃣ Tus preguntas</h2>
        <p class="pista">Guarda preguntas por curso, área y tema. Luego marca las que quieras (o elígelas al azar) y la web hace el examen, con versión A y B y el solucionario.</p>
        <div class="herramientas"><label class="buscador mini"><span aria-hidden="true">🔎</span><input type="search" id="pr-buscar" placeholder="Buscar…" aria-label="Buscar preguntas" value="${esc(PR.texto)}"></label>
          <button class="boton principal" type="button" data-pr-nueva>➕ Nueva pregunta</button></div>
        <div class="herramientas"><label class="orden">Curso <select id="pr-curso">${opCursos('Todos').map(([v, t]) => `<option value="${esc(v)}"${v === PR.curso ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label class="orden">Área <select id="pr-asig">${opAsigs('Todas').map(([v, t]) => `<option value="${esc(v)}"${v === PR.asig ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label class="orden">Tema <select id="pr-tema"></select></label></div>
        <div id="pr-editor"></div><div id="pr-lista"></div></section>
      <section class="panel" id="pr-examen"></section>`;
    document.getElementById('pr-buscar').oninput = (e) => { PR.texto = e.target.value; pintarListaPR(); };
    for (const k of ['curso', 'asig', 'tema']) document.getElementById(`pr-${k}`).onchange = (e) => { PR[k] = e.target.value; if (k !== 'tema') PR.tema = ''; pintarListaPR(); };
    pintarListaPR();
  } });
}
const filtradasPR = () => { const t = norm(PR.texto.trim()); return PR.lista.filter((q) => (!PR.curso || q.curso === PR.curso) && (!PR.asig || q.asig === PR.asig) && (!PR.tema || q.tema === PR.tema) && (!t || norm([q.enunciado, q.tema, (q.opciones || []).join(' ')].join(' ')).includes(t))); };
function pintarListaPR() {
  const $l = document.getElementById('pr-lista');
  if (!$l) return;
  const temas = [...new Set(PR.lista.filter((q) => (!PR.curso || q.curso === PR.curso) && (!PR.asig || q.asig === PR.asig)).map((q) => q.tema).filter(Boolean))].sort(ordenar);
  if (PR.tema && !temas.includes(PR.tema)) PR.tema = '';
  document.getElementById('pr-tema').innerHTML = [['', 'Todos'], ...temas.map((t) => [t, t])].map(([v, t]) => `<option value="${esc(v)}"${v === PR.tema ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const l = filtradasPR();
  for (const id of PR.marcadas) if (!PR.lista.some((q) => q.id === id)) PR.marcadas.delete(id);
  $l.innerHTML = l.length ? `<div class="acciones izq pr-sel"><button class="boton mini" type="button" data-pr-todas>☑️ Marcar estas ${l.length}</button><button class="boton mini" type="button" data-pr-ninguna>Desmarcar todo</button>
      <button class="boton mini" type="button" data-pr-azar>🎲 Elegir al azar…</button></div>
    <ul class="pr-lista">${l.map((q) => `<li class="pr-item"><label class="pr-marca"><input type="checkbox" data-pr-marcar="${esc(q.id)}"${PR.marcadas.has(q.id) ? ' checked' : ''} aria-label="Usar en el examen"></label>
      <div class="pr-txt"><small>${esc(PR_TIPOS[q.tipo])} · ${esc([nomCurso(q.curso), nomAsig(q.asig), q.tema].filter(Boolean).join(' · '))} · ${q.puntos || 1} p.</small><b>${esc(q.enunciado.replace(/\[|\]/g, ''))}</b></div>
      <div class="mat-ops">${puedeZP(q) ? `<button class="boton mini" type="button" data-pr-editar="${esc(q.id)}">✏️</button>` : ''}<button class="boton mini" type="button" data-pr-copiar="${esc(q.id)}" title="Duplicar">📑</button>${puedeZP(q) ? `<button class="boton mini peligro" type="button" data-pr-borrar="${esc(q.id)}" aria-label="Borrar">🗑️</button>` : ''}</div></li>`).join('')}</ul>`
    : `<div class="vacio"><span>📝</span><p>${PR.lista.length ? 'No hay preguntas con esos filtros.' : 'Todavía no hay preguntas. Añade la primera.'}</p></div>`;
  pintarExamenPR();
}
function pintarExamenPR() {
  const $e = document.getElementById('pr-examen'), n = PR.marcadas.size;
  const qs = PR.lista.filter((q) => PR.marcadas.has(q.id)), pts = qs.reduce((s, q) => s + (+q.puntos || 1), 0);
  const prev = pref.get('examen-gen', {});
  $e.innerHTML = `<h2>2️⃣ Hacer el examen</h2>${n ? `<p><b>${n} ${n === 1 ? 'pregunta marcada' : 'preguntas marcadas'}</b> · ${pts} puntos en total.</p>
    <form id="ex-form" class="zp-form"><div class="zp-rejilla">${campoZP({ name: 'titulo', label: 'Título', value: prev.titulo || 'Examen', ancho: true })}
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: PR.curso || qs[0]?.curso || '', options: opCursos('—'), optional: true })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: PR.asig || qs[0]?.asig || '', options: opAsigs('—'), optional: true })}
      ${campoZP({ name: 'versiones', label: 'Versiones', type: 'select', value: prev.versiones || '2', options: [['1', 'Una'], ['2', 'Dos (A y B, con las preguntas y respuestas cambiadas de orden)']] })}
      ${campoZP({ name: 'instr', label: 'Instrucciones', value: prev.instr ?? 'Lee con atención cada pregunta antes de contestar.', ancho: true, optional: true })}</div>
      <label class="dlg-check"><input type="checkbox" name="barajar"${prev.barajar === false ? '' : ' checked'}> Cambiar el orden de las preguntas</label>
      <label class="dlg-check"><input type="checkbox" name="puntos"${prev.puntos === false ? '' : ' checked'}> Poner los puntos de cada pregunta</label>
      ${botonesDoc()}<p class="pista">«Imprimir» saca todas las versiones y el solucionario. En la sala, el solucionario se guarda con «_» delante para que nunca se publique.</p></form>`
    : '<p class="pista">Marca las preguntas que quieras en la lista de arriba ☝️ (o usa 🎲 Elegir al azar).</p>'}`;
  const $f = document.getElementById('ex-form');
  if (!$f) return;
  activarSalida($f, (accion) => {
    const v = Object.fromEntries([...$f.querySelectorAll('[name]')].map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value.trim()]));
    pref.set('examen-gen', v);
    const docs = hacerExamen(v, PR.lista.filter((q) => PR.marcadas.has(q.id)));
    if (accion === 'imprimir') return { nombre: v.titulo, html: docCompleto(v.titulo, docs.map((d) => d.cuerpo).join('<div class="salto"></div>'), { css: CSS_EXAMEN }) };
    return docs.map((d) => ({ nombre: d.nombre, html: docCompleto(d.nombre, d.cuerpo, { css: CSS_EXAMEN }) }));
  }, { carpeta: 'Exámenes' });
}
const CSS_EXAMEN = `.pq{margin:0 0 6mm;break-inside:avoid}.pq-enun{font-weight:700;margin:0 0 2mm}.pq-pts{float:right;font-weight:400;font-size:10pt;color:#444}
.pq ol{list-style:lower-alpha;padding-left:9mm}.pq li{margin:1.2mm 0}.vf{margin-left:4mm}.unir{display:grid;grid-template-columns:1fr 1fr;gap:1mm 20mm;margin-left:4mm}.unir span:nth-child(odd)::after{content:" •";float:right}.unir span:nth-child(even)::before{content:"• "}
.lineas div{border-bottom:1px solid #777;height:9mm}.hueco{display:inline-block;min-width:28mm;border-bottom:1.5px solid #111}.nota{float:right;border:1.5px solid #111;border-radius:2mm;padding:2mm 5mm;margin-left:5mm}`;
function hacerExamen(v, qs) {
  const versiones = v.versiones === '2' ? ['A', 'B'] : [''];
  const total = qs.reduce((s, q) => s + (+q.puntos || 1), 0);
  const cab = (ver, sol) => `${cabDoc(esc([nomCurso(v.curso), nomAsig(v.asig)].filter(Boolean).join(' · ')), sol ? `Solucionario${ver ? ` · versión ${ver}` : ''}` : ver ? `Versión ${ver}` : '')}`;
  const salida = [], sols = [];
  versiones.forEach((ver, vi) => {
    const orden = v.barajar && (vi > 0 || versiones.length === 1) ? barajar(qs) : vi > 0 ? [...qs].reverse() : [...qs];
    const cuerpo = [], sol = [];
    orden.forEach((q, i) => {
      const pts = v.puntos ? `<span class="pq-pts">(${+q.puntos || 1} p.)</span>` : '';
      let h = '', s = '';
      if (q.tipo === 'test') {
        const ops = (q.opciones || []).map((t, k) => ({ t, ok: k === +q.correcta }));
        const o = vi > 0 ? barajar(ops) : ops;
        h = `<ol>${o.map((x) => `<li>${esc(x.t)}</li>`).join('')}</ol>`;
        const k = o.findIndex((x) => x.ok); s = `${'abcdefgh'[k] || '?'}) ${esc(o[k]?.t || '')}`;
      } else if (q.tipo === 'vf') { h = '<p class="vf">☐ Verdadero &nbsp;&nbsp;&nbsp; ☐ Falso</p>'; s = q.correcta === 'f' ? 'Falso' : 'Verdadero'; }
      else if (q.tipo === 'unir') {
        const pares = q.pares || [], der = barajar(pares.map((p) => p[1]));
        h = `<div class="unir">${pares.map((p, k) => `<span>${esc(p[0])}</span><span>${esc(der[k])}</span>`).join('')}</div>`;
        s = pares.map((p) => `${esc(p[0])} → ${esc(p[1])}`).join('; ');
      } else if (q.tipo === 'huecos') { s = esc(q.enunciado).replace(/\[([^\]]+)\]/g, '<b>$1</b>'); }
      else { h = `<div class="lineas">${'<div></div>'.repeat(Math.max(1, Math.min(15, +q.lineas || 4)))}</div>`; s = q.respuesta ? esc(q.respuesta) : '—'; }
      const enun = q.tipo === 'huecos' ? esc(q.enunciado).replace(/\[([^\]]+)\]/g, '<span class="hueco">&nbsp;</span>') : esc(q.enunciado);
      cuerpo.push(`<div class="pq"><p class="pq-enun">${pts}${i + 1}. ${enun.replace(/\n/g, '<br>')}</p>${h}</div>`);
      sol.push(`<li>${s}</li>`);
    });
    salida.push({ nombre: `${v.titulo}${ver ? ` - ${ver}` : ''}`, cuerpo: `${cab(ver)}<div class="nombre"><span>Nombre:</span><span class="c">Fecha:</span></div><p class="nota">Nota:</p><h1>${esc(v.titulo)}</h1>${v.instr ? `<p class="peque">${esc(v.instr)}${v.puntos ? ` Total: ${total} puntos.` : ''}</p>` : ''}${cuerpo.join('')}` });
    sols.push(`${ver ? `<h2>Versión ${ver}</h2>` : ''}<ol>${sol.join('')}</ol>`);
  });
  salida.push({ nombre: `_Solucionario - ${v.titulo}`, cuerpo: `${cab('', true)}<h1>Solucionario: ${esc(v.titulo)}</h1>${sols.join('')}` });
  return salida;
}
function editorPregunta(q) {
  const $e = document.getElementById('pr-editor'), x = q || { curso: PR.curso, asig: PR.asig, tema: PR.tema, tipo: 'abierta', enunciado: '', puntos: 1, lineas: 4 };
  const temas = [...new Set(PR.lista.map((y) => y.tema).filter(Boolean))].sort(ordenar);
  $e.innerHTML = `<form class="panel pr-editor zp-form" id="pr-form"><h3>${x.id ? '✏️ Cambiar pregunta' : '➕ Nueva pregunta'}</h3>
    <div class="zp-rejilla">${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: x.curso, options: opCursos('—'), optional: true })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: x.asig, options: opAsigs('—'), optional: true })}
      <div class="campo"><label for="zp-tema">Tema <span class="opc">(opcional)</span></label><input id="zp-tema" name="tema" value="${esc(x.tema || '')}" list="pr-temas" autocomplete="off"><datalist id="pr-temas">${temas.map((t) => `<option value="${esc(t)}">`).join('')}</datalist></div>
      ${campoZP({ name: 'tipo', label: 'Tipo', type: 'select', value: x.tipo, options: Object.entries(PR_TIPOS) })}
      ${campoZP({ name: 'puntos', label: 'Puntos', type: 'number', value: x.puntos || 1, min: 0, max: 100 })}</div>
    ${campoZP({ name: 'enunciado', label: 'Pregunta', type: 'textarea', value: x.enunciado, rows: 3 })}
    <div data-pr-solo="huecos"><p class="pista">Pon entre corchetes lo que tienen que completar: «La capital de Asturias es [Oviedo]».</p></div>
    <div data-pr-solo="test">${campoZP({ name: 'opciones', label: 'Opciones (una por línea; pon un * delante de la correcta)', type: 'textarea', value: (x.opciones || []).map((o, k) => (k === +x.correcta ? '*' : '') + o).join('\n'), rows: 4 })}</div>
    <div data-pr-solo="vf">${campoZP({ name: 'correcta', label: 'La respuesta correcta es', type: 'select', value: x.tipo === 'vf' ? x.correcta : 'v', options: [['v', 'Verdadero'], ['f', 'Falso']] })}</div>
    <div data-pr-solo="unir">${campoZP({ name: 'pares', label: 'Parejas, una por línea: «perro = ladra»', type: 'textarea', value: (x.pares || []).map((p) => p.join(' = ')).join('\n'), rows: 4 })}</div>
    <div data-pr-solo="abierta"><div class="zp-rejilla">${campoZP({ name: 'lineas', label: 'Renglones para contestar', type: 'number', value: x.lineas || 4, min: 1, max: 15 })}
      ${campoZP({ name: 'respuesta', label: 'Respuesta (para el solucionario)', value: x.respuesta || '', optional: true, ancho: true })}</div></div>
    <p class="dlg-error" id="pr-error"></p>
    <div class="acciones fin"><button class="boton" type="button" data-pr-cancelar>Cancelar</button><button class="boton principal" type="submit">Guardar</button></div></form>`;
  const $f = document.getElementById('pr-form');
  const mostrar = () => $f.querySelectorAll('[data-pr-solo]').forEach((d) => { d.hidden = d.dataset.prSolo !== valor($f, 'tipo'); });
  $f.querySelector('[name="tipo"]').onchange = mostrar;
  mostrar();
  $f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  $f.querySelector('[name="enunciado"]').focus({ preventScroll: true });
  $f.onsubmit = async (e) => {
    e.preventDefault();
    const tipo = valor($f, 'tipo'), enunciado = valor($f, 'enunciado'), err = (m) => { document.getElementById('pr-error').textContent = m; };
    if (!enunciado) return err('Escribe la pregunta.');
    const datos = { curso: valor($f, 'curso'), asig: valor($f, 'asig'), tema: valor($f, 'tema').slice(0, 60), tipo, enunciado: enunciado.slice(0, 1500), puntos: Math.max(0, +valor($f, 'puntos') || 1), fecha: ahoraISO() };
    if (tipo === 'test') {
      const l = valor($f, 'opciones').split('\n').map((s) => s.trim()).filter(Boolean);
      if (l.length < 2) return err('Escribe al menos dos opciones.');
      const k = l.findIndex((s) => s.startsWith('*'));
      if (k < 0) return err('Pon un * delante de la opción correcta.');
      datos.opciones = l.map((s) => s.replace(/^\*\s*/, '')); datos.correcta = k;
    } else if (tipo === 'vf') datos.correcta = valor($f, 'correcta');
    else if (tipo === 'unir') {
      datos.pares = valor($f, 'pares').split('\n').map((s) => s.split('=').map((y) => y.trim())).filter((p) => p.length >= 2 && p[0] && p[1]).map((p) => [p[0], p.slice(1).join('=')]);
      if (datos.pares.length < 2) return err('Escribe al menos dos parejas, así: perro = ladra');
    } else if (tipo === 'huecos') { if (!/\[[^\]]+\]/.test(enunciado)) return err('Pon entre corchetes lo que hay que completar.'); }
    else { datos.lineas = Math.max(1, Math.min(15, +valor($f, 'lineas') || 4)); datos.respuesta = valor($f, 'respuesta').slice(0, 500); }
    $f.querySelector('[type="submit"]').disabled = true;
    try {
      const nuevo = { ...(x.id ? { id: x.id, autor: x.autor, por: x.por } : { id: nuevoId(), ...firma() }), ...datos };
      PR.lista = (await zpGuardar('preguntas.json', { lista: [] }, (d) => ({ lista: x.id ? (d.lista || []).map((y) => (y.id === x.id ? nuevo : y)) : [...(d.lista || []), nuevo] }), `${x.id ? 'Cambia' : 'Nueva'} pregunta${datos.tema ? ` (${datos.tema})` : ''}`)).lista;
      toast(x.id ? 'Pregunta cambiada.' : '📝 Pregunta guardada.');
      if (!x.id) { PR.marcadas.add(nuevo.id); editorPregunta({ ...x, curso: datos.curso, asig: datos.asig, tema: datos.tema, tipo, enunciado: '', opciones: [], pares: [], respuesta: '' }); }
      else $e.innerHTML = '';
      pintarListaPR();
    } catch (er) { err(er.message); $f.querySelector('[type="submit"]').disabled = false; }
  };
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/preguntas')) return;
  const q = (s) => e.target.closest(s);
  let b;
  const de = (id) => PR.lista.find((x) => x.id === id);
  if (q('[data-pr-nueva]')) editorPregunta();
  else if (q('[data-pr-cancelar]')) document.getElementById('pr-editor').innerHTML = '';
  else if ((b = q('[data-pr-editar]'))) editorPregunta(de(b.dataset.prEditar));
  else if ((b = q('[data-pr-copiar]'))) { const x = de(b.dataset.prCopiar); editorPregunta({ ...structuredClone(x), id: '' }); }
  else if ((b = q('[data-pr-marcar]'))) { b.checked ? PR.marcadas.add(b.dataset.prMarcar) : PR.marcadas.delete(b.dataset.prMarcar); pintarExamenPR(); }
  else if (q('[data-pr-todas]')) { filtradasPR().forEach((x) => PR.marcadas.add(x.id)); pintarListaPR(); }
  else if (q('[data-pr-ninguna]')) { PR.marcadas.clear(); pintarListaPR(); }
  else if (q('[data-pr-azar]')) {
    const l = filtradasPR();
    const r = await dialogo({ title: '🎲 Elegir preguntas al azar', html: `Entre las ${l.length} preguntas que se ven ahora.`, fields: [{ name: 'n', label: 'Cuántas', type: 'number', value: String(Math.min(10, l.length)) }], ok: 'Elegir', validate: (v) => (+v.n >= 1 ? '' : 'Escribe un número.') });
    if (!r) return;
    PR.marcadas = new Set(barajar(l).slice(0, +r.n).map((x) => x.id));
    pintarListaPR(); document.getElementById('pr-examen').scrollIntoView({ behavior: 'smooth' });
  } else if ((b = q('[data-pr-borrar]'))) {
    const x = de(b.dataset.prBorrar);
    if (!x || !(await dialogo({ title: '¿Borrar esta pregunta?', html: esc(x.enunciado.slice(0, 200)), ok: 'Borrar', danger: true }))) return;
    try {
      PR.lista = (await zpGuardar('preguntas.json', { lista: [] }, (d) => ({ lista: (d.lista || []).filter((y) => y.id !== x.id) }), 'Borra una pregunta')).lista;
      PR.marcadas.delete(x.id); pintarListaPR();
      toast('Pregunta borrada.', false, { texto: '↩️ Deshacer', fn: () => zpGuardar('preguntas.json', { lista: [] }, (d) => ({ lista: [...(d.lista || []), x] }), 'Recupera una pregunta').then((d) => { PR.lista = d.lista; pintarListaPR(); }).catch((er) => toast(er.message, true)) });
    } catch (er) { toast(er.message, true); }
  }
});
