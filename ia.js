// ia.js — Zona del profe: asistente de IA gratis (Google Gemini, plan gratuito).
// Cada profe usa su propia clave gratuita, que se guarda solo en su dispositivo. No se envían datos de alumnos.

const IA_API = 'https://generativelanguage.googleapis.com/v1beta';
const IA = { conv: [], tarea: null, ultimo: '', titulo: '', ocupado: false, parar: null };
const iaClave = () => pref.get('ia-clave', '');

// ---------- Hablar con Gemini ----------
// Modelos gratis disponibles con la clave: se preguntan a Google (cambian a menudo) y se ordenan del mejor al más ligero
async function iaModelos(clave = iaClave(), forzar = false) {
  const g = pref.get('ia-modelos', null);
  if (!forzar && g && g.clave === clave.slice(-6) && Date.now() - g.t < 86400000 && g.l.length) return g.l;
  let r;
  try { r = await fetch(`${IA_API}/models?pageSize=200`, { headers: { 'x-goog-api-key': clave } }); }
  catch { throw new Error('No hay conexión con Google. Comprueba Internet.'); }
  if (!r.ok) throw new Error(r.status === 400 || r.status === 403 ? 'Google no acepta esa clave. Cópiala otra vez de Google AI Studio.' : `Google ha respondido con un error (${r.status}).`);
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
async function iaPedir({ sistema, mensajes, alTexto }) {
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
    const cuerpo = { contents, generationConfig: { temperature: 0.7 }, ...(gemma ? {} : { systemInstruction: { parts: [{ text: sistema }] } }) };
    let r;
    try { r = await fetch(`${IA_API}/models/${m}:streamGenerateContent?alt=sse`, { method: 'POST', headers: { 'x-goog-api-key': clave, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctl.signal }); }
    catch (e) { if (e.name === 'AbortError') return ''; throw new Error('No hay conexión con Google. Comprueba Internet.'); }
    if (!r.ok) {
      const det = await r.text().catch(() => '');
      if (r.status === 400 && /API key|API_KEY/i.test(det)) throw new Error('Google no acepta esa clave. Cópiala otra vez de Google AI Studio.');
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
  ['libre', '💬', 'Pregunta libre', 'Pídele lo que quieras', ''],
];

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
      <li>Copia la clave (empieza por <code>AIza</code>) y pégala aquí abajo.</li></ol>
    <form id="ia-alta" class="ia-alta-form"><label for="ia-clave-in">Tu clave de Gemini</label>
      <div class="ia-fila"><input id="ia-clave-in" type="password" autocomplete="off" spellcheck="false" placeholder="AIza…" required><button class="boton principal">Activar</button></div>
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
      <ul class="asignaturas zp-herr ia-tareas">${IA_TAREAS.map(([k, e, n, d], i) => `<li><a href="#/ia" role="button" data-ia-tarea="${k}" style="--a:${CQ_PALETA[i % CQ_PALETA.length]};--r:${(i % 2 ? 1 : -1) * 0.8}deg"><span class="emoji">${e}</span><strong>${n}</strong><small>${d}</small></a></li>`).join('')}</ul>`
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
  const libre = t[0] === 'libre', adaptar = t[0] === 'adaptar';
  return `<form id="ia-form" class="panel zp-form ia-form"><h2>${t[1]} ${t[2]}</h2>
    ${libre ? '' : `<div class="zp-rejilla">
      ${campoZP({ name: 'curso', label: 'Curso', type: 'select', value: pref.get('ia-curso', ''), options: opCursos('—') })}
      ${campoZP({ name: 'asig', label: 'Área', type: 'select', value: pref.get('ia-asig', ''), options: opAsigs('—') })}</div>
      ${campoZP({ name: 'tema', label: adaptar ? 'Cómo adaptarlo' : 'Tema', value: '', placeholder: adaptar ? 'Lectura fácil para un alumno con dislexia; más sencillo para 3.º…' : 'Las fracciones, el ciclo del agua, los adjetivos…' })}
      <div id="ia-crit"></div>`}
    ${campoZP({ name: 'detalles', label: libre ? 'Tu pregunta' : adaptar ? 'Material que quieres adaptar (pégalo aquí)' : 'Detalles (opcional)', type: 'textarea', value: '', placeholder: libre ? '¿Cómo puedo trabajar la resolución de conflictos en 4.º?' : adaptar ? 'Pega aquí el texto o los ejercicios…' : 'Número de ejercicios, duración, nivel, si hay alumnado con NEAE (sin nombres)…' })}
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
      ${i === IA.conv.length - 1 && !IA.ocupado && m.texto ? `<div id="ia-salida">${botonesDoc('<button class="boton" type="button" data-ia-copiar>📋 Copiar</button>')}</div>${IA.modelo ? `<p class="pista ia-modelo">Hecho con ${esc(IA.modelo)} (gratis)</p>` : ''}` : ''}</div>`)).join('');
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
    const clave = document.getElementById('ia-clave-in').value.trim();
    if (!/^[\w-]{30,}$/.test(clave)) return iaPintarAlta(document.getElementById('zp-cuerpo'), 'Eso no parece una clave de Gemini. Cópiala entera (empieza por AIza).');
    const b = $f.querySelector('button'); b.disabled = true; b.textContent = 'Comprobando…';
    try { await iaModelos(clave, true); }
    catch (err) { return iaPintarAlta(document.getElementById('zp-cuerpo'), err.message); }
    pref.set('ia-clave', clave);
    toast('✨ ¡Asistente activado!');
    iaPintar();
  } else if ($f.id === 'ia-form') {
    e.preventDefault();
    const t = IA_TAREAS.find((x) => x[0] === IA.tarea);
    if (t[0] === 'libre') { const q = valor($f, 'detalles'); if (!q) return toast('Escribe tu pregunta.', true); return iaEnviar(q); }
    const curso = valor($f, 'curso'), asig = valor($f, 'asig'), tema = valor($f, 'tema'), det = valor($f, 'detalles');
    if (!tema && t[0] !== 'adaptar') return toast('Escribe el tema.', true);
    if (t[0] === 'adaptar' && !det) return toast('Pega el material que quieres adaptar.', true);
    pref.set('ia-curso', curso); pref.set('ia-asig', asig);
    const area = areaDe(asig), ciclo = cicloDe(curso), marc = marcados($f, 'crit');
    const crits = area && ciclo ? criteriosDe(area, ciclo).filter((k) => marc.includes(k.cod)) : [];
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
  else if (q('[data-ia-copiar]')) { try { await navigator.clipboard.writeText(IA.ultimo); toast('📋 Copiado.'); } catch { toast('No se ha podido copiar.', true); } }
  else if (q('[data-ia-clave]')) {
    const v = await dialogo({ title: '🔑 Tu clave de Gemini', html: '<p>Está guardada solo en este dispositivo.</p>', check: 'Quitar la clave de este dispositivo', fields: [{ name: 'clave', label: 'Nueva clave (déjalo vacío para no cambiarla)', type: 'password', value: '', optional: true }], ok: 'Guardar', validate: () => '' });
    if (!v) return;
    if (v.check) { pref.set('ia-clave', ''); pref.set('ia-modelos', null); pref.set('ia-modelo-ok', ''); toast('Clave quitada.'); return iaPintarAlta(document.getElementById('zp-cuerpo')); }
    if (v.clave.trim()) {
      try { await iaModelos(v.clave.trim(), true); pref.set('ia-clave', v.clave.trim()); pref.set('ia-modelo-ok', ''); toast('Clave cambiada.'); }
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
