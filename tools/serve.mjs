// Minimal static server for local testing of dist/ (development only).
// Sends the same security headers as .htaccess. Run: npm run serve
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'no-store',
};

async function resolveFile(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  const file = path.normalize(path.join(DIST, decoded));
  if (file !== DIST && !file.startsWith(DIST + path.sep)) return null; // block path traversal
  try {
    const info = await stat(file);
    if (info.isDirectory()) {
      // Re-encode and keep a single leading slash, so "/%2Fen" cannot become "//en/" (another host).
      if (!decoded.endsWith('/')) return { redirect: `/${encodeURI(decoded.replace(/^\/+/, ''))}/` };
      return { file: path.join(file, 'index.html') };
    }
    return { file };
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  const found = await resolveFile(req.url);
  if (found?.redirect) {
    res.writeHead(301, { Location: found.redirect, ...HEADERS });
    return res.end();
  }
  try {
    if (!found) throw new Error('not found');
    const body = await readFile(found.file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(found.file)] ?? 'application/octet-stream', ...HEADERS });
    res.end(body);
  } catch {
    const body = await readFile(path.join(DIST, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': MIME['.html'], ...HEADERS });
    res.end(body);
  }
});

server.listen(PORT, () => console.log(`Serving dist/ at http://localhost:${PORT}  (Ctrl+C to stop)`));
