import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIXTURE_DIR } from '../../unit/content/fixture';
import { npmRun, tempDir } from './run';

describe('notices build pipeline', () => {
  it('FR-204, FR-206 generate writes notices.json and shell.json notices without leaking into posts, search, feeds or sitemap', () => {
    const out = tempDir();
    const { code, output } = npmRun('generate', FIXTURE_DIR, ['--out', out]);
    expect(code, output).toBe(0);

    const krNotices = JSON.parse(readFileSync(path.join(out, 'data/kr/notices.json'), 'utf8'));
    expect(krNotices).toHaveLength(3);
    expect(krNotices[0].id).toBe('2026-12-01-maintenance');

    const shell = JSON.parse(readFileSync(path.join(out, 'data/kr/shell.json'), 'utf8'));
    expect(shell.notices).toHaveLength(3);
    expect(shell.notices[0]).toEqual({
      id: '2026-12-01-maintenance',
      title: '서버 점검 안내',
      date: '2026-12-01',
    });

    for (const file of ['data/kr/posts.json', 'data/kr/search.json', 'feed.xml', 'sitemap.xml']) {
      expect(readFileSync(path.join(out, file), 'utf8')).not.toContain('서버 점검 안내');
    }
  }, 60_000);

  it('FR-205 check:content fails with the file name on an invalid notice type', () => {
    const dir = tempDir();
    cpSync(FIXTURE_DIR, dir, { recursive: true });
    writeFileSync(
      path.join(dir, 'notices/kr/bad.mdx'),
      '---\ntitle: Bad\ndate: 2026-12-01\ntype: notice\n---\nBody\n',
    );
    const { code, output } = npmRun('check:content', dir);
    expect(code).not.toBe(0);
    expect(output).toContain('notices/kr/bad.mdx');
  }, 60_000);
});
