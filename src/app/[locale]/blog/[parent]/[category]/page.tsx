import { FolderView } from '@/features/folder/FolderView';
import { folderMetadata, folderOf, categoryStaticParams, type FolderParams } from '@/features/folder/route';
import { RouteWindow } from '@/windows/RouteWindow';

// Category address entered directly: one maximized folder window with the items in the server HTML (FR-118, FR-120).
export const dynamicParams = false;
export const generateStaticParams = categoryStaticParams;

export function generateMetadata({ params }: { params: Promise<FolderParams> }) {
  return folderMetadata(params);
}

export default async function FolderPage({ params }: { params: Promise<FolderParams> }) {
  const folder = await folderOf(params);
  return (
    <RouteWindow entry path={folder.path} title={folder.title}>
      <FolderView locale={folder.locale} node={folder.node} category={folder.category} />
    </RouteWindow>
  );
}
