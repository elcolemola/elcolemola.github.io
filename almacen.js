// almacen.js — Permite que los juegos guarden el progreso aunque se abran aislados en el visor.
// Dentro del marco aislado (sandbox) el navegador prohíbe localStorage. Aquí se sustituye por uno propio de ese juego:
// la web le pasa lo guardado en window.name y recibe los cambios con postMessage (ver «guardado de los juegos» en cole.js).
// El juego nunca ve lo guardado por la web ni por otros juegos.
// Si en la web del cole se abre una página de archivos/ por su dirección directa, sin aislar, se manda al visor.
// Se añade solo a las páginas al subirlas (nube.js y Publicar/subir-github.mjs).
(function () {
  try {
    window.localStorage.getItem('x');
    if (window.top === window && location.protocol === 'https:' && location.pathname.indexOf('/archivos/') === 0) {
      window.stop();
      location.replace('/#/archivo/' + encodeURIComponent(decodeURIComponent(location.pathname.slice(1))));
    }
    return;
  } catch (e) { /* aislado: seguimos */ }
  var MARCA = 'mi-cole-juego:', datos = new Map(), sesion = new Map();
  try { if (window.name.indexOf(MARCA) === 0) datos = new Map(Object.entries(JSON.parse(window.name.slice(MARCA.length)))); } catch (e) { /* vacío */ }
  function avisar() {
    var o = Object.fromEntries(datos);
    try { window.name = MARCA + JSON.stringify(o); } catch (e) { /* nada */ }
    try { window.parent.postMessage({ miColeJuego: 1, datos: o }, '*'); } catch (e) { /* nada */ }
  }
  function almacen(m, alCambiar) {
    var api = {
      getItem: function (k) { k = String(k); return m.has(k) ? m.get(k) : null; },
      setItem: function (k, v) { m.set(String(k), String(v)); alCambiar(); },
      removeItem: function (k) { if (m.delete(String(k))) alCambiar(); },
      clear: function () { m.clear(); alCambiar(); },
      key: function (i) { return Array.from(m.keys())[i] === undefined ? null : Array.from(m.keys())[i]; }
    };
    return new Proxy(api, {
      get: function (t, k) { return k === 'length' ? m.size : k in t ? t[k] : typeof k === 'string' && m.has(k) ? m.get(k) : undefined; },
      set: function (t, k, v) { api.setItem(k, v); return true; },
      deleteProperty: function (t, k) { api.removeItem(k); return true; },
      has: function (t, k) { return k in t || m.has(k); },
      ownKeys: function () { return Array.from(m.keys()); },
      getOwnPropertyDescriptor: function (t, k) { return m.has(k) ? { value: m.get(k), writable: true, enumerable: true, configurable: true } : undefined; }
    });
  }
  Object.defineProperty(window, 'localStorage', { configurable: true, value: almacen(datos, avisar) });
  try { window.sessionStorage.getItem('x'); } catch (e) { Object.defineProperty(window, 'sessionStorage', { configurable: true, value: almacen(sesion, function () {}) }); }
})();
