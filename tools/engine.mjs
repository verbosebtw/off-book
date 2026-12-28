// Packs the engine for the browser: node tools/engine.mjs <folder of the npm "stockfish" package> -> js/vendor/stockfish.js
import fs from 'node:fs'; import path from 'node:path';
const bin = path.join(process.argv[2], 'bin', 'stockfish-19-lite-single'), js = fs.readFileSync(bin + '.js', 'utf8'), wasm = fs.readFileSync(bin + '.wasm').toString('base64');
fs.writeFileSync(new URL('../js/vendor/stockfish.js', import.meta.url), `/* Stockfish.js 19 (lite, single-threaded), (c) Chess.com, LLC, based on Stockfish by its contributors. License: GPLv3, see stockfish-COPYING.txt.\n   Source: https://github.com/nmrugg/stockfish.js and https://github.com/official-stockfish/Stockfish */\n(window.OB=window.OB||{}).ENGINE={js:${JSON.stringify(js)},wasm:"${wasm}"};\n`);
