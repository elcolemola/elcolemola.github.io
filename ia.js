// ia.js — Zona del profe: asistente de IA gratis (Google Gemini, plan gratuito).
// Cada profe usa su propia clave gratuita, que se guarda solo en su dispositivo. No se envían datos de alumnos.

const IA_API = 'https://generativelanguage.googleapis.com/v1beta';
const IA = { conv: [], tarea: null, ultimo: '', titulo: '', ocupado: false, parar: null };
const iaClave = () => pref.get('ia-clave', '');
// Google da claves de dos tipos: las de antes (AIza…) y las nuevas (AQ.…, con un punto). Se quitan espacios y saltos que se cuelan al copiar
const iaLimpiar = (t) => String(t || '').replace(/[\s\u200b-\u200d\ufeff"'«»]/g, '');
const iaPareceClave = (t) => /^[\w.~+/=-]{30,}$/.test(t);
async function iaPorQue(r) { // qué ha dicho Google, en claro
  const det = await r.text().catch(() => '');
  if (/API_KEY_INVALID|API key not valid|API key expired|ACCESS_TOKEN|UNAUTHENTICATED/i.test(det) || r.status === 401) return 'Google no acepta esa clave: está mal copiada, caducada o borrada. Crea otra en Google AI Studio y cópiala con su botón de copiar.';
  if (/REFERRER|API_KEY_HTTP|IP_ADDRESS_BLOCKED/i.test(det)) return 'Esa clave está limitada y no deja usarla desde esta web. Crea otra sin restricciones en Google AI Studio.';
  if (/SERVICE_DISABLED|API_KEY_SERVICE_BLOCKED/i.test(det)) return 'Esa clave no tiene activado Gemini. Créala en Google AI Studio, no en otra página de Google.';
  if (/location is not supported/i.test(det)) return 'Google no permite usar Gemini desde este lugar o esta red.';
  if (r.status === 403) return 'Google no da permiso a esa cuenta para usar Gemini. Las cuentas del cole o de Educastur suelen tenerlo bloqueado: prueba con una cuenta personal.';
  return r.status === 429 ? 'Has gastado las preguntas gratis por ahora. Espera un rato y vuelve a intentarlo.' : `Google ha respondido con un error (${r.status}). Vuelve a intentarlo en un rato.`;
}

// ---------- Hablar con Gemini ----------
// Modelos gratis disponibles con la clave: se preguntan a Google (cambian a menudo) y se ordenan del mejor al más ligero
async function iaModelos(clave = iaClave(), forzar = false) {
  const g = pref.get('ia-modelos', null);
  if (!forzar && g && g.clave === clave.slice(-6) && Date.now() - g.t < 86400000 && g.l.length) return g.l;
  let r;
  try { r = await fetch(`${IA_API}/models?pageSize=200`, { headers: { 'x-goog-api-key': clave } }); }
  catch { throw new Error('No hay conexión con Google. Comprueba Internet.'); }
  if (!r.ok) throw new Error(await iaPorQue(r));
  const lista = ((await r.json()).models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /^(gemini|gemma)/.test(n) && !/(image|tts|audio|live|embed|vision|robotic|computer|native|aqa|learnlm|nano|banana|veo|imagen)/i.test(n));
  const ver = (n) => parseFloat((n.match(/(\d+(\.\d+)?)/) || [0, 0])[1]);
  const grupo = (n) => (/gemma/.test(n) ? 3 : /flash-lite|lite/.test(n) ? 2 : /flash/.test(n) ? 1 : /pro/.test(n) ? 4 : 5);
  lista.sort((a, b) => grupo(a) - grupo(b) || ver(b) - ver(a) || /preview|exp/.test(a) - /preview|exp/.test(b) || a.length - b.length);
  if (!lista.length) throw new Error('Tu clave no tiene ningún modelo de texto disponible.');
  pref.set('ia-modelos', { clave: clave.slice(-6), t: Date.now(), l: lista.slice(0, 12) });
  return lista.slice(0, 12);
}
// Pide una respuesta y la va escribiendo según llega. Si un modelo ha gastado su cupo gratis, prueba el siguiente.
async function iaPedir({ sistema, mensajes, alTexto, json = false }) {
  const clave = iaClave();
  if (!clave) throw new Error('Primero pon tu clave gratuita de Gemini.');
  const modelos = await iaModelos(clave);
  const bueno = pref.get('ia-modelo-ok', '');
  const orden = bueno && modelos.includes(bueno) ? [bueno, ...modelos.filter((m) => m !== bueno)] : modelos;
  const ctl = new AbortController();
  IA.parar = () => ctl.abort();
  let ultimoError = '';
  for (const m of orden) {
    const gemma = m.startsWith('gemma');
    const contents = mensajes.map((x, i) => ({ role: x.rol === 'ia' ? 'model' : 'user', parts: [{ text: gemma && i === 0 ? `${sistema}\n\n${x.texto}` : x.texto }] }));
    const cuerpo = { contents, generationConfig: { temperature: json ? 0.2 : 0.7, ...(json && !gemma ? { responseMimeType: 'application/json' } : {}) }, ...(gemma ? {} : { systemInstruction: { parts: [{ text: sistema }] } }) };
    let r;
    try { r = await fetch(`${IA_API}/models/${m}:streamGenerateContent?alt=sse`, { method: 'POST', headers: { 'x-goog-api-key': clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctl.signal }); }
    catch (e) { if (e.name === 'AbortError') return ''; throw new Error('No hay conexión con Google. Comprueba Internet.'); }
    if (!r.ok) {
      const det = await r.clone().text().catch(() => '');
      if (r.status === 401 || (r.status === 400 && /API key|API_KEY/i.test(det))) throw new Error(await iaPorQue(r));
      ultimoError = r.status === 429 ? 'cupo' : `${r.status}`;
      if ([429, 404, 403, 500, 503, 400].includes(r.status)) continue; // a probar con el siguiente modelo
      throw new Error(`Google ha respondido con un error (${r.status}).`);
    }
    let texto = '', resto = '';
    const lector = r.body.getReader(), dec = new TextDecoder();
    try {
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        resto += dec.decode(value, { stream: true });
        const lineas = resto.split('\n'); resto = lineas.pop();
        for (const l of lineas) {
          if (!l.startsWith('data:')) continue;
          try { const j = JSON.parse(l.slice(5)); texto += (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join(''); } catch { /* trozo incompleto */ }
        }
        alTexto?.(texto);
      }
    } catch (e) { if (e.name !== 'AbortError') throw new Error('Se ha cortado la conexión. Vuelve a intentarlo.'); }
    if (!texto.trim() && !ctl.signal.aborted) { ultimoError = 'vacío'; continue; }
    pref.set('ia-modelo-ok', m);
    IA.modelo = m;
    return texto;
  }
  throw new Error(ultimoError === 'cupo' ? 'Has gastado las preguntas gratis que da Google por ahora. Espera un rato (o hasta mañana) y vuelve a intentarlo.' : 'Ahora mismo ningún modelo gratis de Google responde. Vuelve a intentarlo en un rato.');
}

// ---------- Texto de la IA → HTML (Markdown sencillo y seguro) ----------
function iaHtml(md) {
  const enl = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = [], l = String(md || '').replace(/\r/g, '').split('\n');
  let i = 0;
  while (i < l.length) {
    const x = l[i];
    if (!x.trim()) { i++; continue; }
    let m;
    if ((m = x.match(/^(#{1,4})\s+(.*)/))) { const n = Math.min(4, m[1].length + 1); out.push(`<h${n}>${enl(m[2])}</h${n}>`); i++; continue; }
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(x)) { out.push('<hr>'); i++; continue; }
    if (/^\s*\|/.test(x) && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(l[i + 1] || '')) {
      const celdas = (s) => s.trim().replace(/^\||\|$/g, '').split('|').map((c) => enl(c.trim()));
      const cab = celdas(x); i += 2;
      const filas = [];
      while (i < l.length && /^\s*\|/.test(l[i])) filas.push(celdas(l[i++]));
      out.push(`<table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (/^\s*([-*•]|\d+[.)])\s+/.test(x)) {
      const ord = /^\s*\d/.test(x), items = [];
      while (i < l.length && /^\s*([-*•]|\d+[.)])\s+/.test(l[i]) && /^\s*\d/.test(l[i]) === ord) items.push(enl(l[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, '')));
      out.push(`<${ord ? 'ol' : 'ul'}>${items.map((t) => `<li>${t}</li>`).join('')}</${ord ? 'ol' : 'ul'}>`);
      continue;
    }
    const p = [];
    while (i < l.length && l[i].trim() && !/^(#{1,4}\s|\s*([-*•]|\d+[.)])\s+|\s*\|)/.test(l[i])) p.push(enl(l[i++]));
    if (p.length) out.push(`<p>${p.join('<br>')}</p>`); else out.push(`<p>${enl(l[i++])}</p>`);
  }
  return out.join('\n');
}

// ---------- Qué se le puede pedir ----------
const IA_SISTEMA = `Eres un asistente para maestros y maestras de Educación Primaria de un colegio de Asturias (España). Escribes en español de España, claro y adecuado a la edad del alumnado.
Te basas en el currículo de Educación Primaria del Principado de Asturias (LOMLOE) cuando se te dan sus criterios o saberes.
Das el material listo para usar en clase, con formato Markdown sencillo: títulos con #, listas, negritas y tablas cuando ayuden. Sin introducciones ni despedidas.
Nunca pidas ni inventes datos personales de alumnos. Si algo no lo sabes seguro (fechas, datos), dilo.`;
const IA_TAREAS = [
  ['ficha', '🖨️', 'Ficha de ejercicios', 'Ejercicios variados para practicar, con las soluciones al final', 'Haz una ficha de ejercicios para el alumnado, con un título, instrucciones claras y ejercicios de dificultad creciente (unos 8 a 10). Deja espacios para responder con líneas de guiones bajos. Al final, en un apartado «Soluciones para el profe», pon las respuestas.'],
  ['examen', '📝', 'Examen con solucionario', 'Preguntas variadas con puntuación y solucionario', 'Haz un examen con encabezado (Nombre, Fecha, Curso), preguntas variadas (opción múltiple, verdadero o falso, respuesta corta y alguna de desarrollo o problema) con la puntuación de cada una sumando 10. Al final, un «Solucionario» con las respuestas y los criterios de corrección.'],
  ['rubrica', '📏', 'Rúbrica', 'Tabla con criterios y cuatro niveles de logro', 'Haz una rúbrica en una tabla Markdown: una fila por criterio (empieza cada criterio con su código si te los doy) y cuatro columnas de niveles: Excelente, Notable, Suficiente, Insuficiente, con descriptores concretos y observables.'],
  ['situacion', '🎯', 'Situación de aprendizaje', 'Reto, actividades por sesiones y evaluación', 'Diseña una situación de aprendizaje: título, justificación, reto o producto final, competencias específicas y criterios de evaluación (usa los que te doy), saberes básicos, secuencia de sesiones con actividades (inicio, desarrollo, cierre), atención a la diversidad, recursos e instrumentos de evaluación.'],
  ['adaptar', '🧩', 'Adaptar un material', 'Más fácil, más difícil o para NEAE (lectura fácil)', 'Adapta el material que te paso según lo que te indico (por ejemplo: lectura fácil, más sencillo, más reto o para alumnado con NEAE). Mantén los objetivos, simplifica el vocabulario y las frases si hace falta, añade apoyos (ejemplos, pasos, pistas) y explica brevemente al final qué has cambiado.'],
  ['lectura', '📖', 'Lectura con preguntas', 'Un texto adaptado a la edad y preguntas de comprensión', 'Escribe una lectura original adecuada al curso (con título) y después preguntas de comprensión: literales, inferenciales y de opinión, y alguna de vocabulario. Al final, las respuestas para el profe.'],
  ['ideas', '💡', 'Ideas para una clase', 'Dinámicas, juegos y actividades para un tema', 'Dame ideas prácticas para trabajar el tema en clase: 6 a 8 actividades o dinámicas (con duración, materiales y cómo hacerlas), incluyendo alguna cooperativa, alguna manipulativa y alguna para moverse.'],
  ['familias', '✉️', 'Comunicado a las familias', 'Circulares, avisos, autorizaciones y correos', 'Redacta un comunicado para las familias del alumnado: claro, cercano y respetuoso, con saludo, la información importante (qué, cuándo, dónde, qué tienen que hacer) y despedida. Si hace falta, añade al final una parte recortable de «Recibí / Autorizo» con líneas para nombre y firma. No inventes fechas ni datos: deja [entre corchetes] lo que falte.', 'ayuda'],
  ['acta', '🗒️', 'Acta o informe', 'Actas de reuniones, tutorías e informes', 'Redacta un acta o informe con estructura formal: datos de la reunión (fecha, asistentes, lugar, deja [entre corchetes] lo que falte), orden del día, desarrollo de cada punto y acuerdos tomados. Usa lenguaje administrativo claro.', 'ayuda'],
  ['conducta', '🤝', 'Convivencia y conducta', 'Ideas para un conflicto, una conducta o el clima del aula', 'Ayúdame con esta situación de convivencia en el aula. Propón pautas concretas y respetuosas (prevención, cómo actuar en el momento, seguimiento), alguna dinámica para el grupo, cómo implicar a las familias y cuándo conviene pedir ayuda a orientación o al equipo directivo. Sin datos personales.', 'ayuda'],
  ['planificar', '🗓️', 'Planificar la semana o el trimestre', 'Reparte temas, sesiones y evaluaciones', 'Ayúdame a planificar: propón un reparto en sesiones o semanas en una tabla (fecha o sesión, contenido, actividad principal, evaluación), equilibrando la carga y dejando sesiones de repaso. Al final, consejos para que se cumpla.', 'ayuda'],
  ['norma', '⚖️', 'Dudas de normativa', 'LOMLOE, evaluación, currículo de Asturias…', 'Responde a mi duda sobre normativa educativa (LOMLOE y normativa de Educación Primaria del Principado de Asturias) de forma clara y práctica. Indica en qué norma se basa si lo sabes, y avisa siempre de que conviene comprobarlo en el BOPA o con jefatura de estudios porque puede haber cambios.', 'ayuda'],
  ['libre', '💬', 'Pregunta libre', 'Pídele lo que quieras', '', 'ayuda'],
];
const IA_GUARDAR = { rubrica: ['📏', 'Guardar en «Rúbricas»'], situacion: ['📘', 'Guardar en «Programaciones»'], examen: ['📝', 'Añadir las preguntas al «Generador de exámenes»'] };

// ---------- Página ----------
async function paginaIA() {
  await paginaZP('ia', { sala: false, pintar: async ($c) => {
    await cargarCurriculo().catch(() => {});
    if (!iaClave()) return iaPintarAlta($c);
    iaPintar($c);
  } });
}
function iaPintarAlta($c, error = '') {
  $c.innerHTML = `<section class="panel ia-alta"><h2>✨ Activa tu asistente de IA (gratis)</h2>
    <p>Funciona con <b>Gemini</b>, la IA de Google, en su plan gratuito: <b>no hay que pagar ni poner tarjeta</b>. Solo necesitas una cuenta de Google y una «clave» que se crea en un minuto:</p>
    <ol class="ia-pasos">
      <li>Abre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio → API keys</a> y entra con tu cuenta de Google.</li>
      <li>Pulsa <b>«Create API key»</b> (Crear clave de API) y acepta.</li>
      <li>Copia la clave (empieza por <code>AQ.</code> o por <code>AIza</code>) y pégala aquí abajo.</li></ol>
    <form id="ia-alta" class="ia-alta-form"><label for="ia-clave-in">Tu clave de Gemini</label>
      <div class="ia-fila"><input id="ia-clave-in" type="password" autocomplete="off" spellcheck="false" placeholder="AQ.… o AIza…" required><button class="boton principal">Activar</button></div>
      ${error ? `<p class="error-campo">${esc(error)}</p>` : ''}</form>
    <ul class="ia-avisos">
      <li>🔒 La clave se guarda <b>solo en este dispositivo</b>. No se sube a la web ni la ve nadie más. En otro dispositivo tendrás que ponerla otra vez.</li>
      <li>🆓 No actives la facturación en Google: así nunca te cobrarán. Si gastas las preguntas gratis del día, espera un rato o hasta mañana.</li>
      <li>👧 En el plan gratis, Google puede usar lo que escribes para mejorar su IA. <b>No escribas nombres ni datos de alumnos</b>.</li>
      <li>✅ Revisa siempre lo que te da la IA antes de usarlo en clase: a veces se equivoca.</li></ul></section>`;
}
function iaPintar($c = document.getElementById('zp-cuerpo')) {
  if (!$c) return;
  const t = IA_TAREAS.find((x) => x[0] === IA.tarea);
  $c.innerHTML = `<div class="ia-cab"><p class="pista">🔒 Tu clave está guardada solo en este dispositivo · No escribas datos de alumnos · Revisa siempre lo que te da.</p>
      <button class="boton mini" type="button" data-ia-clave>🔑 Cambiar o quitar la clave</button></div>
    ${!t ? `<h2 class="seccion">¿Qué quieres preparar?</h2>
      ${[['crear', '🖨️ Crear materiales'], ['ayuda', '🧑‍🏫 Ayuda para el profe']].map(([gk, gt]) => `<h3 class="ia-grupo">${gt}</h3><ul class="asignaturas zp-herr ia-tareas">${IA_TAREAS.filter((x) => (x[5] || 'crear') === gk).map(([k, e, n, d], i) => `<li><a href="#/ia" role="button" data-ia-tarea="${k}" style="--a:${CQ_PALETA[i % CQ_PALETA.length]};--r:${(i % 2 ? 1 : -1) * 0.8}deg"><span class="emoji">${e}</span><strong>${n}</strong><small>${d}</small></a></li>`).join('')}</ul>`).join('')}`
    : `<div class="acciones izq"><button class="boton peque" type="button" data-ia-volver>‹ Elegir otra cosa</button></div>
      ${IA.conv.length ? '' : iaFormulario(t)}
      <div id="ia-conv">${iaConvHtml()}</div>
      ${IA.conv.length ? `<form id="ia-seguir" class="ia-seguir"><textarea name="texto" rows="2" placeholder="${t[0] === 'libre' ? 'Escribe tu pregunta…' : 'Pídele cambios: «hazlo más corto», «añade dos problemas», «para 3.º»…'}" aria-label="Mensaje"></textarea><button class="boton principal" ${IA.ocupado ? 'disabled' : ''}>Enviar</button></form>
        <div class="acciones izq"><button class="boton peque" type="button" data-ia-nuevo>🔄 Empezar de nuevo</button>${IA.ocupado ? '<button class="boton peque" type="button" data-ia-parar>⏹️ Parar</button>' : ''}</div>` : ''}`}`;
  if (t && !IA.conv.length) iaCriterios();
  const $s = document.getElementById('ia-salida');
  if ($s) activarSalida($s, () => ({ nombre: IA.titulo || 'Material IA', html: docCompleto(IA.titulo || 'Material', `${cabDoc('')}${iaHtml(IA.ultimo)}`, { css: 'table{width:100%}' }) }), { carpeta: 'IA' });
}
function iaFormulario(t) {
  const libre = ['libre', 'familias', 'acta', 'conducta', 'norma'].includes(t[0]), adaptar = t[0] === 'adaptar';
  const ph = { libre: ['Tu pregunta', '¿Cómo puedo trabajar la resolución de conflictos en 4.º?'], familias: ['¿Qué quieres comunicar?', 'Excursión al Museo de la Minería el [día], salida a las 9:00, precio 8 €, traer comida…'], acta: ['¿De qué es el acta? Pega tus notas', 'Reunión de ciclo del [día]: asistentes…, temas tratados…, acuerdos…'], conducta: ['Describe la situación (sin nombres)', 'En 3.º hay un grupo que interrumpe mucho en las explicaciones y…'], norma: ['Tu duda', '¿Cuántas sesiones de evaluación hay que hacer? ¿Cómo se informa a las familias?'] }[t[0]];
  return `<form id="ia-form" class="panel zp-form ia-form"><h2>${t[1]} ${t[2]}</h2>
    ${libre ? '' : `<div class="zp-rejilla">
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: pref.get('ia-curso', ''), options: opCursos('—') })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: pref.get('ia-asig', ''), options: opAsigs('—') })}</div>
      ${campoZP({ name: 'tema', label: adaptar ? 'Cómo adaptarlo' : 'Tema', value: '', placeholder: adaptar ? 'Lectura fácil para un alumno con dislexia; más sencillo para 3.º…' : 'Las fracciones, el ciclo del agua, los adjetivos…' })}
      <div id="ia-crit"></div>`}
    ${campoZP({ name: 'detalles', label: libre ? ph[0] : adaptar ? 'Material que quieres adaptar (pégalo aquí)' : 'Detalles (opcional)', type: 'textarea', value: '', placeholder: libre ? ph[1] : adaptar ? 'Pega aquí el texto o los ejercicios…' : 'Número de ejercicios, duración, nivel, si hay alumnado con NEAE (sin nombres)…' })}
    <div class="acciones izq"><button class="boton principal">✨ Crear</button></div></form>`;
}
// Criterios y saberes del currículo para el curso y área elegidos (se mandan a la IA para que lo ajuste a Asturias)
function iaCriterios() {
  const $f = document.getElementById('ia-form'), $d = document.getElementById('ia-crit');
  if (!$f || !$d) return;
  const area = areaDe(valor($f, 'asig')), ciclo = cicloDe(valor($f, 'curso'));
  const crits = area && ciclo ? criteriosDe(area, ciclo) : [];
  $d.innerHTML = crits.length ? `<details class="ia-detalles"><summary>🎯 Criterios de evaluación del currículo (opcional, ${crits.length})</summary>
    <div class="checks">${crits.map((k) => `<label><input type="checkbox" name="crit" value="${esc(k.cod)}"> <b>${esc(k.cod)}</b> ${esc(k.texto)}</label>`).join('')}</div></details>` : '';
}
function iaConvHtml() {
  return IA.conv.map((m, i) => (m.rol === 'yo'
    ? `<div class="ia-msg yo"><b>Tú</b><p>${esc(m.ver || m.texto).replace(/\n/g, '<br>')}</p></div>`
    : `<div class="ia-msg ia"><div class="ia-doc" ${i === IA.conv.length - 1 ? 'id="ia-ultimo"' : ''}>${iaHtml(m.texto) || '<p class="pista"><span class="girar">⏳</span> Pensando…</p>'}</div>
      ${i === IA.conv.length - 1 && !IA.ocupado && m.texto ? `<div id="ia-salida">${botonesDoc(`${IA_GUARDAR[IA.ctx?.tarea] ? `<button class="boton principal" type="button" data-ia-guardar>${IA_GUARDAR[IA.ctx.tarea][0]} ${IA_GUARDAR[IA.ctx.tarea][1]}</button>` : ''}<button class="boton" type="button" data-ia-copiar>📋 Copiar</button>`)}</div>${IA.modelo ? `<p class="pista ia-modelo">Hecho con ${esc(IA.modelo)} (gratis)</p>` : ''}` : ''}</div>`)).join('');
}
async function iaEnviar(texto, ver) {
  if (IA.ocupado) return;
  IA.conv.push({ rol: 'yo', texto, ver }, { rol: 'ia', texto: '' });
  IA.ocupado = true;
  iaPintar();
  document.getElementById('ia-ultimo')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const yo2 = IA.conv[IA.conv.length - 1];
  let pend = false;
  try {
    const r = await iaPedir({ sistema: IA_SISTEMA, mensajes: IA.conv.slice(0, -1), alTexto: (x) => {
      yo2.texto = x;
      if (pend) return; pend = true;
      requestAnimationFrame(() => { pend = false; const $u = document.getElementById('ia-ultimo'); if ($u) $u.innerHTML = iaHtml(yo2.texto); });
    } });
    yo2.texto = r || yo2.texto;
    if (!yo2.texto) { IA.conv.splice(-2); toast('Parado.'); }
    IA.ultimo = yo2.texto || IA.ultimo;
    IA.titulo = (IA.ultimo.match(/^#{1,3}\s+(.+)$/m)?.[1] || IA.titulo || 'Material').replace(/[*_`]/g, '').slice(0, 80);
  } catch (e) {
    IA.conv.splice(-2);
    toast(e.message, true);
  }
  IA.ocupado = false; IA.parar = null;
  iaPintar();
}

// ---------- Eventos ----------
document.addEventListener('submit', async (e) => {
  const $f = e.target;
  if ($f.id === 'ia-alta') {
    e.preventDefault();
    const clave = iaLimpiar(document.getElementById('ia-clave-in').value);
    if (!iaPareceClave(clave)) return iaPintarAlta(document.getElementById('zp-cuerpo'), 'Eso no parece una clave de Gemini. Cópiala entera con el botón de copiar de Google AI Studio (empieza por AQ. o por AIza).');
    const b = $f.querySelector('button'); b.disabled = true; b.textContent = 'Comprobando…';
    try { await iaModelos(clave, true); }
    catch (err) { return iaPintarAlta(document.getElementById('zp-cuerpo'), err.message); }
    pref.set('ia-clave', clave);
    toast('✨ ¡Asistente activado!');
    iaPintar();
  } else if ($f.id === 'ia-form') {
    e.preventDefault();
    const t = IA_TAREAS.find((x) => x[0] === IA.tarea);
    if (['libre', 'familias', 'acta', 'conducta', 'norma'].includes(t[0])) { const q = valor($f, 'detalles'); if (!q) return toast('Escribe primero lo que necesitas.', true); IA.ctx = { tarea: t[0] }; return iaEnviar(t[4] ? `${t[4]}\n\n${q}` : q, t[4] ? `${t[1]} ${t[2]} · ${q}` : q); }
    const curso = valor($f, 'curso'), asig = valor($f, 'asig'), tema = valor($f, 'tema'), det = valor($f, 'detalles');
    if (!tema && !['adaptar', 'planificar'].includes(t[0])) return toast('Escribe el tema.', true);
    if (t[0] === 'adaptar' && !det) return toast('Pega el material que quieres adaptar.', true);
    pref.set('ia-curso', curso); pref.set('ia-asig', asig);
    const area = areaDe(asig), ciclo = cicloDe(curso), marc = marcados($f, 'crit');
    const crits = area && ciclo ? criteriosDe(area, ciclo).filter((k) => marc.includes(k.cod)) : [];
    IA.ctx = { tarea: t[0], curso, asig, tema, crit: crits.map((k) => k.cod) };
    const pedido = [t[4],
      curso ? `Curso: ${nomCurso(curso)} de Educación Primaria.` : '',
      asig ? `Área: ${nomAsig(asig)}.` : '',
      tema ? (t[0] === 'adaptar' ? `Cómo adaptarlo: ${tema}.` : `Tema: ${tema}.`) : '',
      crits.length ? `Criterios de evaluación del currículo de Asturias que debe trabajar:\n${crits.map((k) => `- ${k.cod} ${k.texto}`).join('\n')}` : '',
      det ? (t[0] === 'adaptar' ? `Material para adaptar:\n"""\n${det}\n"""` : `Detalles: ${det}`) : ''].filter(Boolean).join('\n\n');
    iaEnviar(pedido, [`${t[1]} ${t[2]}`, curso && nomCurso(curso), asig && nomAsig(asig), tema, crits.length ? `${crits.length} criterio${crits.length === 1 ? '' : 's'}` : '', t[0] === 'adaptar' ? '(material pegado)' : det].filter(Boolean).join(' · '));
  } else if ($f.id === 'ia-seguir') {
    e.preventDefault();
    const q = valor($f, 'texto');
    if (q) iaEnviar(q);
  }
});
document.addEventListener('change', (e) => { if (e.target.closest('#ia-form') && ['curso', 'asig'].includes(e.target.name)) iaCriterios(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && e.target.closest?.('#ia-seguir textarea')) { e.preventDefault(); e.target.form.requestSubmit(); }
});
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/ia')) return;
  const q = (s) => e.target.closest(s);
  let b;
  if ((b = q('[data-ia-tarea]'))) { e.preventDefault(); IA.tarea = b.dataset.iaTarea; IA.conv = []; iaPintar(); }
  else if (q('[data-ia-volver]')) { if (IA.ocupado) IA.parar?.(); IA.tarea = null; IA.conv = []; iaPintar(); }
  else if (q('[data-ia-nuevo]')) { IA.conv = []; iaPintar(); }
  else if (q('[data-ia-parar]')) IA.parar?.();
  else if ((b = q('[data-ia-guardar]'))) { b.disabled = true; await iaGuardarEnWeb(); b.disabled = false; }
  else if (q('[data-ia-copiar]')) { try { await navigator.clipboard.writeText(IA.ultimo); toast('📋 Copiado.'); } catch { toast('No se ha podido copiar.', true); } }
  else if (q('[data-ia-clave]')) {
    const v = await dialogo({ title: '🔑 Tu clave de Gemini', html: '<p>Está guardada solo en este dispositivo.</p>', check: 'Quitar la clave de este dispositivo', fields: [{ name: 'clave', label: 'Nueva clave (déjalo vacío para no cambiarla)', type: 'password', value: '', optional: true }], ok: 'Guardar', validate: () => '' });
    if (!v) return;
    if (v.check) { pref.set('ia-clave', ''); pref.set('ia-modelos', null); pref.set('ia-modelo-ok', ''); toast('Clave quitada.'); return iaPintarAlta(document.getElementById('zp-cuerpo')); }
    const nueva = iaLimpiar(v.clave);
    if (nueva) {
      try { await iaModelos(nueva, true); pref.set('ia-clave', nueva); pref.set('ia-modelo-ok', ''); toast('Clave cambiada.'); }
      catch (err) { toast(err.message, true); }
    }
  }
});

// ---------- Cuaderno: comentario del boletín con IA (sin el nombre del alumno) ----------
async function iaComentarioBoletin() {
  const g = cqGrupo(), al = g?.alumnos.find((a) => a.id === CQ.al);
  if (!al) return;
  if (!iaClave()) {
    if (await dialogo({ title: '✨ Redactar con IA', html: '<p>Para usar la IA (gratis) primero tienes que activar tu asistente con una clave de Google Gemini.</p>', ok: 'Ir al asistente' })) location.hash = '#/ia';
    return;
  }
  await cargarCurriculo().catch(() => {});
  // Se quitan los nombres de todos los alumnos del grupo de lo que se envía
  const nombres = g.alumnos.flatMap((a) => [a.nombre, ...a.nombre.split(/\s+/).filter((p) => p.length > 2)]).sort((a, b) => b.length - a.length);
  const anon = (t) => nombres.reduce((s, n) => s.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[alumno]'), String(t || ''));
  const asis = cqAsisAlumno(g, al.id), comp = cqCompetencias(g, 'final');
  const tris = CQ_TRIS.map(([t, n]) => { const m = cqMediaTri(g, al.id, t); return m == null ? '' : `${n}: ${cqFmtM(g, m)} (${CQ_TERMINOS[cqTermino(cqRed(g, m))]})`; }).filter(Boolean);
  const obs = g.obs.filter((o) => o.al === al.id).slice(-15).map((o) => `${CQ_OBS[o.tipo][1]}${o.texto ? `: ${anon(o.texto)}` : ''}`);
  const fuertes = comp?.ces.map((ce) => [ce, comp.notaCE(al.id, ce.n)]).filter(([, n]) => n != null) || [];
  const datos = [
    `Curso: ${nomCurso(g.curso) || '—'} · Área: ${nomAsig(g.asig) || '—'}`,
    tris.length ? `Notas: ${tris.join(' · ')}` : 'Notas: todavía sin notas',
    asis.dias ? `Asistencia: ${asis.pct} % (${asis.F} faltas, ${asis.R} retrasos)` : '',
    fuertes.length ? `Competencias específicas: ${fuertes.map(([ce, n]) => `CE${ce.n} ${cqFmt(n)} («${ce.enunciado.slice(0, 90)}…»)`).join('; ')}` : '',
    obs.length ? `Observaciones del profe:\n- ${obs.join('\n- ')}` : '',
    (al.etq || []).includes('neae') ? 'Tiene adaptaciones (NEAE).' : '',
  ].filter(Boolean).join('\n');
  const v = await dialogo({ title: '✨ Redactar el comentario con IA', ancho: true,
    html: `<p class="pista">Esto es <b>lo único que se envía a Google</b> (sin el nombre ni datos personales). Puedes cambiarlo antes de enviarlo.</p>`,
    fields: [{ name: 'datos', label: 'Datos que se envían', type: 'textarea', value: datos }, { name: 'tono', label: 'Tono', type: 'select', value: 'animo', options: [['animo', 'Positivo y que anime a mejorar'], ['neutro', 'Formal y neutro'], ['breve', 'Muy breve (2 frases)']] }],
    ok: '✨ Redactar', validate: (x) => (x.datos.trim() ? '' : 'No hay datos que enviar.') });
  if (!v) return;
  toast('✨ Redactando…');
  try {
    const tono = { animo: 'positivo, cercano y que anime a mejorar', neutro: 'formal y neutro', breve: 'muy breve, de solo dos frases' }[v.tono];
    const r = await iaPedir({ sistema: IA_SISTEMA, mensajes: [{ rol: 'yo', texto: `Redacta el comentario para el boletín de notas que leerá la familia de un alumno o alumna de Primaria, en tono ${tono}, de 3 a 5 frases, en tercera persona y sin poner ningún nombre (empieza directamente, sin «El alumno…» repetido). Destaca lo que hace bien, lo que tiene que mejorar y un consejo concreto. Devuelve solo el comentario, sin títulos ni comillas.\n\nDatos:\n${anon(v.datos)}` }] });
    const $t = document.getElementById('cq-f-com');
    if ($t) { $t.value = r.trim().replace(/^["«]|["»]$/g, ''); $t.focus(); toast('✨ Comentario redactado. Revísalo y pulsa «Guardar ficha».'); }
  } catch (e) { toast(e.message, true); }
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-ia-boletin]')) iaComentarioBoletin(); });

// ---------- Guardar lo creado en su sitio de la web (sala de profes) ----------
// Se pide a la IA que pase su respuesta a datos (JSON) con la forma que usa cada herramienta
function iaJson(t) {
  const limpio = String(t || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(limpio); } catch { /* sigue */ }
  const a = limpio.indexOf('{'), b = limpio.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(limpio.slice(a, b + 1)); } catch { /* nada */ } }
  return null;
}
async function iaGuardarEnWeb() {
  const c = IA.ctx || {}, tarea = c.tarea;
  if (!IA_GUARDAR[tarea] || !IA.ultimo) return;
  try { if (zpEstado !== 'ok') zpEstado = await Nube.sala.estado(); } catch { zpEstado = null; }
  if (zpEstado !== 'ok') return toast('Para guardarlo en la web tu llave necesita acceso a la sala de profes. Puedes descargarlo en Word o copiarlo.', true);
  const formas = {
    rubrica: '{"titulo": "texto", "niveles": ["Excelente", "Notable", "Suficiente", "Insuficiente"], "criterios": [{"texto": "criterio (con su código delante si lo tiene, p. ej. «1.2 …»)", "desc": ["descriptor de cada nivel, en el mismo orden que niveles"]}]}',
    situacion: `{"titulo": "texto", "sesiones": "número de sesiones", "descripcion": "justificación y descripción", "producto": "reto o producto final", "actividades": [{"titulo": "texto", "sesiones": "número", "desc": "qué se hace"}], "metodologia": "texto", "recursos": "texto", "instrumentos": ["solo de esta lista: ${INSTRUMENTOS.join(', ')}"], "evaluacion": "texto", "diversidad": "texto", "crit": ["códigos de criterios de evaluación, p. ej. 1.2"]}`,
    examen: '{"preguntas": [{"tipo": "test | vf | huecos | unir | abierta", "enunciado": "texto (en huecos, lo que hay que completar va [entre corchetes])", "puntos": número, "opciones": ["solo en test"], "correcta": "en test, el número de la opción correcta empezando en 0; en vf, \\"v\\" o \\"f\\"", "pares": [["solo en unir", "su pareja"]], "respuesta": "en abierta, la respuesta para el solucionario"}]}',
  };
  toast('✨ Preparándolo para guardarlo…');
  let d;
  try {
    const r = await iaPedir({ json: true, sistema: 'Conviertes materiales educativos a JSON. Devuelve SOLO JSON válido, sin explicaciones ni ```.', mensajes: [{ rol: 'yo', texto: `Pasa este material a JSON con exactamente esta forma:\n${formas[tarea]}\n\nMaterial:\n"""\n${IA.ultimo}\n"""` }] });
    d = iaJson(r);
  } catch (e) { return toast(e.message, true); }
  if (!d) return toast('La IA no lo ha devuelto bien. Vuelve a pulsar el botón.', true);
  await cargarCurriculo().catch(() => {});
  const base = { id: nuevoId(), ...firma(), fecha: ahoraISO(), curso: c.curso || '', asig: c.asig || '' };
  const txt = (x, n = 4000) => String(x ?? '').trim().slice(0, n);
  try {
    if (tarea === 'rubrica') {
      const niveles = (Array.isArray(d.niveles) && d.niveles.length >= 2 ? d.niveles : ['Excelente', 'Notable', 'Suficiente', 'Insuficiente']).map((x) => txt(x, 40)).slice(0, 6);
      const criterios = (d.criterios || []).map((k) => ({ texto: txt(k.texto, 400), desc: niveles.map((_, i) => txt(k.desc?.[i], 600)) })).filter((k) => k.texto).slice(0, 30);
      if (!criterios.length) throw new Error('La rúbrica no tiene criterios. Vuelve a intentarlo.');
      const r = { ...base, titulo: txt(d.titulo || IA.titulo, 120), tipo: 'rubrica', niveles, criterios, filas: 25 };
      await zpGuardar('rubricas.json', { lista: [] }, (x) => ({ lista: [...(x.lista || []), r] }), `Nueva rúbrica «${r.titulo}» (con IA)`);
      toast(`📏 Guardada en Rúbricas.`, false, { texto: 'Abrir', fn: () => (location.hash = `#/rubricas/${r.id}`) });
    } else if (tarea === 'situacion') {
      const area = areaDe(c.asig), ciclo = cicloDe(c.curso), validos = area && ciclo ? criteriosDe(area, ciclo) : [];
      const crit = [...new Set([...(c.crit || []), ...(d.crit || []).map(String)])].filter((k) => validos.some((v) => v.cod === k));
      const comp = [...new Set(crit.map((k) => String(validos.find((v) => v.cod === k).ce)))];
      const p = { ...base, titulo: txt(d.titulo || IA.titulo, 120), trimestre: '1', sesiones: txt(d.sesiones, 10), fechas: '', descripcion: txt(d.descripcion), producto: txt(d.producto),
        comp, crit, sab: [], actividades: (d.actividades || []).map((a) => ({ titulo: txt(a.titulo, 120), sesiones: txt(a.sesiones, 10), desc: txt(a.desc) })).filter((a) => a.titulo || a.desc).slice(0, 30),
        metodologia: txt(d.metodologia), recursos: txt(d.recursos), instrumentos: (d.instrumentos || []).filter((x) => INSTRUMENTOS.includes(x)), evaluacion: txt(d.evaluacion), diversidad: txt(d.diversidad) };
      if (!p.actividades.length) p.actividades = [{ titulo: '', sesiones: '', desc: '' }];
      await zpGuardar('programaciones.json', { lista: [] }, (x) => ({ lista: [...(x.lista || []), p] }), `Nueva programación «${p.titulo}» (con IA)`);
      toast('📘 Guardada en Programaciones.', false, { texto: 'Abrir', fn: () => (location.hash = `#/programaciones/${p.id}`) });
    } else if (tarea === 'examen') {
      const l = (d.preguntas || []).map((q) => {
        const x = { ...base, id: nuevoId(), tema: txt(c.tema, 60), tipo: ['test', 'vf', 'huecos', 'unir', 'abierta'].includes(q.tipo) ? q.tipo : 'abierta', enunciado: txt(q.enunciado, 1500), puntos: Math.max(0, +q.puntos || 1) };
        if (!x.enunciado) return null;
        if (x.tipo === 'test') { x.opciones = (q.opciones || []).map((o) => txt(o, 300)).filter(Boolean); x.correcta = Math.min(Math.max(0, +q.correcta || 0), x.opciones.length - 1); if (x.opciones.length < 2) return null; }
        else if (x.tipo === 'vf') x.correcta = /^f/i.test(String(q.correcta)) ? 'f' : 'v';
        else if (x.tipo === 'unir') { x.pares = (q.pares || []).filter((pp) => Array.isArray(pp) && pp[0] && pp[1]).map((pp) => [txt(pp[0], 200), txt(pp[1], 200)]); if (x.pares.length < 2) return null; }
        else if (x.tipo === 'huecos') { if (!/\[[^\]]+\]/.test(x.enunciado)) { x.tipo = 'abierta'; x.lineas = 3; x.respuesta = txt(q.respuesta, 500); } }
        else { x.lineas = 4; x.respuesta = txt(q.respuesta, 500); }
        return x;
      }).filter(Boolean).slice(0, 40);
      if (!l.length) throw new Error('No he encontrado preguntas que se puedan guardar. Vuelve a intentarlo.');
      await zpGuardar('preguntas.json', { lista: [] }, (x) => ({ lista: [...(x.lista || []), ...l] }), `${l.length} preguntas nuevas${c.tema ? ` (${c.tema})` : ''} (con IA)`);
      toast(`📝 ${l.length} preguntas añadidas al Generador de exámenes.`, false, { texto: 'Abrir', fn: () => (location.hash = '#/preguntas') });
    }
  } catch (e) { toast(e.message, true); }
}

// ---------- Guía de la web (para que la IA sepa explicarla) ----------
const IA_GUIA = `CÓMO ES LA WEB «Mi cole» (https://elcolemola.github.io/)
Parte pública (familias y alumnado): portada con los cursos de 1.º a 6.º de Primaria; dentro de cada curso, las áreas y sus materiales (fichas, presentaciones, vídeos…). Hay un buscador arriba (tecla /) y filtros por curso. Botones «📅 Exámenes» (calendario de exámenes) e «ℹ️ Info». En el pie: modo día/noche, letra grande e «📲 Instalar la app» (se instala desde el navegador en móvil y ordenador).
Para profes: botón «🔐 Soy el profe» para entrar con su contraseña. Arriba aparecen «🧰 Zona del profe», «🗄️ Sala», «⚙️ Ajustes» (solo el profe principal: profes, permisos de materias…), «🔑 Contraseña» y «Salir». Cada profe solo puede subir o cambiar materiales de las materias que el profe principal le ha permitido.
CARPETA «📚 Temas» (arriba en cada asignatura, al entrar como profe): «📁 Nueva carpeta» crea la carpeta de un tema; en cada carpeta, «📤 Subir aquí», «✏️ Nombre» y «🗑️ Quitar» (no borra archivos, los deja en Temas). Para mover un material: botón «📂 Mover» debajo de él, «📂 Mover archivos» para varios a la vez, o arrastrarlo encima de otra carpeta. Cada profe puede mover todo lo que haya en sus asignaturas, aunque lo haya subido otro; cambiarlo o borrarlo, solo si es suyo.
«🏅 PEGATINAS» (arriba, al entrar como profe): «Crear las libretas de mi clase» hace una por alumno (un nombre por línea). Se abre una para poner o quitar pegatinas, «🏅 Dar una pegatina» para varios a la vez, o «🌟 Para todas las libretas» para poner o quitar las mismas en todas. Las pegatinas de los retos del árbol salen siempre en todas, porque se hacen en clase: hay que entrar como profe antes de abrir la luz. Con «🤝 Compartir» eliges con qué profes las compartes: todos las ven y las cambian, cada uno con su usuario. Solo el dueño (o el profe principal) decide con quién se comparten. Con «➕ Crear otras libretas» tienes más grupos (hasta 9, por ejemplo 5.º A y 6.º B), cada uno con su código; se pasa de uno a otro con los botones de arriba. «🗑️ Borrar estas» borra un grupo añadido. Se guardan con el usuario del profe. «🔑 Que lo vea la clase» da un código y un QR: con él los alumnos ven todas las libretas, sin poder cambiarlas.
«🎬 ESCENAS» (arriba, al entrar como profe): enseña las escenas de Navidad en cualquier fecha (Papá Noel, regalos del árbol, campanadas, fuegos artificiales, Reyes Magos, estrella). Es un ensayo: no guarda nada ni da pegatinas.
«💌 EL BUZÓN DE LOS DESEOS» (en la portada, solo del 1 de diciembre al 7 de enero): los niños escriben buenos deseos a un profe, a todos los profes o a todos, sin ningún código. Las cartas para un profe solo las ve ese profe; las de todos los profes, solo los profes; las que son para todos salen en «📬 El buzón de todos», un buzón grande que ve cualquiera que entre en la web. Las que llegan desde casa esperan a que un profe las lea y pulse «✅ Publicar» (o «Publicarlas todas»); las que se escriben en clase con «Escribir en clase» salen solas. Con 🗑️ se quitan. El profe principal tiene que activar el buzón una vez, en la página del buzón, con «📮 Activar el buzón»; si no, al niño le sale un código QR y el profe lo abre con su sesión. Los profes no pueden contestar desde la web: para hablar con los alumnos están los canales oficiales.
RETOS DE NAVIDAD DE 5.º («🎯 Jugar a los retos», en la portada y en 5.º; también #/retos): un pueblo con ocho casas, una por tema dado (figuras geométricas, sentidos, huesos y músculos, Imperio Español, siglo XVIII, Lengua unidades 1 a 3, Asturias, braille y lengua de signos). Cada reto tiene 8 pruebas: con 6 a la primera se gana una pegatina especial y con 8 sale dorada. Con las ocho casas se abre el gran reto del trineo. Cada reto terminado, y cada luz del árbol acertada por primera vez, da un sobre sorpresa con una pegatina de «Navidad en España» o «Navidad en Asturias» (dos si es perfecto; hay 24). Al superar los nueve retos se gana la pegatina «Leyenda de la Navidad», con una gran fiesta a pantalla completa y un diploma para imprimir; el profe puede ensayarla con «🎬 Escenas». El alumno la gana en la libreta de su dispositivo. Si juega el profe con su sesión, al ganar puede pulsar «🏅 Dársela a todas mis libretas»; también puede darlas sueltas con «🏅 Dar una pegatina».
NAVIDAD: los regalos del árbol se abren desde el 25 de diciembre (Papá Noel) y el 6 de enero (Reyes), y dan pegatinas especiales. El 31 de diciembre a las 17:40 son las campanadas del cole, con doce uvas, y al acabar se suelta un farolillo con un deseo.
ZONA DEL PROFE (🧰):
- 🗓️ Mi agenda: SOLO se guarda en el dispositivo del profe (es personal; se pasa a otro dispositivo con «💾 Copia de seguridad», que guarda agenda y cuaderno juntos). Horario semanal; se toca cada hueco para poner la clase (se repite cada semana) y lo que se da esa semana; botón 🕘 Horas para cambiar las franjas; copiar el plan de la semana anterior; imprimir.
- 📘 Programaciones: situaciones de aprendizaje con el currículo de Asturias (competencias, criterios, saberes, actividades, evaluación); imprimir o Word.
- 🧩 Banco de actividades: actividades que comparten los profes.
- 🖨️ Generador de fichas: cuentas, problemas, sopas de letras, crucigramas…
- 📝 Generador de exámenes: banco de preguntas (test, verdadero/falso, huecos, unir, abierta), versiones A y B y solucionario.
- 📏 Rúbricas y listas de cotejo: a partir de los criterios de evaluación; se pueden usar en el cuaderno.
- 📌 Avisos e ℹ️ Información para las familias: cualquier profe puede ponerlos (botones «➕ Nuevo aviso» y «➕ Nueva información» en la portada y en cada curso) para los cursos en los que tiene materias; solo cambia o quita los suyos. El profe principal, todos.
- ✳️ Crear con Claude: elige una de tus materias, escribe qué quieres y «Abrir Claude» abre claude.ai con el curso y el área puestos; lo que da Claude se descarga y se arrastra a la zona de subida (o se pega su texto). La misma caja está en la zona de subida de cada asignatura. Claude no escribe en la web: se sube con la firma y los permisos del profe.
- ✨ Asistente IA: crea materiales y ayuda al profe con IA gratis (Google Gemini, clave gratuita de cada profe guardada en su dispositivo).
- 📒 Cuaderno del profe: SOLO se guarda en el dispositivo (datos de alumnos). Grupos con pestañas: 📊 Notas (columnas con número, iconos o letras, rúbricas, calculadas, «no calificadas»; tocar el nombre de una columna para cambiarla; Intro baja al siguiente alumno; ↶ deshacer), ✅ Asistencia (P, F, R, J; «Todos presentes»), 📔 Diario (horario de colegio: días × horas; tocar el ＋ de un hueco para apuntar qué se hace), 📈 Resumen (estadísticas y comparar alumnos), 🎯 Competencias, 💬 Observaciones (👍 👎 📝), 🪑 Plano (colocar, pasar lista tocando, anotar; varios planos), ⚙️ Ajustes (alumnos, importar de Excel CSV, horario, pesos de categorías). Arriba: 🎲 Azar (elegir alumno o hacer grupos), 🖨️ Informes (boletines, notas, asistencia, diario, plano en PDF), 📤 Excel, 💾 Copia de seguridad cifrada de cuaderno y agenda (para no perder datos o pasarlos a otro dispositivo). Tocar el nombre de un alumno abre su ficha (foto, etiquetas, notas privadas, comentario del boletín con «✨ Redactar con IA»).
- ⏱️ Herramientas de clase: temporizador, semáforo de ruido, ruleta, grupos, dados.
- 🖍️ Pizarra: para escribir y proyectar.
- 📋 Tablón de profes: mensajes, guardias, sustituciones y reuniones.
- 🏫 Reservas: aulas, material y espacios.
- 🗂️ Plantillas: actas, comunicados, autorizaciones…
- 🗄️ Sala de profes: documentos privados de los profes (no los ven las familias). Para usarla, la llave del profe tiene que tener acceso.
Los exámenes y soluciones cuyo nombre empieza por «_» nunca se publican en la parte pública.`;

// ---------- Botón ✨ flotante: chat de ayuda en cualquier página ----------
const IA_CHAT = { mensajes: [], abierto: false, ocupado: false };
function iaPaginaActual() {
  const cs = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (typeof ZP_INFO !== 'undefined' && ZP_INFO[cs]) return `${ZP_INFO[cs].emoji} ${ZP_INFO[cs].titulo}`;
  return { '': 'Portada', ajustes: 'Ajustes', examenes: 'Calendario de exámenes', sala: 'Sala de profes', info: 'Información' }[cs] || document.title.replace(/ · Mi cole$/, '');
}
function iaFlotante() {
  const cs = location.hash.replace(/^#\/?/, '').split('/')[0];
  const ver = Nube.isAdmin() && !['ia', 'pizarra', 'aula'].includes(cs);
  let $b = document.getElementById('ia-flota');
  if (!ver) { $b?.remove(); document.getElementById('ia-panel')?.remove(); IA_CHAT.abierto = false; return; }
  if (!$b) {
    $b = document.createElement('button');
    $b.id = 'ia-flota'; $b.type = 'button'; $b.className = 'ia-flota';
    $b.title = 'Asistente IA: pregúntale o pídele que te cree algo';
    $b.setAttribute('aria-label', 'Abrir el asistente IA');
    $b.innerHTML = '<span aria-hidden="true">✨</span>';
    document.body.appendChild($b);
  }
}
function iaChatPintar() {
  let $p = document.getElementById('ia-panel');
  if (!IA_CHAT.abierto) { $p?.remove(); return; }
  if (!$p) { $p = document.createElement('aside'); $p.id = 'ia-panel'; $p.className = 'ia-panel'; $p.setAttribute('aria-label', 'Asistente IA'); document.body.appendChild($p); }
  const sug = [['❓', '¿Cómo se usa esta página?'], ['✉️', 'Redacta una nota para las familias sobre…'], ['💡', 'Dame ideas para trabajar…'], ['📝', 'Hazme 5 preguntas tipo test sobre…']];
  $p.innerHTML = `<header class="ia-panel-cab"><b>✨ Asistente</b><small>${esc(iaPaginaActual())}</small>
      <a class="boton mini" href="#/ia" title="Abrir el asistente completo">⤢</a><button class="boton mini" type="button" data-ia-chat-cerrar aria-label="Cerrar">✕</button></header>
    <div class="ia-panel-msgs" id="ia-panel-msgs">${!iaClave() ? `<div class="ia-msg ia"><div class="ia-doc"><p>Para usar el asistente (gratis) primero hay que activarlo con tu clave de Google Gemini.</p><p><a class="boton principal" href="#/ia">✨ Activarlo</a></p></div></div>`
      : IA_CHAT.mensajes.length ? IA_CHAT.mensajes.map((m, i) => (m.rol === 'yo' ? `<div class="ia-msg yo"><p>${esc(m.texto).replace(/\n/g, '<br>')}</p></div>`
        : `<div class="ia-msg ia"><div class="ia-doc"${i === IA_CHAT.mensajes.length - 1 ? ' id="ia-panel-ult"' : ''}>${iaHtml(m.texto) || '<p class="pista"><span class="girar">⏳</span> Pensando…</p>'}</div>${m.texto && !(IA_CHAT.ocupado && i === IA_CHAT.mensajes.length - 1) ? `<button class="boton mini" type="button" data-ia-chat-copiar="${i}">📋 Copiar</button>` : ''}</div>`)).join('')
      : `<p class="pista">Pregúntame cómo usar la web, pídeme ideas o que te prepare algo. No escribas datos de alumnos.</p><div class="ia-sug">${sug.map(([e, t]) => `<button type="button" class="chip" data-ia-sug="${esc(t)}">${e} ${esc(t)}</button>`).join('')}</div>`}</div>
    ${iaClave() ? `<form class="ia-panel-form" id="ia-panel-form"><textarea name="texto" rows="2" placeholder="Escribe aquí…" aria-label="Mensaje"></textarea><button class="boton principal" ${IA_CHAT.ocupado ? 'disabled' : ''} aria-label="Enviar">➤</button></form>
      ${IA_CHAT.mensajes.length ? '<button class="boton mini ia-panel-nuevo" type="button" data-ia-chat-nuevo>🔄 Nueva conversación</button>' : ''}` : ''}`;
  const $m = document.getElementById('ia-panel-msgs'); $m.scrollTop = $m.scrollHeight;
}
async function iaChatEnviar(texto) {
  if (IA_CHAT.ocupado || !texto.trim()) return;
  IA_CHAT.mensajes.push({ rol: 'yo', texto }, { rol: 'ia', texto: '' });
  IA_CHAT.ocupado = true; iaChatPintar();
  const ult = IA_CHAT.mensajes[IA_CHAT.mensajes.length - 1];
  let pend = false;
  try {
    ult.texto = await iaPedir({ sistema: `${IA_SISTEMA}\nAyudas al profe dentro de la web del cole. Si te pregunta cómo hacer algo en la web, usa esta guía y di los pasos exactos (botones y pestañas); si algo no aparece en la guía, dilo y no lo inventes. Responde breve salvo que te pida un material.\nAhora el profe está en la página: ${iaPaginaActual()}.\n\n${IA_GUIA}`,
      mensajes: IA_CHAT.mensajes.slice(0, -1).slice(-12), alTexto: (x) => { ult.texto = x; if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; const $u = document.getElementById('ia-panel-ult'); if ($u) { $u.innerHTML = iaHtml(x); const $m = document.getElementById('ia-panel-msgs'); $m.scrollTop = $m.scrollHeight; } }); } }) || ult.texto;
    if (!ult.texto) IA_CHAT.mensajes.splice(-2);
  } catch (e) { IA_CHAT.mensajes.splice(-2); toast(e.message, true); }
  IA_CHAT.ocupado = false; iaChatPintar();
  document.querySelector('#ia-panel-form textarea')?.focus();
}
document.addEventListener('click', async (e) => {
  const q = (s) => e.target.closest(s);
  let b;
  if (q('#ia-flota')) { IA_CHAT.abierto = !IA_CHAT.abierto; iaChatPintar(); document.querySelector('#ia-panel-form textarea')?.focus(); }
  else if (q('[data-ia-chat-cerrar]')) { IA_CHAT.abierto = false; iaChatPintar(); }
  else if (q('#ia-panel a[href="#/ia"]')) { IA_CHAT.abierto = false; iaChatPintar(); }
  else if (q('[data-ia-chat-nuevo]')) { IA_CHAT.mensajes = []; iaChatPintar(); }
  else if ((b = q('[data-ia-sug]'))) { const $t = document.querySelector('#ia-panel-form textarea'); if (!$t) return; const t = b.dataset.iaSug; if (t.endsWith('…')) { $t.value = t.slice(0, -1); $t.focus(); } else iaChatEnviar(t); }
  else if ((b = q('[data-ia-chat-copiar]'))) { try { await navigator.clipboard.writeText(IA_CHAT.mensajes[+b.dataset.iaChatCopiar].texto); toast('📋 Copiado.'); } catch { toast('No se ha podido copiar.', true); } }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'ia-panel-form') return;
  e.preventDefault();
  const $t = e.target.texto, t = $t.value.trim();
  if (t) { $t.value = ''; iaChatEnviar(t); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && e.target.closest?.('#ia-panel-form textarea')) { e.preventDefault(); e.target.form.requestSubmit(); }
  else if (e.key === 'Escape' && IA_CHAT.abierto && !document.getElementById('dialog')?.open) { IA_CHAT.abierto = false; iaChatPintar(); }
});
// Se muestra en cada página que pinta la web (cuando el profe ha entrado)
new MutationObserver(() => iaFlotante()).observe($app, { childList: true });
window.addEventListener('hashchange', iaFlotante);
