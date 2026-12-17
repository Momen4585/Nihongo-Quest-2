import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const rootDir = path.resolve(import.meta.dirname, '..');
const distAssetsDir = path.join(rootDir, 'dist', 'assets');
const indexHtmlPath = path.join(rootDir, 'index.html');
const outHtmlPath = path.join(rootDir, 'public', 'Nihongo-Quest-N5-N1.html');
const distHtmlPath = path.join(rootDir, 'dist', 'Nihongo-Quest-N5-N1.html');

if (!fs.existsSync(distAssetsDir)) {
  throw new Error('dist/assets not found. Run `vite build` first.');
}

const cssFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.css'));
if (!cssFiles.length) {
  throw new Error('No compiled CSS file found in dist/assets.');
}

const compiledCss = cssFiles
  .map((f) => fs.readFileSync(path.join(distAssetsDir, f), 'utf8'))
  .join('\n')
  .replace(/<\/style/gi, '<\\/style');

const ignoreCssPlugin = {
  name: 'ignore-css',
  setup(buildApi) {
    buildApi.onResolve({ filter: /\.css$/ }, (args) => ({
      path: args.path,
      namespace: 'ignore-css',
    }));
    buildApi.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
      contents: '',
      loader: 'js',
    }));
  },
};

const esbuildResult = await build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  plugins: [ignoreCssPlugin],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const bundledJs = esbuildResult.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

let html = fs.readFileSync(indexHtmlPath, 'utf8');
html = html.replace(/<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>\s*/i, '');
html = html.replace(
  '</head>',
  `  <style>\n${compiledCss}\n  </style>\n  </head>`
);
html = html.replace(
  '</body>',
  `  <script>\n${bundledJs}\n  </script>\n  </body>`
);

fs.mkdirSync(path.dirname(outHtmlPath), { recursive: true });
fs.writeFileSync(outHtmlPath, html, 'utf8');
fs.writeFileSync(distHtmlPath, html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${outHtmlPath} and ${distHtmlPath} (${sizeKb} KB)`);
