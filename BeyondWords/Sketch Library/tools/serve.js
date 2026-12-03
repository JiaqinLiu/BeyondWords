'use strict';

/*
 * OPTIONAL local server. The page no longer needs it: double-click Phase04 - Finalized Sketch Printer.html.
 * Use it only if you want to test the http mode (e.g. before putting the site online):
 *
 *     node tools/serve.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const LIBRARY_DIRECTORY = path.join(ROOT, 'sketches');
const PORT = Number(process.env.PORT) || 8000;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendText(response, status, message) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  response.end(message);
}

function listLibraryFiles() {
  if (!fs.existsSync(LIBRARY_DIRECTORY)) {
    return [];
  }

  return fs.readdirSync(LIBRARY_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort((a, b) => a.localeCompare(b));
}

function resolveRequestPath(requestUrl) {
  let pathname;

  try {
    pathname = decodeURIComponent(new URL(requestUrl, 'http://localhost').pathname);
  } catch {
    return null;
  }

  const relativePath = pathname === '/' ? 'Phase04 - Finalized Sketch Printer.html' : pathname.slice(1);
  const filePath = path.resolve(ROOT, relativePath);
  const relativeToRoot = path.relative(ROOT, filePath);

  if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
    return null;
  }

  return filePath;
}

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendText(response, 405, 'Method not allowed');
    return;
  }

  let pathname;

  try {
    pathname = new URL(request.url, 'http://localhost').pathname;
  } catch {
    sendText(response, 400, 'Bad request');
    return;
  }

  if (pathname === '/api/sketches') {
    const body = JSON.stringify({ files: listLibraryFiles() }, null, 2);
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    response.end(request.method === 'HEAD' ? '' : body);
    return;
  }

  const filePath = resolveRequestPath(request.url);

  if (!filePath) {
    sendText(response, 403, 'Forbidden');
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendText(response, 404, `Not found: ${pathname}`);
      return;
    }

    const contentType = CONTENT_TYPES[path.extname(filePath).toLowerCase()] ||
      'application/octet-stream';

    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': 'no-store'
    });

    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!response.headersSent) {
        sendText(response, 500, 'Unable to read file');
      } else {
        response.destroy();
      }
    });
    stream.pipe(response);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Sketch Library Printer (optional dev server) is running.');
  console.log(`Open http://localhost:${PORT}`);
  console.log(`Project folder: ${ROOT}`);
  console.log('Press Ctrl+C to stop the server.');
});
