import esbuild from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');
const watch = process.argv.includes('--watch');

async function copyStatic() {
  await mkdir(dist, { recursive: true });
  await cp(path.join(root, 'public'), dist, { recursive: true });
  await cp(path.join(root, 'src/options/index.html'), path.join(dist, 'options.html'));
  await cp(path.join(root, 'src/options/options.css'), path.join(dist, 'options.css'));
}

const common = {
  bundle: true,
  target: ['chrome116'],
  logLevel: 'info',
  minify: !watch,
  sourcemap: watch ? 'inline' : false,
  legalComments: 'none',
};

const builds = [
  {
    ...common,
    entryPoints: [path.join(root, 'src/background/index.ts')],
    outfile: path.join(dist, 'background.js'),
    format: 'iife',
  },
  {
    ...common,
    entryPoints: [path.join(root, 'src/content/index.ts')],
    outfile: path.join(dist, 'content.js'),
    format: 'iife',
    loader: { '.css': 'text' },
  },
  {
    ...common,
    entryPoints: [path.join(root, 'src/options/index.ts')],
    outfile: path.join(dist, 'options.js'),
    format: 'iife',
  },
];

await rm(dist, { recursive: true, force: true });
await copyStatic();

if (watch) {
  const contexts = await Promise.all(builds.map((options) => esbuild.context(options)));
  await Promise.all(contexts.map((context) => context.watch()));
  console.log('[FormMint] 正在监听源码变化并增量构建到 dist/ ...');
} else {
  await Promise.all(builds.map((options) => esbuild.build(options)));
  console.log('[FormMint] 构建完成：dist/');
}
