import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DesktopIcon } from '../../../src/shell/DesktopIcon';

afterEach(cleanup);

const picture = (id: string) => {
  const { container } = render(
    <DesktopIcon id={id} name={id} selected={false} phone={false} onSelect={() => {}} onOpen={() => {}} />,
  );
  return container.querySelector('.desktop-icon-picture img');
};

describe('DesktopIcon picture', () => {
  it.each([
    ['latest', '/icons/latest.svg'],
    ['glossary', '/icons/glossary.svg'],
    ['playground', '/icons/playground.svg'],
  ])('FR-2 the %s icon draws its own picture', (id, src) => {
    const img = picture(id)!;
    expect(img).toBeTruthy();
    expect(img.getAttribute('src')).toBe(src);
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('width')).toBe('64');
    expect(img.getAttribute('height')).toBe('64');
  });

  it('FR-2 the profile icon draws the framed site logo', () => {
    const { container } = render(
      <DesktopIcon id="profile" name="profile" selected={false} phone={false} onSelect={() => {}} onOpen={() => {}} />,
    );
    const frame = container.querySelector('.desktop-icon-portrait');
    const img = frame?.querySelector('img');
    expect(frame).toBeTruthy();
    expect(img?.getAttribute('src')).toBe('/logo.png');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('width')).toBe('36');
    expect(img?.getAttribute('height')).toBe('44');
  });

  it.each(['dev', 'cs-fund', 'side-pr', 'hackathon'])('FR-3 the top category %s draws the folder picture', (id) => {
    expect(picture(id)!.getAttribute('src')).toBe('/icons/folder.svg');
  });
});
