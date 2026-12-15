// qr.js — Genera códigos QR (modo byte, corrección M, versiones 1–20) como SVG, sin librerías.
'use strict';
const QR = (() => {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];   // códigos de corrección por bloque (nivel M)
  const BLOQUES = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];        // número de bloques (nivel M)

  // Aritmética en GF(256)
  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z & 0xff;
  };
  function divisor(grado) {
    const r = new Array(grado).fill(0);
    r[grado - 1] = 1;
    let raiz = 1;
    for (let i = 0; i < grado; i++) {
      for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], raiz); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      raiz = mul(raiz, 2);
    }
    return r;
  }
  function resto(datos, div) {
    const r = new Array(div.length).fill(0);
    for (const b of datos) {
      const f = b ^ r.shift();
      r.push(0);
      div.forEach((c, i) => (r[i] ^= mul(c, f)));
    }
    return r;
  }
  const modulosCrudos = (v) => {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  };
  const datosCodewords = (v) => Math.floor(modulosCrudos(v) / 8) - ECC[v] * BLOQUES[v];
  function alineacion(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, tam = v * 4 + 17;
    const paso = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
    const r = [6];
    for (let p = tam - 7; r.length < n; p -= paso) r.splice(1, 0, p);
    return r;
  }

  function crear(texto) {
    const bytes = [...new TextEncoder().encode(texto)];
    let v = 1;
    for (; v <= 20; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= datosCodewords(v) * 8) break;
    if (v > 20) throw new Error('Texto demasiado largo para el QR');
    // Bits de datos
    const bits = [];
    const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poner(4, 4); poner(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach((b) => poner(b, 8));
    const cap = datosCodewords(v) * 8;
    poner(0, Math.min(4, cap - bits.length));
    poner(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) poner(p, 8);
    const datos = [];
    for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Bloques con corrección de errores, intercalados
    const nb = BLOQUES[v], ecl = ECC[v], crudos = Math.floor(modulosCrudos(v) / 8);
    const cortos = nb - (crudos % nb), largoCorto = Math.floor(crudos / nb);
    const div = divisor(ecl), bloques = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = datos.slice(k, k + largoCorto - ecl + (i < cortos ? 0 : 1));
      k += d.length;
      const e = resto(d, div);
      if (i < cortos) d.push(0);
      bloques.push(d.concat(e));
    }
    const final = [];
    for (let i = 0; i < bloques[0].length; i++)
      bloques.forEach((b, j) => { if (i !== largoCorto - ecl || j >= cortos) final.push(b[i]); });

    // Matriz
    const t = v * 4 + 17;
    const m = Array.from({ length: t }, () => new Array(t).fill(false));
    const fn = Array.from({ length: t }, () => new Array(t).fill(false));
    const fijo = (x, y, osc) => { m[y][x] = osc; fn[y][x] = true; };
    for (let i = 0; i < t; i++) { fijo(6, i, i % 2 === 0); fijo(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [t - 4, 3], [3, t - 4]])
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < t && y >= 0 && y < t) fijo(x, y, d !== 2 && d !== 4);
      }
    const al = alineacion(v);
    al.forEach((ax, i) => al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijo(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const formato = (mask) => {
      const d = (0 << 3) | mask; // nivel M = 0
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = (i) => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) fijo(8, i, bit(i));
      fijo(8, 7, bit(6)); fijo(8, 8, bit(7)); fijo(7, 8, bit(8));
      for (let i = 9; i < 15; i++) fijo(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) fijo(t - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) fijo(8, t - 15 + i, bit(i));
      fijo(8, t - 8, true);
    };
    formato(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = t - 11 + (i % 3), c = Math.floor(i / 3); fijo(a, c, bit); fijo(c, a, bit); }
    }
    // Colocar los datos en zigzag
    let i = 0;
    for (let der = t - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let vert = 0; vert < t; vert++) for (let j = 0; j < 2; j++) {
        const x = der - j, arriba = ((der + 1) & 2) === 0, y = arriba ? t - 1 - vert : vert;
        if (!fn[y][x] && i < final.length * 8) { m[y][x] = ((final[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    // Elegir la máscara que da menos penalización
    const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
    const aplicar = (k) => { for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) if (!fn[y][x] && MASK[k](x, y)) m[y][x] = !m[y][x]; };
    const penal = () => {
      let p = 0, osc = 0;
      for (let a = 0; a < t; a++) {
        let rf = 1, rc = 1;
        for (let b = 1; b < t; b++) {
          if (m[a][b] === m[a][b - 1]) { rf++; if (rf === 5) p += 3; else if (rf > 5) p++; } else rf = 1;
          if (m[b][a] === m[b - 1][a]) { rc++; if (rc === 5) p += 3; else if (rc > 5) p++; } else rc = 1;
        }
      }
      for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) {
        if (m[y][x]) osc++;
        if (x < t - 1 && y < t - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
      }
      return p + Math.floor(Math.abs(osc * 20 - t * t * 10) / (t * t)) * 10;
    };
    let mejor = 0, minimo = Infinity;
    for (let k = 0; k < 8; k++) {
      aplicar(k); formato(k);
      const p = penal();
      if (p < minimo) { minimo = p; mejor = k; }
      aplicar(k);
    }
    aplicar(mejor); formato(mejor);
    return m;
  }

  function svg(texto, { margen = 4, color = '#1d1b2c', fondo = '#ffffff' } = {}) {
    const m = crear(texto), t = m.length, s = t + margen * 2;
    let d = '';
    m.forEach((fila, y) => fila.forEach((o, x) => { if (o) d += `M${x + margen},${y + margen}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="${s}" height="${s}" fill="${fondo}"/><path d="${d}" fill="${color}"/></svg>`;
  }
  return { crear, svg };
})();
