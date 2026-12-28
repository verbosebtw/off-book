// Loads the browser scripts in Node, for the build tools and tests.
import fs from 'node:fs'; import vm from 'node:vm';
export function load(files) {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  for (const f of files) { vm.runInContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx, { filename: f }); if (!ctx.ChessLib) ctx.ChessLib = vm.runInContext('typeof ChessLib!=="undefined"?ChessLib:null', ctx); }
  ctx.OB.window = ctx; return ctx.OB;
}
