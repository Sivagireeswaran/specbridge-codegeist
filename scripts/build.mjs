import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await Promise.all([
  cp('web/index.html', 'dist/index.html'),
  cp('web/style.css', 'dist/style.css'),
  cp('web/icon.svg', 'dist/icon.svg'),
  build({ entryPoints: ['web/forge.js'], bundle: true, platform: 'browser', target: 'es2022',
    format: 'esm', minify: true, outfile: 'dist/entry.js' })
]);
console.log('Built dist/ for Forge.');
