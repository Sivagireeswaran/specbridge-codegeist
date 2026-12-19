import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Set(['index.html','entry.js','app.js','style.css','fixtures.js','model.js','sources.js']);
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
const server = createServer(async (req,res) => {
  const pathname = req.url?.split('?')[0];
  const file = pathname === '/' ? 'index.html' : pathname?.slice(1);
  if (!files.has(file)) { res.writeHead(404).end('Not found'); return; }
  const bytes = await readFile(new URL('../web/' + file, import.meta.url));
  res.writeHead(200, {'content-type': types[file.split('.').pop()]}).end(bytes);
});
const port = Number(process.env.PORT ?? 4173);
server.listen(port,'127.0.0.1', () => console.log('Sample demo at http://127.0.0.1:' + port));
