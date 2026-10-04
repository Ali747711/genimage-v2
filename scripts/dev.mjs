#!/usr/bin/env node
/**
 * Starts the NestJS API and the Vite frontend together; Ctrl+C stops both.
 *   node scripts/dev.mjs            real API (configured OpenAI account, or not_configured)
 *   node scripts/dev.mjs --fixture  labeled fixture API (fake OpenAI, genimage_v2_test)
 * Each child runs in its own process group so signals reach npm and everything it started.
 * No dependencies; stdin is not shared, so neither child can steal the terminal.
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const FORCE_KILL_AFTER_MS = 5000;
const fixture = process.argv.includes('--fixture');

const commands = [
  {
    name: fixture ? 'api (fixture)' : 'api',
    args: ['--prefix', 'backend', 'run', fixture ? 'start:fixture' : 'start:dev'],
  },
  {
    name: 'web',
    args: ['--prefix', 'frontend', 'run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
  },
];

function log(message) {
  process.stderr.write(`[dev] ${message}\n`);
}

function isRunning(child) {
  return child.exitCode === null && child.signalCode === null;
}

const children = commands.map(({ name, args }) => {
  const child = spawn(NPM, args, {
    cwd: ROOT,
    stdio: ['ignore', 'inherit', 'inherit'],
    detached: true,
  });
  child.on('exit', (code, signal) => onChildExit(name, code, signal));
  child.on('error', (error) => {
    log(`${name} could not start: ${error.message}`);
    stopAll('SIGTERM');
  });
  return child;
});

let stopping = false;

function signalGroup(child, signal) {
  try {
    process.kill(-child.pid, signal);
  } catch {
    // The group is already gone.
  }
}

function stopAll(signal) {
  stopping = true;
  for (const child of children.filter(isRunning)) {
    signalGroup(child, signal);
  }
  setTimeout(() => {
    for (const child of children.filter(isRunning)) {
      signalGroup(child, 'SIGKILL');
    }
  }, FORCE_KILL_AFTER_MS).unref();
}

function onChildExit(name, code, signal) {
  if (!stopping) {
    log(`${name} exited (${signal ?? code}); stopping the other process`);
    process.exitCode = code ?? 1;
    stopAll('SIGTERM');
  }
  if (!children.some(isRunning)) {
    process.exit(process.exitCode ?? 0);
  }
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    log(`received ${signal}; stopping`);
    stopAll(signal === 'SIGHUP' ? 'SIGTERM' : signal);
  });
}

log(`starting ${commands.map((command) => command.name).join(' + ')} (API http://127.0.0.1:3001/api, web http://127.0.0.1:5173)`);
