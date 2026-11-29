import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async () => (await import('../features/nav')).navigationMock());

import { CategoriesWindow } from '../../../src/features/folder/CategoriesWindow';
import { FolderItems, type FolderItem } from '../../../src/features/folder/FolderItems';
import { FolderToolbar } from '../../../src/features/folder/FolderToolbar';
import { getDictionary } from '../../../src/i18n';
import { media, nav, probe, setup, stubMedia } from '../features/harness';

const kr = getDictionary('kr');
const LONG = '아주 긴 제목이 한 줄을 넘어가면 말줄임으로 잘리고 마우스를 올리면 전체 제목이 보여야 하는 글';

const folders: FolderItem[] = [
  { id: 'git', kind: 'folder', name: 'Git', sub: kr.count.posts(2), href: '/kr/blog/dev/git/' },
  { id: 'linux', kind: 'folder', name: 'linux', sub: kr.count.posts(1), href: '/kr/blog/dev/linux/' },
];
const files: FolderItem[] = [
  { id: 'git-basics', kind: 'post', name: 'Git 기초', href: '/kr/blog/dev/git/git-basics/' },
  { id: 'long', kind: 'post', name: LONG, href: '/kr/blog/dev/git/long/' },
];

beforeEach(() => {
  stubMedia();
  nav.router.push.mockReset();
});
afterEach(cleanup);

const items = () => screen.getAllByRole('link');
const selected = () => items().filter((a) => a.dataset.selected === 'true');
const ids = () => probe.state.windows.map((w) => w.id);
const folderWindow = () => probe.state.windows.find((w) => w.id === 'folder:dev');

describe('CategoriesWindow', () => {
  it('FR-48 shows the 4 top categories as folders named as in the tree, with post counts', () => {
    setup(<CategoriesWindow />);
    expect(items().map((a) => a.querySelector('[data-name]')!.textContent)).toEqual(['개발', 'CS 기초', '프로젝트', 'notes']);
    expect(items()[0].getAttribute('href')).toBe('/kr/blog/dev/');
    expect(items()[0].textContent).toContain(kr.count.posts(3));
  });

  it('FR-48, FR-154 the up button is disabled', () => {
    setup(<CategoriesWindow />);
    expect((screen.getByRole('button', { name: kr.folder.up }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('FR-48 a double click on a folder opens its folder window', () => {
    setup(<CategoriesWindow />);
    fireEvent.doubleClick(items()[0]);
    expect(ids()).toContain('folder:dev');
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/');
  });
});

describe('FolderItems', () => {
  it('FR-52 one click selects only that item and does not open it', () => {
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    fireEvent.click(items()[0]);
    expect(selected()).toEqual([items()[0]]);
    fireEvent.click(items()[1]);
    expect(selected()).toEqual([items()[1]]);
    expect(ids().filter((id) => id.startsWith('post:'))).toEqual([]);
  });

  it('FR-53 a click on the empty area clears the selection', () => {
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    fireEvent.click(items()[0]);
    fireEvent.click(screen.getByRole('group', { name: kr.folder.items }));
    expect(selected()).toEqual([]);
  });

  it('FR-54 a double click on a folder moves the same window into it', () => {
    setup(<FolderItems items={folders} windowId="folder:dev" empty={kr.folder.empty} />);
    probe.dispatch({ type: 'open', id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/', title: '개발' });
    fireEvent.doubleClick(items()[0]);
    expect(folderWindow()).toMatchObject({ path: '/kr/blog/dev/git/', title: 'Git' });
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/git/');
  });

  it('FR-155 a double click on a post opens its post window', () => {
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    fireEvent.doubleClick(items()[0]);
    expect(ids()).toContain('post:/kr/blog/dev/git/git-basics/');
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/git/git-basics/');
  });

  it('FR-55 one tap opens the item at phone width', () => {
    media.phone = true;
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    fireEvent.click(items()[0]);
    expect(ids()).toContain('post:/kr/blog/dev/git/git-basics/');
  });

  it('FR-56, FR-156 a post title keeps one line and carries the full title as title', () => {
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    const name = items()[1].querySelector('[data-name]')!;
    expect(name.classList).toContain('folder-item-name');
    expect(items()[1].getAttribute('title')).toBe(LONG);
  });

  it('FR-120 every item is a link with the address', () => {
    setup(<FolderItems items={files} windowId="folder:dev" empty={kr.folder.empty} />);
    expect(items().map((a) => a.getAttribute('href'))).toEqual(files.map((f) => f.href));
  });

  it('FR-118 an empty folder says it is empty', () => {
    setup(<FolderItems items={[]} windowId="folder:cs-fundamentals" empty={kr.folder.empty} />);
    expect(screen.getByText(kr.folder.empty)).toBeTruthy();
  });
});

describe('FolderToolbar', () => {
  it('FR-51 shows the path as top category > category', () => {
    setup(<FolderToolbar crumbs={['개발', 'Git']} up={{ href: '/kr/blog/dev/', title: '개발' }} windowId="folder:dev" />);
    expect(screen.getByRole('navigation', { name: kr.folder.path }).textContent).toBe('개발>Git');
  });

  it('FR-154 up moves the window from the category to its top category', () => {
    setup(<FolderToolbar crumbs={['개발', 'Git']} up={{ href: '/kr/blog/dev/', title: '개발' }} windowId="folder:dev" />);
    probe.dispatch({ type: 'open', id: 'folder:dev', kind: 'folder', path: '/kr/blog/dev/git/', title: 'Git' });
    fireEvent.click(screen.getByRole('button', { name: kr.folder.up }));
    expect(folderWindow()).toMatchObject({ path: '/kr/blog/dev/', title: '개발' });
    expect(nav.router.push).toHaveBeenCalledWith('/kr/blog/dev/');
  });

  it('FR-154 up is disabled at a top category', () => {
    setup(<FolderToolbar crumbs={['개발']} up={null} windowId="folder:dev" />);
    expect((screen.getByRole('button', { name: kr.folder.up }) as HTMLButtonElement).disabled).toBe(true);
  });
});
