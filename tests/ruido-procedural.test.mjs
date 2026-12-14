// Laboratorio AISLADO · acabados procedurales con FastNoise Lite (labs/ruido-procedural). Pruebas puras (sin navegador).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { bakeNoise, seamStats, FAMILIES } from '../labs/ruido-procedural/recetas-ruido.mjs';
import { bakeSurface } from '../js/surface-fidelity.mjs';

const MEAN = [170, 160, 150], sha = b => createHash('sha256').update(b).digest('hex');
const lum = b => { const o = new Float32Array(b.size * b.size); for (let i = 0; i < o.length; i++) o[i] = (b.color[i * 4] + b.color[i * 4 + 1] + b.color[i * 4 + 2]) / 3; return o; };
const bakes = Object.fromEntries(FAMILIES.map(f => [f, bakeNoise(f, MEAN)]));

test('motor vendorizado: el archivo y la licencia coinciden con SHA256SUMS', () => {
  const dir = new URL('../labs/ruido-procedural/vendor/', import.meta.url);
  for (const line of readFileSync(new URL('SHA256SUMS', dir), 'utf8').trim().split('\n')) {
    const [hash, name] = line.split(/\s+/); assert.equal(sha(readFileSync(new URL(name, dir))), hash, name);
  }
  assert.match(readFileSync(new URL('LICENSE-FastNoiseLite.txt', dir), 'utf8'), /^MIT License/);
});

test('mismo contrato que bakeSurface de la app: canales, tamaños y formato', () => {
  const ref = bakeSurface('plaster', MEAN);
  for (const f of FAMILIES) {
    const b = bakes[f];
    for (const k of ['size', 'color', 'normal', 'roughness', 'height']) assert.ok(k in b, `${f}: falta ${k}`);
    assert.equal(b.size, 512); assert.ok(b.size <= 512, 'como mucho 512 px, igual que el roble');
    for (const k of ['color', 'normal', 'roughness']) { assert.equal(b[k].constructor, ref[k].constructor); assert.equal(b[k].length, b.size * b.size * 4); }
    assert.equal(b.height.constructor, ref.height.constructor);
  }
});

test('determinista: misma entrada, mismos bytes', () => {
  for (const f of FAMILIES) { const again = bakeNoise(f, MEAN); for (const k of ['color', 'normal', 'roughness']) assert.equal(sha(again[k]), sha(bakes[f][k]), `${f}.${k}`); }
});

test('sin costura al repetir; el ruido tal cual SÍ la tendría (la medida es sensible)', () => {
  // rank = fracción de saltos interiores menores que el salto del borde: continuo ⇒ «una fila más»; costura ⇒ ≈ 1.
  for (const f of FAMILIES) {
    const b = bakes[f], raw = bakeNoise(f, MEAN, undefined, { seamless: false });
    for (const [name, ok, bad] of [['color', seamStats(lum(b), b.size), seamStats(lum(raw), raw.size)], ['relieve', seamStats(b.height, b.size), seamStats(raw.height, raw.size)]]) {
      assert.ok(ok.rank < 0.98, `${f} ${name}: el borde salta más que el ${(ok.rank * 100).toFixed(1)} % del interior`);
      assert.ok(bad.rank > 0.995 && bad.ratio > 2, `${f} ${name}: sin hacerlo periódico la costura debería verse (${bad.rank.toFixed(3)}, ${bad.ratio.toFixed(2)})`);
    }
  }
});

test('la banda junto al borde no se ve: mismo brillo y mismo contraste que el interior', () => {
  for (const f of FAMILIES) {
    const b = bakes[f], L = lum(b), s = b.size, band = [], inner = [];
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = (x + 0.5) / s, v = (y + 0.5) / s; if (u > 0.9 || v > 0.9) band.push(L[y * s + x]); else if (u > 0.3 && u < 0.7 && v > 0.3 && v < 0.7) inner.push(L[y * s + x]); }
    const stat = a => { const m = a.reduce((p, c) => p + c, 0) / a.length; return [m, Math.sqrt(a.reduce((p, c) => p + (c - m) ** 2, 0) / a.length)]; };
    const [mb, sb] = stat(band), [mi, si] = stat(inner);
    assert.ok(Math.abs(mb - mi) / mi < 0.03, `${f}: brillo banda ${mb.toFixed(1)} frente a ${mi.toFixed(1)}`);
    assert.ok(sb / si > 0.8 && sb / si < 1.25, `${f}: contraste banda/interior ${(sb / si).toFixed(2)}`);
  }
});

test('límites físicos: relieve en milímetros, normales unitarias y hacia arriba, rugosidad válida', () => {
  for (const f of FAMILIES) {
    const b = bakes[f]; let hmax = 0; for (const h of b.height) hmax = Math.max(hmax, Math.abs(h));
    assert.ok(hmax < 0.0015, `${f}: relieve ${(hmax * 1000).toFixed(3)} mm`);
    for (let i = 0; i < b.normal.length; i += 4) {
      const x = b.normal[i] / 127.5 - 1, y = b.normal[i + 1] / 127.5 - 1, z = b.normal[i + 2] / 127.5 - 1;
      assert.ok(z > 0.8); assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 0.015); assert.ok(b.roughness[i + 1] >= 13);
    }
  }
  // La pizarra tiene relieve real (lajas); el granito y el mármol pulidos, casi nada.
  const span = f => { let a = Infinity, z = -Infinity; for (const h of bakes[f].height) { a = Math.min(a, h); z = Math.max(z, h); } return z - a; };
  assert.ok(span('slate') > 10 * span('granite') && span('slate') > 10 * span('marble'));
});

test('repetición física no cuadrada (1,2 × 0,6 m): sigue sin costura en los dos ejes', () => {
  for (const f of FAMILIES) {
    const b = bakeNoise(f, MEAN, { x: 1200, y: 600 }, { size: 256 });
    for (const st of [seamStats(lum(b), b.size), seamStats(b.height, b.size)]) assert.ok(st.rank < 0.98, `${f}: rank ${st.rank.toFixed(3)}`);
  }
  assert.throws(() => bakeNoise('slate', MEAN, { x: 0, y: 1000 }), /Repetición/); assert.throws(() => bakeNoise('oak', MEAN), /Familia/);
});

test('coste: cada receta a 512 px en menos de 1,5 s (en la app hoy, el roble tarda unos 0,4 s)', () => {
  for (const f of FAMILIES) assert.ok(bakes[f].ms < 1500, `${f}: ${Math.round(bakes[f].ms)} ms`);
});
