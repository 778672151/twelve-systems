import { existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const outfile = path.join(root, 'dist', 'app.js');

const candidates = [
  path.join(root, '..', 'bami-test', 'node_modules', '@esbuild', 'win32-x64', 'esbuild.exe'),
  path.join(root, 'node_modules', '@esbuild', 'win32-x64', 'esbuild.exe'),
  'esbuild',
];

let binary = null;
for (const candidate of candidates) {
  if (candidate === 'esbuild') {
    binary = candidate;
    break;
  }
  if (existsSync(candidate)) {
    binary = candidate;
    break;
  }
}

if (!binary) {
  console.error('找不到 esbuild。请安装 esbuild，或确认 ../bami-test/node_modules 里有 @esbuild/win32-x64。');
  process.exit(1);
}

mkdirSync(path.dirname(outfile), { recursive: true });

const args = [
  'assets/js/app.js',
  '--bundle',
  '--format=iife',
  '--target=es2020',
  '--outfile=dist/app.js',
  '--log-level=warning',
];

const result = spawnSync(binary, args, {
  cwd: root,
  stdio: 'inherit',
  shell: !path.isAbsolute(binary),
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(`已构建 ${path.relative(root, outfile)}（${binary}）`);
