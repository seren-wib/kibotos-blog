import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { getNotices, parseNoticeFrontmatter } from '../../../src/content/notices';
import { ContentCheckError } from '../../../src/content/types';
import { FIXTURE_DIR } from './fixture';

const origDir = process.env.CONTENT_DIR;
const temps: string[] = [];

function makeTempDir() {
  const dir = path.join(tmpdir(), `kibotos-notices-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(dir, { recursive: true });
  temps.push(dir);
  return dir;
}

afterEach(() => {
  process.env.CONTENT_DIR = origDir;
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

describe('parseNoticeFrontmatter', () => {
  it('FR-204 parses required and optional fields', () => {
    const out = parseNoticeFrontmatter(
      {
        title: '서버 점검 안내',
        date: '2026-12-01',
        type: 'maintenance',
        start: '2026-12-01T02:00+09:00',
        end: '2026-12-01T04:00+09:00',
      },
      'notices/kr/maint.mdx',
    );
    expect(out).toEqual({
      title: '서버 점검 안내',
      date: '2026-12-01',
      type: 'maintenance',
      start: '2026-12-01T02:00+09:00',
      end: '2026-12-01T04:00+09:00',
    });
  });

  it('FR-205 rejects an invalid type with the file path', () => {
    expect(() =>
      parseNoticeFrontmatter({ title: 'Bad', date: '2026-12-01', type: 'notice' }, 'notices/kr/bad.mdx'),
    ).toThrow(ContentCheckError);
    try {
      parseNoticeFrontmatter({ title: 'Bad', date: '2026-12-01', type: 'notice' }, 'notices/kr/bad.mdx');
    } catch (e) {
      expect((e as Error).message).toContain('notices/kr/bad.mdx');
    }
  });

  it('FR-205 rejects missing required fields', () => {
    expect(() =>
      parseNoticeFrontmatter({ date: '2026-12-01', type: 'update' }, 'notices/kr/no-title.mdx'),
    ).toThrow(ContentCheckError);
  });

  it('FR-205 rejects start without end or end before start or missing timezone', () => {
    expect(() =>
      parseNoticeFrontmatter(
        { title: 'One', date: '2026-12-01', type: 'maintenance', start: '2026-12-01T02:00+09:00' },
        'notices/kr/one.mdx',
      ),
    ).toThrow(ContentCheckError);
    expect(() =>
      parseNoticeFrontmatter(
        {
          title: 'Reversed',
          date: '2026-12-01',
          type: 'maintenance',
          start: '2026-12-01T04:00+09:00',
          end: '2026-12-01T02:00+09:00',
        },
        'notices/kr/rev.mdx',
      ),
    ).toThrow(ContentCheckError);
    expect(() =>
      parseNoticeFrontmatter(
        {
          title: 'No TZ',
          date: '2026-12-01',
          type: 'maintenance',
          start: '2026-12-01T02:00',
          end: '2026-12-01T04:00',
        },
        'notices/kr/notz.mdx',
      ),
    ).toThrow(ContentCheckError);
  });
});

describe('getNotices', () => {
  it('FR-142, FR-204 reads fixture notices sorted newest first and renders markdown HTML', async () => {
    process.env.CONTENT_DIR = FIXTURE_DIR;
    const kr = await getNotices('kr');
    expect(kr.map((n) => n.id)).toEqual([
      '2026-12-01-maintenance',
      '2026-11-30-update',
      '2026-10-15-old-update',
    ]);
    expect(kr[0].type).toBe('maintenance');
    expect(kr[0].start).toBe('2026-12-01T02:00+09:00');
    expect(kr[0].end).toBe('2026-12-01T04:00+09:00');
    expect(kr[0].html).toContain('<p>');
    expect(kr[0].html).toContain('점검 시간 동안');
  });

  it('FR-202 returns an empty array when the notices folder does not exist', async () => {
    process.env.CONTENT_DIR = makeTempDir();
    expect(await getNotices('kr')).toEqual([]);
  });

  it('FR-142 sorts notices on the same date by id descending', async () => {
    const dir = makeTempDir();
    const krDir = path.join(dir, 'notices', 'kr');
    mkdirSync(krDir, { recursive: true });
    writeFileSync(path.join(krDir, 'a.mdx'), '---\ntitle: First\ndate: 2026-11-30\ntype: update\n---\nBody A\n');
    writeFileSync(path.join(krDir, 'b.mdx'), '---\ntitle: Second\ndate: 2026-11-30\ntype: update\n---\nBody B\n');
    process.env.CONTENT_DIR = dir;
    const list = await getNotices('kr');
    expect(list.map((n) => n.id)).toEqual(['b', 'a']);
  });
});
