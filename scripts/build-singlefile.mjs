import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const docsDir = path.join(root, 'docs');
fs.mkdirSync(distDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });

console.log('Bundling src/main.js with esbuild...');
const result = await esbuild.build({
  entryPoints: [path.join(root, 'src', 'main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  legalComments: 'none',
});

const jsBundle = result.outputFiles[0].text;
const css = fs.readFileSync(path.join(root, 'src', 'styles.css'), 'utf8');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// Replace stylesheet link with inline style block
html = html.replace(
  /<link rel="stylesheet" href="src\/styles\.css"\s*\/?>/,
  () => `<style>\n${css}\n</style>`
);

// Replace module script tag with inline IIFE script (escape closing script tags safely)
const safeJs = jsBundle.replace(/<\/script/gi, '<\\/script');
html = html.replace(
  /<script type="module" src="src\/main\.js"><\/script>/,
  () => `<script>\n${safeJs}\n</script>`
);

const outPath = path.join(distDir, 'grinch-chase.html');
const pagesPath = path.join(docsDir, 'index.html');
fs.writeFileSync(outPath, html, 'utf8');
fs.writeFileSync(pagesPath, html, 'utf8');

const sizeKB = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${outPath} (${sizeKB} KB)`);
console.log(`Built ${pagesPath} (${sizeKB} KB)`);

// Sanity check for forbidden external CDN links
const externalRefs = [];
if (/<script[^>]+src=["']https?:/i.test(html)) externalRefs.push('external script src');
if (/<link[^>]+href=["']https?:/i.test(html)) externalRefs.push('external link href');
if (/url\(["']?https?:/i.test(html)) externalRefs.push('external CSS url()');
if (externalRefs.length > 0) {
  console.error('WARNING: Found external references:', externalRefs.join(', '));
  process.exit(1);
}
console.log('Zero external CDN references verified.');
