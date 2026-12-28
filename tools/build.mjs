// Packs the app into one self-contained file: node tools/build.mjs -> off-book.html
import fs from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const font = fs.readFileSync(new URL('css/schibsted-grotesk.woff2', root)).toString('base64');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${read(f).replace("url('schibsted-grotesk.woff2')", () => `url('data:font/woff2;base64,${font}')`)}</style>`)
  .replace('href="icon.png"', () => `href="data:image/png;base64,${fs.readFileSync(new URL('icon.png', root)).toString('base64')}"`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/gi, '<\\/script')}</script>`);
fs.writeFileSync(new URL('off-book.html', root), html); console.log('off-book.html', Math.round(html.length / 1024) + ' KB');
