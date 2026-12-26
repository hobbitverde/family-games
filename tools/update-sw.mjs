// Rewrites the file list in sw.js and bumps its VERSION. Run: node tools/update-sw.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = ['index.html', 'manifest.webmanifest', ...walk('src').sort(), ...walk('icons').sort()];
let sw = readFileSync('sw.js', 'utf8');
sw = sw.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n    './',\n${files.map((f) => `    './${f}',`).join('\n')}\n];`);
sw = sw.replace(/'fg-v(\d+)'/, (_, n) => `'fg-v${+n + 1}'`);
writeFileSync('sw.js', sw);
console.log(sw.match(/'fg-v\d+'/)[0], files.length, 'files');
