const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const handler = require('./api/generate-scenario');
const port = Number(process.env.PORT) || 3000;
http.createServer(async (req, res) => {
  if (req.url === '/api/generate-scenario') {
    let body = '';
    for await (const chunk of req) { body += chunk; if (body.length > 4096) { res.writeHead(413); return res.end(); } }
    try { req.body = body ? JSON.parse(body) : {}; } catch { res.writeHead(400); return res.end(); }
    res.status = code => { res.statusCode = code; return res; };
    res.json = data => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
    return handler(req, res);
  }
  if (req.url === '/route.js' && req.method === 'GET') { res.setHeader('Content-Type', 'application/javascript; charset=utf-8'); return fs.createReadStream(path.join(__dirname, 'route.js')).pipe(res); }
  if (req.url === '/' && req.method === 'GET') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res); }
  res.writeHead(404); res.end('Not found');
}).listen(port, '127.0.0.1', () => console.log(`Play at http://127.0.0.1:${port}`));
