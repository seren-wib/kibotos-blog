import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Git Bash on the dev machine, `/usr/bin/bash` in CI. The build scripts are bash.
export const bash = existsSync('C:/Program Files/Git/bin/bash.exe')
  ? 'C:/Program Files/Git/bin/bash.exe'
  : 'bash';

// A Windows path as Git Bash sees it. Linux paths pass through.
export function bashPath(file: string): string {
  const slash = file.replace(/\\/g, '/');
  return slash.replace(/^([A-Za-z]):/, (_, drive: string) => `/${drive.toLowerCase()}`);
}

export function writeExe(dir: string, name: string, body: string) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  writeFileSync(file, body.replace(/\r\n/g, '\n'), 'utf8');
  chmodSync(file, 0o755);
}

export function withFakes(fakeDir: string): string {
  const current = process.env.Path ?? process.env.PATH ?? '';
  return process.platform === 'win32' ? `${fakeDir};${current}` : `${fakeDir}:${current}`;
}

// Git Bash puts /usr/bin ahead of the PATH we pass in, which hides the date and sleep
// fakes behind the real commands. Prepend again after bash has started.
function bashCommand(script: string, env: Record<string, string>): string[] {
  const envPath = env.PATH ?? '';
  const sep = envPath.includes(';') ? ';' : ':';
  const bin = bashPath(envPath.split(sep)[0] ?? '');
  return ['-c', 'export PATH="$1:$PATH"; shift; exec bash "$1"', 'run', bin, bashPath(script)];
}

export function runBash(script: string, env: Record<string, string>) {
  const result = spawnSync(bash, bashCommand(script, env), {
    env: { ...process.env, ...env, PATH: env.PATH, Path: env.PATH },
    encoding: 'utf8',
    timeout: 20_000,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    timedOut: result.error?.name === 'ETIMEDOUT' || /timed? out/i.test(result.error?.message ?? ''),
  };
}

// A background bash script. The caller stops it by the script's own release file, then `stop`.
export function startBash(script: string, env: Record<string, string>): ChildProcess {
  return spawn(bash, bashCommand(script, env), {
    env: { ...process.env, ...env, PATH: env.PATH, Path: env.PATH },
  });
}

export async function stopBash(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/F', '/T', '/PID', String(child.pid)], { stdio: 'ignore' });
  } else {
    child.kill();
  }
  await new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    setTimeout(resolve, 1_000);
  });
}
