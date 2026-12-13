import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const root = new URL('../../', import.meta.url);

// Only serve the app files on an isolated loopback origin.
createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  const path = pathname === '/' ? '/index.html' : pathname;
  if (!/^\/(index\.html|import-preview\.html|app\/[a-z0-9-]+\.(js|css))$/.test(path)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL('.' + path, root));
    response.writeHead(200, {
      'Content-Type': types[path.split('.').at(-1)] + '; charset=utf-8',
      'Cache-Control': 'no-store'
    }).end(data);
  } catch {
    response.writeHead(404).end();
  }
}).listen(48192, '127.0.0.1');
