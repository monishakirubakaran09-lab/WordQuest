import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  write: false,
  outdir: 'dist',
  jsx: 'automatic',
  loader: { '.txt': 'text' },
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const script = outputFiles.find(file => file.path.endsWith('.js')).text;
const stylesheet = await readFile('src/word-hunt.css', 'utf8');
const template = await readFile('index.html', 'utf8');
const dictionaryLicense = await readFile('src/words-license.txt', 'utf8');
const page = template
  .replace('<link rel="stylesheet" href="./src/word-hunt.css">', () => `<style>\n${stylesheet}</style>`)
  .replace('<script type="module" src="./src/main.jsx"></script>', () => `<script>${script.replaceAll('</script', '<\\/script')}</script>`);

await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', `${page}\n<!--\n${dictionaryLicense}-->\n`);
console.log('Built dist/index.html');
