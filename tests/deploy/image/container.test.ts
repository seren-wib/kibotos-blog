import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { flight } from '../../build/served/fetch';
import { engineDir } from '../../../src/features/playground/engines';
import { docker, listeningPorts, removeContainer, runBlog, status, waitFor200 } from './docker';

// STP 3.9. The image is the default fixture build. The container runs with a read-only root file system.
const image = inject('image');

describe('blog container', () => {
  let id: string;
  let base: string;

  beforeAll(async () => {
    const started = runBlog(image);
    id = started.id;
    base = `http://127.0.0.1:${started.port}`;
    await waitFor200(`${base}/kr/`);
  });

  afterAll(() => removeContainer(id));

  it('FR-272 the container serves the home page with no mount and holds no mdx', async () => {
    const mounts = JSON.parse(docker(['inspect', '--format', '{{json .Mounts}}', id])) as unknown[];
    expect(mounts).toEqual([]);
    expect(await status(`${base}/kr/`)).toBe(200);
    expect(await status(`${base}/en/`)).toBe(200);
    const mdx = docker(['exec', id, 'find', '/app', '-name', '*.mdx', '-not', '-path', '/app/node_modules/*']);
    expect(mdx).toBe('');
  });

  it('FR-272 the image serves the fixture posts without a content mount', async () => {
    expect(await status(`${base}/kr/blog/dev/git/git-basics/`)).toBe(200);
    expect(await status(`${base}/en/blog/cs-fundamentals/data-structures/ch10-heap/`)).toBe(200);
    expect(await status(`${base}/data/kr/posts.json`)).toBe(200);
    expect(await status(`${base}/static/images/dev/git-graph.png`)).toBe(200);
  });

  // The 404 inside the shell arrives in the RSC payload (SDD 4.1.6); the payload holds the shell layout and its data.
  it('FR-114, FR-272 with no content mount an unknown address answers 404 with the shell layout', async () => {
    for (const path of ['/kr/does-not-exist/', '/kr/blog/dev/git/no-such-post/', '/kr/blog/no-such-parent/']) {
      const response = await fetch(`${base}${path}`, { redirect: 'manual' });
      const payload = flight(await response.text());
      expect(response.status, path).toBe(404);
      expect(payload, path).toContain('"totalPosts":8');
    }
  });

  it('NFR-10, FR-100 the image serves the playground engines the build copied', async () => {
    expect(await status(`${base}${engineDir('sql.js')}sql-wasm.wasm`)).toBe(200);
    expect(await status(`${base}${engineDir('pyodide')}pyodide.asm.wasm`)).toBe(200);
  });

  it('FR-279 the container listens on one port only', async () => {
    expect(await status(`${base}/kr/`)).toBe(200);
    expect(listeningPorts(id)).toEqual([3000]);
  });

  it('FR-280 the liveness path answers 200 with no-store', async () => {
    const response = await fetch(`${base}/healthz.txt`);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('NFR-39 node in the image is major 24', () => {
    expect(docker(['exec', id, 'node', '--version'])).toMatch(/^v24\./);
  });

  it('NFR-42 the container runs as a non-root user', () => {
    expect(docker(['inspect', '--format', '{{.HostConfig.ReadonlyRootfs}}', id])).toBe('true');
    expect(docker(['exec', id, 'id', '-u'])).not.toBe('0');
  });

  it('NFR-44 the container writes no request line to stdout', async () => {
    const marker = `marker-${randomUUID()}`;
    await status(`${base}/kr/${marker}/`);
    await status(`${base}/${marker}.txt`);
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(docker(['logs', id])).not.toContain(marker);
  });
});

describe('blog container start', () => {
  let id: string | undefined;
  let base: string | undefined;

  afterAll(() => removeContainer(id));

  it('FR-280 the health URL answers 200 only once the server is ready', async () => {
    const started = runBlog(image);
    id = started.id;
    base = `http://127.0.0.1:${started.port}`;
    const seen: (number | 'no connection')[] = [];
    const end = Date.now() + 60_000;
    while (Date.now() < end) {
      const answer = await status(`${base}/kr/`);
      seen.push(answer);
      if (answer === 200) break;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
    expect(seen.at(-1)).toBe(200);
    expect(seen.slice(0, -1).every((answer) => answer !== 200)).toBe(true);
    // Once the health URL is 200 the server answers the other paths too.
    expect(await status(`${base}/en/`)).toBe(200);
    expect(await status(`${base}/healthz.txt`)).toBe(200);
  });

  it('FR-280 after the first health 200 a fixture post answers 200', async () => {
    expect(base).toBeDefined();
    expect(await status(`${base}/kr/blog/dev/git/git-basics/`)).toBe(200);
  });
});
