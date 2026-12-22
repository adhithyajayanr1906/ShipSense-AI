import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = resolve(process.cwd());
const uiDir = join(rootDir, 'static', 'shipsense-ui');
const requiredMarker = join(uiDir, 'node_modules', '@tailwindcss', 'vite', 'package.json');
const reactPluginMarker = join(uiDir, 'node_modules', '@vitejs', 'plugin-react', 'package.json');
const uiViteBin = join(uiDir, 'node_modules', 'vite', 'bin', 'vite.js');
const lockfile = join(uiDir, 'package-lock.json');

function run(command, args, cwd = rootDir, useShell = false) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: useShell
  });
  if (result.error) {
    console.error(`Failed to execute ${command} ${args.join(' ')}:`, result.error.message);
    process.exit(1);
  }
  if (typeof result.status === 'number' && result.status !== 0) {
    process.exit(result.status);
  }
}

if (!existsSync(requiredMarker) || !existsSync(reactPluginMarker) || !existsSync(uiViteBin)) {
  console.log('[build-ui] Installing frontend dependencies in static/shipsense-ui...');
  if (existsSync(lockfile)) {
    const ci = spawnSync('npm', ['ci', '--include=dev'], {
      cwd: uiDir,
      stdio: 'inherit',
      shell: process.platform === 'win32'
    });
    if (ci.status !== 0) {
      console.log('[build-ui] npm ci failed, falling back to npm install --include=dev...');
      run('npm', ['install', '--include=dev'], uiDir, process.platform === 'win32');
    }
  } else {
    run('npm', ['install', '--include=dev'], uiDir, process.platform === 'win32');
  }
}

console.log('[build-ui] Building Custom UI with local Vite binary...');
run(process.execPath, [uiViteBin, 'build'], uiDir, false);
