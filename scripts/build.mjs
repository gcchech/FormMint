import esbuild from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TARGETS, TARGET_NAMES, createManifest } from './manifest.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicDir = path.join(root, 'public');

const args = process.argv.slice(2);
const watch = args.includes('--watch');
const all = args.includes('--all');
const targetArg = args.find((arg) => arg.startsWith('--target='))?.slice('--target='.length);

if (all && targetArg) {
  console.error('不能同时指定 --all 与 --target');
  process.exit(1);
}
if (targetArg && !Object.hasOwn(TARGETS, targetArg)) {
  console.error(`未知构建平台：${targetArg}（可选：${TARGET_NAMES.join(', ')}）`);
  process.exit(1);
}
const targets = all ? TARGET_NAMES : [targetArg ?? 'chromium'];
if (watch && targets.length > 1) {
  console.error('--watch 仅支持单个平台，请配合 --target 使用');
  process.exit(1);
}

async function prepareDir(target) {
  const { dir } = TARGETS[target];
  const outDir = path.join(root, dir);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await cp(publicDir, outDir, { recursive: true });
  await cp(path.join(root, 'src/options/index.html'), path.join(outDir, 'options.html'));
  await cp(path.join(root, 'src/options/options.css'), path.join(outDir, 'options.css'));

  const baseManifest = JSON.parse(await readFile(path.join(publicDir, 'manifest.json'), 'utf8'));
  const manifest = createManifest(baseManifest, target);
  await writeFile(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return outDir;
}

function createBuildOptions(outDir, esbuildTarget) {
  const common = {
    bundle: true,
    target: esbuildTarget,
    logLevel: 'info',
    minify: !watch,
    sourcemap: watch ? 'inline' : false,
    legalComments: 'none',
  };
  return [
    {
      ...common,
      entryPoints: [path.join(root, 'src/background/index.ts')],
      outfile: path.join(outDir, 'background.js'),
      format: 'iife',
    },
    {
      ...common,
      entryPoints: [path.join(root, 'src/content/index.ts')],
      outfile: path.join(outDir, 'content.js'),
      format: 'iife',
      loader: { '.css': 'text' },
    },
    {
      ...common,
      entryPoints: [path.join(root, 'src/scanner/index.ts')],
      outfile: path.join(outDir, 'scanner.js'),
      format: 'iife',
      loader: { '.css': 'text' },
    },
    {
      ...common,
      entryPoints: [path.join(root, 'src/options/index.ts')],
      outfile: path.join(outDir, 'options.js'),
      format: 'iife',
    },
  ];
}

async function buildTarget(target) {
  const { dir, esbuildTarget } = TARGETS[target];
  const outDir = await prepareDir(target);
  const buildOptions = createBuildOptions(outDir, esbuildTarget);

  if (watch) {
    const contexts = await Promise.all(buildOptions.map((options) => esbuild.context(options)));
    await Promise.all(contexts.map((context) => context.watch()));
    console.log(`[FormMint] 正在监听源码变化并增量构建到 ${dir}/（${target}） ...`);
    return;
  }

  await Promise.all(buildOptions.map((options) => esbuild.build(options)));
  console.log(`[FormMint] 构建完成：${dir}/（${target}）`);
}

for (const target of targets) {
  await buildTarget(target);
}
