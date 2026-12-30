import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.STOREFRONT_PORT || 5500);
const API_ORIGIN = process.env.API_ORIGIN || 'http://127.0.0.1:3001';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

function proxyApiRequest(req, res) {
  const target = new URL(req.url || '/', API_ORIGIN);
  const proxyReq = http.request(
    target,
    {
      method: req.method,
      headers: { ...req.headers, host: target.host }
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ code: 'UPSTREAM_UNAVAILABLE', message: 'API server is offline' }));
  });
  req.pipe(proxyReq);
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)'
};

const BLOCKED_BASENAMES = new Set([
  'server.mjs',
  'package.json',
  'package-lock.json'
]);

const server = http.createServer((req, res) => {
  const reqUrl = req.url || '/';
  if (reqUrl === '/robots.txt' || reqUrl === '/sitemap.xml' || reqUrl === '/llms.txt') {
    req.url = '/v1/seo' + reqUrl;
    proxyApiRequest(req, res);
    return;
  }
  if (reqUrl.startsWith('/v1/') || reqUrl === '/v1') {
    proxyApiRequest(req, res);
    return;
  }

  let rawPath;
  try {
    const parsed = new URL(reqUrl, `http://localhost:${PORT}`);
    rawPath = decodeURIComponent(parsed.pathname === '/' ? '/index.html' : parsed.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Bad Request');
    return;
  }

  let cleanPath = rawPath.startsWith('/apps/storefront/')
    ? rawPath.slice('/apps/storefront'.length)
    : rawPath === '/apps/storefront'
      ? '/index.html'
      : rawPath;

  if (/^\/iklan\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/iklan-detail.html';
  else if (/^\/petspot\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/petspot-detail.html';
  else if (/^\/event\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/event-detail.html';
  else if (/^\/artikel\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/artikel-detail.html';
  else if (/^\/produk\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/produk-detail.html';
  else if (/^\/seller\/[^/]+\/?$/i.test(cleanPath)) cleanPath = '/seller-detail.html';

  const resolved = path.resolve(__dirname, '.' + cleanPath);
  const baseName = path.basename(resolved).toLowerCase();
  const hasDotSegment = cleanPath.split('/').some((seg) => seg.startsWith('.') && seg.length > 1);

  if (
    !resolved.startsWith(__dirname + path.sep) ||
    hasDotSegment ||
    BLOCKED_BASENAMES.has(baseName) ||
    baseName.endsWith('.sqlite') ||
    baseName.endsWith('.db')
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      const notFoundHtmlPath = path.join(__dirname, '404.html');
      const wantsHtml = !path.extname(cleanPath) || path.extname(cleanPath).toLowerCase() === '.html';
      if (wantsHtml && fs.existsSync(notFoundHtmlPath)) {
        const html = fs.readFileSync(notFoundHtmlPath);
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': html.length,
          'Cache-Control': 'no-store',
          ...SECURITY_HEADERS
        });
        res.end(html);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start <= end && start < stat.size) {
          res.writeHead(206, {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': end - start + 1,
            'Cache-Control': 'no-store',
            ...SECURITY_HEADERS
          });
          fs.createReadStream(resolved, { start, end }).pipe(res);
          return;
        }
      }
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS
    });
    fs.createReadStream(resolved).pipe(res);
  });
});

function startServer(port) {
  server.once('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && port === PORT) {
      startServer(PORT + 1);
      return;
    }
    throw err;
  });

  server.listen(port, '0.0.0.0', () => {
    process.stdout.write(
      `Storefront listening on http://localhost:${port} (API proxy -> ${API_ORIGIN})\n`
    );
  });
}

startServer(PORT);
