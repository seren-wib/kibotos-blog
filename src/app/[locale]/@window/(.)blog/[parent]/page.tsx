import { FolderView } from '@/features/folder/FolderView';
import { folderOf, parentStaticParams, type FolderParams } from '@/features/folder/route';
import { RouteWindow } from '@/windows/RouteWindow';

// Top category folder opened inside the shell (intercepting route): hands the body to the window manager (FR-54, FR-154).
export const dynamicParams = false;
export const generateStaticParams = parentStaticParams;

export default async function InterceptedFolderPage({ params }: { params: Promise<FolderParams> }) {
  const folder = await folderOf(params);
  return (
    <RouteWindow path={folder.path} title={folder.title}>
      <FolderView locale={folder.locale} node={folder.node} category={folder.category} />
    </RouteWindow>
  );
}
