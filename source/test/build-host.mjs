import { build } from 'esbuild';
import { writeFileSync, copyFileSync, cpSync, existsSync } from 'node:fs';
for (const [src, name] of [['test/host.js', 'host'], ['test/host1.js', 'host1']]) {
  await build({ entryPoints: [src], bundle: true, format: 'iife', target: 'es2020', outfile: `dist-test/${name}.js`, logLevel: 'warning' });
  writeFileSync(`dist-test/${name}.html`, `<!DOCTYPE html><meta charset="utf-8"><title>mock ${name}</title><body style="margin:0;background:#000"><iframe id="f" style="width:390px;height:844px;border:0"></iframe><script src="${name}.js"></script>`);
}
copyFileSync('dist/index.html', 'dist-test/index.html');
if (existsSync('help')) cpSync('help', 'dist-test/help', { recursive: true });
console.log('host ok');
