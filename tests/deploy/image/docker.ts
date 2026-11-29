import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function docker(args: string[]): string {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/**
 * Starts the blog image the way the cluster runs it (SDD 4.9.8): read-only root file system, `/app/.next/cache`
 * as a writable tmpfs, no content folder and no env file. Port 3000 is published on a random loopback port.
 */
export function runBlog(image: string): { id: string; port: number } {
  const id = docker([
    'run',
    '--detach',
    '--read-only',
    '--tmpfs',
    '/app/.next/cache:uid=1000,gid=1000',
    '--publish',
    '127.0.0.1::3000',
    image,
  ]);
  const mapping = docker(['port', id, '3000/tcp']).split('\n')[0];
  const port = Number(mapping.slice(mapping.lastIndexOf(':') + 1));
  return { id, port };
}

/** Removes the container. With CONTAINER_LOG_DIR set (CI), first saves its logs there for the failure artifact. */
export function removeContainer(id: string | undefined): void {
  if (!id) return;
  const logDir = process.env.CONTAINER_LOG_DIR;
  if (logDir) {
    mkdirSync(logDir, { recursive: true });
    const result = spawnSync('docker', ['logs', id], { encoding: 'utf8' });
    writeFileSync(path.join(logDir, `${id.slice(0, 12)}.log`), `${result.stdout}${result.stderr}`);
  }
  docker(['rm', '--force', id]);
}

export async function status(url: string): Promise<number | 'no connection'> {
  try {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(2_000) });
    await response.arrayBuffer();
    return response.status;
  } catch {
    return 'no connection';
  }
}

export async function waitFor200(url: string, timeoutMs = 60_000): Promise<void> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if ((await status(url)) === 200) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`${url} did not answer 200 within ${timeoutMs} ms`);
}

/** TCP ports in LISTEN state inside the container, read from /proc/net/tcp and /proc/net/tcp6. */
export function listeningPorts(id: string): number[] {
  const table = docker(['exec', id, 'cat', '/proc/net/tcp', '/proc/net/tcp6']);
  const ports = new Set<number>();
  for (const line of table.split('\n')) {
    const fields = line.trim().split(/\s+/);
    if (fields[3] === '0A') ports.add(parseInt(fields[1].split(':')[1], 16));
  }
  return [...ports].sort((a, b) => a - b);
}
