// Package the installed open-source emulator. Never read or download a game.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync } from 'node:fs';

const src = new URL('./node_modules/@ruffle-rs/ruffle/',import.meta.url);
const runtime = new URL('./web/runtime/',import.meta.url);
mkdirSync(runtime,{recursive:true});
const wasm = readdirSync(src).filter(name=>name.endsWith('.wasm'));
if (!wasm.length) throw Error('Ruffle WebAssembly files missing. Run npm ci in ios first.');
for (const name of wasm) {
  // WKWebView blocks fetch(file:). Load only the selected module via a local script.
  const data=readFileSync(new URL(name,src));
  writeFileSync(new URL(name+'.js',runtime),'window.classicModule("'+data.toString('base64')+'");\n');
}
for(const file of ['LICENSE_MIT','LICENSE_APACHE','ruffle.js']) {
  copyFileSync(new URL(file,src),new URL(file,runtime));
}
console.log('Prepared the offline player.');
