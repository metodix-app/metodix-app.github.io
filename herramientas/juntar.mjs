// Junta Metodix en un solo archivo HTML (compatibilidad con la versión de antes,
// por ejemplo para abrirla como artefacto dentro de Claude).
//
// Uso (desde la carpeta del proyecto):   node herramientas/juntar.mjs
// Resultado:                             dist/metodix-un-archivo.html
//
// Qué hace: lee index.html y sustituye
//   - cada <link rel="stylesheet" href="css/..."> por su contenido, todo dentro de un único <style>
//   - cada <script src="js/..."> por su contenido, todo dentro de un único <script>,
//     envuelto en (function(){ 'use strict'; ... })() como estaba el archivo original.
// Los enlaces externos (fuentes de Google, librería de Supabase) se dejan como están.
// No necesita instalar nada: solo Node.js.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');
const CABECERA = "'use strict';\n\n";

const lineas = leer('index.html').split('\n');
const css = [], js = [], salida = [];
let hueco = { css: -1, js: -1 };

for (const linea of lineas) {
  const l = linea.match(/^<link rel="stylesheet" href="(css\/[^"]+)">$/);
  const s = linea.match(/^<script src="(js\/[^"]+)"><\/script>$/);
  if (l) {
    if (hueco.css < 0) { hueco.css = salida.length; salida.push(null); }
    css.push(leer(l[1]));
  } else if (s) {
    if (hueco.js < 0) { hueco.js = salida.length; salida.push(null); }
    let codigo = leer(s[1]);
    if (codigo.startsWith(CABECERA)) codigo = codigo.slice(CABECERA.length);
    js.push(codigo);
  } else {
    salida.push(linea);
  }
}

if (hueco.css >= 0) salida[hueco.css] = '<style>\n' + css.join('') + '</style>';
if (hueco.js >= 0) salida[hueco.js] = '<script>\n(function(){\n' + CABECERA + js.join('') + '})();\n</script>';

mkdirSync(join(raiz, 'dist'), { recursive: true });
writeFileSync(join(raiz, 'dist', 'metodix-un-archivo.html'), salida.join('\n'));
console.log('Creado dist/metodix-un-archivo.html con ' + css.length + ' archivos CSS y ' + js.length + ' archivos JS.');
