// panda.js — Un panda pequeño que se esconde por la web. Cada día está en un solo sitio, el mismo para todo el cole.
// Al tocarlo hay confeti y se apunta el hallazgo en este dispositivo. Para probar otro día: ?dia=2026-12-18
'use strict';
const PANDA = '<svg viewBox="0 0 60 56" aria-hidden="true"><g stroke="#1d1b2c" stroke-width="2.5"><circle cx="13" cy="13" r="9" fill="#2b2938"/><circle cx="47" cy="13" r="9" fill="#2b2938"/><ellipse cx="30" cy="31" rx="25" ry="22" fill="#fff"/></g><ellipse cx="20" cy="29" rx="6.5" ry="8" fill="#2b2938" transform="rotate(24 20 29)"/><ellipse cx="40" cy="29" rx="6.5" ry="8" fill="#2b2938" transform="rotate(-24 40 29)"/><circle cx="21" cy="28" r="2.4" fill="#fff"/><circle cx="39" cy="28" r="2.4" fill="#fff"/><ellipse cx="30" cy="38" rx="3.6" ry="2.5" fill="#2b2938"/><path d="M30 40q-1 5-6 4M30 40q1 5 6 4" fill="none" stroke="#2b2938" stroke-width="2" stroke-linecap="round"/></svg>';
// [página, dónde, cómo (tras: por detrás de una tarjeta; dentro: casi transparente), % desde la izquierda]
const PANDA_SITIOS = [
  ['portada', '.cursos > li:nth-child(2)', 'tras', 34], ['curso', '.asignaturas > li:nth-child(8)', 'tras', 62],
  ['portada', '.nv-marco, .cursos > li:nth-child(4)', 'dentro', 71], ['asignatura', '.cabecera', 'dentro', 64],
  ['portada', '#pie', 'dentro', 12], ['curso', '.asignaturas > li:nth-child(5)', 'tras', 22],
  ['portada', '.cursos > li:nth-child(5)', 'tras', 24], ['curso', '.cabecera', 'dentro', 57],
  ['curso', '.asignaturas > li:nth-child(11)', 'tras', 48], ['portada', '.cursos > li:nth-child(3)', 'dentro', 52],
];
function esconderPanda(pagina) {
  document.querySelectorAll('.panda').forEach((x) => x.remove());
  const f = diaFiesta(), [p, sel, modo, x] = PANDA_SITIOS[Math.round(new Date(f + 'T12:00Z') / 864e5) % PANDA_SITIOS.length];
  const $s = p === pagina && document.querySelector(sel);
  if (!$s) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = `panda ${modo}`; b.style.left = `${x}%`;
  b.setAttribute('aria-label', 'Panda escondido');
  b.innerHTML = PANDA;
  b.onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    const l = pref.get('pandas', []), nuevo = !l.includes(f);
    if (nuevo) { l.push(f); pref.set('pandas', l); confeti(); }
    b.classList.add('visto');
    toast(`🐼 ${nuevo ? '¡Has encontrado al panda!' : 'A este panda ya lo habías encontrado.'} ${l.length === 1 ? 'Llevas 1' : `Llevas ${l.length}`}. Mañana se esconderá en otro sitio.`);
    mirarLogros(2500);
  };
  $s.classList.add('con-panda');
  $s.append(b);
}
