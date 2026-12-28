// A temporary address for an in-memory copy of the offline game.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';

const port = 8260;
const privateIP = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const args = process.argv.slice(2);
const loopback = args.length === 1 && args[0] === '--loopback';
if (args.length && !loopback) throw new Error('Usage: node checks/preview.mjs [--loopback]');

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

const host = loopback ? '127.0.0.1' : await pickNetwork().catch(error => {
  console.error(error.message);
  process.exit(1);
});
await import('../build.mjs');
const game = readFileSync(new URL('../dist/Buddy Lab 2026.html', import.meta.url));
const authority = `${host}:${port}`;
const token = '/' + randomBytes(12).toString('hex');
const url = `http://${authority}${token}`;

const server = createServer((req, res) => {
  const caller = req.socket.remoteAddress;
  if (req.headers.host !== authority || !(loopback ? caller === host : privateIP(caller))) {
    return res.writeHead(403).end();
  }
  if (req.url !== token) return res.writeHead(404).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, {Allow:'GET, HEAD'}).end();
  }
  res.writeHead(200, {
    'Content-Type':'text/html; charset=utf-8',
    'Content-Length':game.length,
    'Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-ancestors 'none'"
  });
  res.end(req.method === 'GET' ? game : undefined);
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port 8260 is busy. Close the other preview and retry.' : error.message);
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
