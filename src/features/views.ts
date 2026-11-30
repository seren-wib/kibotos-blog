'use client';
import dynamic from 'next/dynamic';
import type { WindowView } from '../windows/context';
import type { WindowKind } from '../windows/types';
import { CategoriesWindow } from './folder/CategoriesWindow';
import { GlossaryWindow } from './glossary/GlossaryWindow';
import { InfoDialog } from './info/InfoDialog';
import { LatestWindow } from './latest/LatestWindow';
import { NoticesWindow } from './notices/NoticesWindow';
import { PostsWindow } from './posts/PostsWindow';
import { PrivacyWindow } from './privacy/PrivacyWindow';
import { ProfileWindow } from './profile/ProfileWindow';
import { RssWindow } from './rss/RssWindow';
import { SearchWindow } from './search/SearchWindow';
import { ErrorDialog } from './states/ErrorDialog';

/** Body component of each client window kind, for the window manager (SDD 5.2, 5.4). */
export const views: Partial<Record<WindowKind, WindowView>> = {
  latest: LatestWindow,
  categories: CategoriesWindow,
  posts: PostsWindow,
  glossary: GlossaryWindow,
  search: SearchWindow,
  error: ErrorDialog,
  // Split out so the editor and the runners come only when the window opens (FR-100).
  playground: dynamic(() => import('./playground/PlaygroundWindow').then((m) => m.PlaygroundWindow)),
  rss: RssWindow,
  profile: ProfileWindow,
  notices: NoticesWindow,
  info: InfoDialog,
  privacy: PrivacyWindow,
};
