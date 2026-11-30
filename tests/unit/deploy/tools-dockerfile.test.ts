import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Commands exec'd by deploy/build/fetch.sh, common.sh and hold-lock.sh (SDD 4.9.2 steps 1-3).
// `cygpath` is Git Bash only. The scripts do not call kubectl.
const commands = ['bash', 'git', 'node', 'crane', 'flock', 'grep', 'sed', 'sleep'];

const scripts = ['deploy/build/fetch.sh', 'deploy/build/common.sh', 'deploy/build/hold-lock.sh'];

// Drop comments, keep shebangs, so a mention in a comment does not count as a command.
function code(file: string): string {
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => {
      const trim = line.trim();
      return trim.startsWith('#!') || !trim.startsWith('#');
    })
    .join('\n');
}

describe('tools image', () => {
  it('FR-273, FR-274, FR-275 the tools image provides git, node, crane and flock', () => {
    const digest = readFileSync('Dockerfile', 'utf8').match(/node:24-slim@sha256:[0-9a-f]+/)?.[0];
    expect(digest).toBeTruthy();

    const raw = readFileSync('deploy/tools.Dockerfile', 'utf8');
    const tools = code('deploy/tools.Dockerfile');
    expect(raw).toContain(digest);
    expect(raw).not.toContain('NEXT_PUBLIC_GA_MEASUREMENT_ID');
    expect(tools).toMatch(/apt-get install[^\n]*\bgit\b/);
    expect(tools).toMatch(/sha256sum -c/);
    expect(tools).not.toMatch(/\bkubectl\b/);

    const source = scripts.map((file) => code(file)).join('\n');
    for (const command of commands) {
      expect(source, `${command} is exec'd by the fetch scripts`).toMatch(new RegExp(`\\b${command}\\b`));
      expect(tools, `tools image checks ${command}`).toMatch(new RegExp(`command -v ${command}\\b`));
    }
  });
});
