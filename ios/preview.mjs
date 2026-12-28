// A temporary address for an in-memory copy of the offline game.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const port = 8261;
const privateIP = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const args = process.argv.slice(2);
const loopback = args.length === 1 && args[0] === '--loopback';
if (args.length && !loopback) throw new Error('Usage: node ios/preview.mjs [--loopback]');

async function pickNetwork() {
  const choices = Object.entries(networkInterfaces()).flatMap(([name, entries]) =>
    entries.filter(e => e.family === 'IPv4' && !e.internal && privateIP(e.address))
      .map(e => ({ name, ip: e.address }))
  );
  if (!choices.length) throw new Error('Connect this PC to a private network and try again.');
  if (choices.length === 1) return choices[0].ip;
  choices.sort((a, b) => Number(/wi-?fi|wlan/i.test(b.name)) - Number(/wi-?fi|wlan/i.test(a.name)));
  choices.forEach(({name, ip}, i) => console.log(`${i+1}. ${name} (${ip})`));
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const choice = await input.question('Select the network shared with your iPhone [1]: ');
    const network = choices[Number(choice.trim() || '1') - 1];
    if (!network) throw new Error('Unknown network. Restart the preview and choose a listed number.');
    return network.ip;
  } finally {
    input.close();
  }
}

const location = path => new URL(path, import.meta.url);
const runtime = location('web/runtime/');
if (!existsSync(new URL('ruffle.js', runtime))) {
  if (!existsSync(location('node_modules/@ruffle-rs/ruffle/ruffle.js'))) {
    console.error('The player is missing. Run npm ci --prefix ios --ignore-scripts --no-fund --no-audit in the project folder, then restart this launcher.');
    process.exit(1);
  }
  await import('./prepare.mjs');
}

// Paths from requests never touch the filesystem. Keep the game and player private.
const token = '/' + randomBytes(12).toString('hex');
const files = new Map();
function add(route, source, type) {
  const data = readFileSync(source);
  files.set(route, { data, type });
}
// Keep the page at the root so Ruffle's save path survives changes to the URL.
// Relative resources still resolve inside the temporary, private directory.
const html = readFileSync(location('web/index.html'), 'utf8')
  .replace('<head>', `<head><base href="${token}/">`);
const page = { data: Buffer.from(html), type: 'text/html; charset=utf-8' };
add('player.js', location('web/player.js'), 'text/javascript; charset=utf-8');
add('style.css', location('web/style.css'), 'text/css; charset=utf-8');
for (const entry of readdirSync(runtime, { withFileTypes: true })) {
  if (entry.isFile() && /^[a-zA-Z0-9_.-]+\.js$/.test(entry.name)) {
    add('runtime/' + entry.name, new URL(entry.name, runtime), 'text/javascript; charset=utf-8');
  }
}
const game = [
  'web/game.swf',
  '../reference/private/interactive-buddy-v1.02.swf',
  '../../reference/private/interactive-buddy-v1.02.swf'
].map(location).find(existsSync);
if (!game) {
  console.error('Place your local game at ios/web/game.swf and restart this launcher.');
  process.exit(1);
}
add('game.swf', game, 'application/x-shockwave-flash');

const host = loopback ? '127.0.0.1' : await pickNetwork().catch(error => {
  console.error(error.message);
  process.exit(1);
});
const authority = `${host}:${port}`;
const url = `http://${authority}${token}`;

const server = createServer((req, res) => {
  const caller = req.socket.remoteAddress;
  if (req.headers.host !== authority || !(loopback ? caller === host : privateIP(caller))) {
    return res.writeHead(403).end();
  }
  const file = req.url === token ? page :
    req.url.startsWith(token + '/') && files.get(req.url.slice(token.length + 1));
  if (!file) return res.writeHead(404).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, {Allow:'GET, HEAD'}).end();
  }
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': file.data.length,
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer',
    'Content-Security-Policy': [
      "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
      "connect-src 'self' blob: data:", "img-src 'self' data: blob:", "media-src 'self' data: blob:",
      "font-src 'self' data:", "worker-src 'self' blob:", "frame-ancestors 'none'", "base-uri 'self'"
    ].join('; ')
  });
  res.end(req.method === 'GET' ? file.data : undefined);
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port 8261 is busy. Close the other preview and retry.' : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  if (!loopback) {
    console.log('\nConnect your iPhone to the same private network as this PC.');
    try {
      // Windows npm bundles this optional helper. No package downloads.
      const qr = createRequire(import.meta.url)(join(dirname(process.execPath), 'node_modules/npm/node_modules/qrcode-terminal'));
      console.log('Scan with the iPhone Camera or enter the address below in Safari.');
      qr.generate(url, {small:true});
    } catch {
      console.log('Open this address in Safari on your iPhone.');
    }
  }
  console.log(url);
  console.log('Keep this window open while playing. Press Ctrl+C to end the preview.');
});
process.on('SIGINT', () => {
  server.close();
  server.closeAllConnections();
});
