import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'node_modules', 'stockfish', 'bin');
const outDir = path.join(rootDir, 'public', 'engine');

const filesToCopy = [
  'stockfish-18-lite-single.js',
  'stockfish-18-lite-single.wasm',
];

if (!fs.existsSync(srcDir)) {
  console.warn('[setup-engine] stockfish bin directory not found yet, skipping.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

for (const filename of filesToCopy) {
  const srcFile = path.join(srcDir, filename);
  const destFile = path.join(outDir, filename);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, destFile);
  } else {
    console.warn(`[setup-engine] Warning: ${srcFile} does not exist.`);
  }
}

console.log('[setup-engine] Stockfish 18 Lite Single-Threaded WASM ready in public/engine/');
