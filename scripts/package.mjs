import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TARGETS, TARGET_NAMES } from './manifest.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const releaseDir = path.join(root, 'release');

function zipDirectory(dir, output) {
  if (process.platform === 'win32') {
    const psQuote = (value) => `'${value.replace(/'/g, "''")}'`;
    const script = [
      'Add-Type -AssemblyName System.IO.Compression',
      'Add-Type -AssemblyName System.IO.Compression.FileSystem',
      `$dist = [System.IO.Path]::GetFullPath(${psQuote(dir)})`,
      `$out = [System.IO.Path]::GetFullPath(${psQuote(output)})`,
      '$zip = [System.IO.Compression.ZipFile]::Open($out, [System.IO.Compression.ZipArchiveMode]::Create)',
      'try {',
      '  Get-ChildItem -LiteralPath $dist -Recurse -File | ForEach-Object {',
      '    $rel = $_.FullName.Substring($dist.Length + 1).Replace([char]92, [char]47)',
      '    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel) | Out-Null',
      '  }',
      '} finally { $zip.Dispose() }',
    ].join('\n');
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: 'inherit' });
  } else {
    execFileSync('zip', ['-qr', output, '.'], { cwd: dir, stdio: 'inherit' });
  }
}

const targets = TARGET_NAMES.filter((target) =>
  existsSync(path.join(root, TARGETS[target].dir, 'manifest.json')),
);
if (targets.length === 0) {
  console.error('未找到构建产物，请先执行 npm run build:all');
  process.exit(1);
}

mkdirSync(releaseDir, { recursive: true });
for (const target of targets) {
  const dir = path.join(root, TARGETS[target].dir);
  const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const output = path.join(releaseDir, `formmint-v${manifest.version}-${target}.zip`);
  rmSync(output, { force: true });
  zipDirectory(dir, output);
  console.log(`[FormMint] 已打包：${path.relative(root, output)}`);
}
