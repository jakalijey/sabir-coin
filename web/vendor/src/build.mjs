// Rebuilds ../near-connect.js: NEAR Connect, the wallet connector NEAR sites use since 2025.
// Injected wallets (Heylogram Wallet and other extensions) and the wallets in its manifest appear by themselves.
// npm i --save-exact --ignore-scripts @hot-labs/near-connect@0.12.0 esbuild@0.25.9
// node build.mjs
import { build } from 'esbuild';

await build({
  entryPoints: ['entry.js'],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'external',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: '../near-connect.js',
  logLevel: 'error',
});
