import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { describe, expect, inject, it } from 'vitest';
import { legacyRedirects } from '../../../src/redirects/legacy';
import { resolveRedirect } from '../../unit/routing/match';
import { get } from './fetch';

// STP 3.4. The address rules as the built blog answers them: redirects() first, then proxy.ts.
const samples: { source: string; destination: string }[] = JSON.parse(
  readFileSync('tests/fixtures/legacy/redirect-samples.json', 'utf8'),
);

const ARCHIVE = 'https://archive.kibotos.dev';

// The status of a path and its Location, as a path when it stays on this server.
async function answer(path: string, headers?: Record<string, string>) {
  const response = headers ? await fetch(`${inject('baseUrl')}${path}`, { redirect: 'manual', headers }) : await get(path);
  const location = response.headers.get('location');
  return { status: response.status, location: location?.replace(inject('baseUrl'), '') ?? null };
}

const bareAnswer = (path: string) =>
  new Promise((resolve, reject) => {
    request(`${inject('baseUrl')}${path}`, (response) => {
      response.resume();
      resolve({ status: response.statusCode, location: response.headers.location?.replace(inject('baseUrl'), '') });
    })
      .on('error', reject)
      .end();
  });

// One redirect: the given status to the destination, and the destination does not redirect again.
async function expectOneStep(source: string, destination: string, status = 308): Promise<number> {
  expect(await answer(source), source).toEqual({ status, location: destination });
  const next = (await get(destination)).status;
  expect(next >= 300 && next < 400, `${destination} redirects again with ${next}`).toBe(false);
  return next;
}

// The posts, folders and home screens the fixture build made.
function fixtureAddresses(): Set<string> {
  const addresses = new Set<string>();
  for (const locale of ['kr', 'en']) {
    addresses.add(`/${locale}/`);
    const posts: { path: string }[] = JSON.parse(readFileSync(`public/data/${locale}/posts.json`, 'utf8'));
    for (const { path } of posts) {
      const parts = path.split('/').filter(Boolean); // locale, 'blog', parent, category, slug
      addresses.add(path);
      addresses.add(`/${parts.slice(0, 3).join('/')}/`);
      addresses.add(`/${parts.slice(0, 4).join('/')}/`);
    }
  }
  return addresses;
}

describe('redirects of the built blog', () => {
  it('FR-129 / redirects once by Accept-Language', async () => {
    const cases: [string, string][] = [
      ['ko-KR', '/kr/'],
      ['en-US', '/en/'],
    ];
    for (const [language, to] of cases) {
      expect(await answer('/', { 'accept-language': language }), language).toEqual({ status: 307, location: to });
      expect((await get(to)).status).toBe(200);
    }
    // fetch always sends Accept-Language, so the request without the header goes through node:http.
    expect(await bareAnswer('/')).toEqual({ status: 307, location: '/en/' });
  });

  it('FR-130 every legacy rule sample redirects with a single 308', async () => {
    expect(samples).toHaveLength(176);
    const rules = legacyRedirects();
    const built = fixtureAddresses();
    let redirected = 0;
    let served = 0;
    for (const sample of samples) {
      // The old rules that sent visitors to a page-number address drop the page (FR-165), and an old
      // destination that has moved since is reached in the same step.
      const stripped = sample.destination.replace(/\/page\/\d+\/$/, '/');
      const destination = resolveRedirect(rules, stripped) ?? stripped;
      const next = await expectOneStep(sample.source, destination);
      redirected++;
      if (built.has(destination)) {
        expect(next, `${sample.source} -> ${destination}`).toBe(200);
        served++;
      }
    }
    expect(redirected).toBe(176);
    expect(served).toBeGreaterThan(0);
    console.log(`legacy samples: ${redirected} of 176 in one 308, ${served} destinations in the fixture answered 200`);
  });

  it('FR-131 projects redirects to the archive host', async () => {
    for (const locale of ['kr', 'en']) {
      expect(await answer(`/${locale}/projects/`)).toEqual({ status: 308, location: `${ARCHIVE}/${locale}/projects/` });
    }
  });

  it('FR-164 addresses without a locale get /kr in one 308', async () => {
    await expectOneStep('/about', '/kr/about/');
    await expectOneStep('/glossary', '/kr/glossary/');
    await expectOneStep('/blog/dev/git/', '/kr/blog/dev/git/');
  });

  it('FR-165 page-number addresses redirect to the address without the page', async () => {
    expect(await expectOneStep('/kr/page/2/', '/kr/')).toBe(200);
    expect(await expectOneStep('/kr/blog/dev/git/page/2/', '/kr/blog/dev/git/')).toBe(200);
  });
});
