import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = path.join(root, 'dist');
if (!existsSync(dist)) {
  console.error('未找到 dist/，请先执行 npm run build');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
const releaseDir = path.join(root, 'release');
mkdirSync(releaseDir, { recursive: true });
const output = path.join(releaseDir, `formmint-v${manifest.version}.zip`);
rmSync(output, { force: true });

if (process.platform === 'win32') {
  const psQuote = (value) => `'${value.replace(/'/g, "''")}'`;
  const script = [
    'Add-Type -AssemblyName System.IO.Compression',
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `$dist = [System.IO.Path]::GetFullPath(${psQuote(dist)})`,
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
  execFileSync('zip', ['-qr', output, '.'], { cwd: dist, stdio: 'inherit' });
}

console.log(`[FormMint] 已打包：${path.relative(root, output)}`);
