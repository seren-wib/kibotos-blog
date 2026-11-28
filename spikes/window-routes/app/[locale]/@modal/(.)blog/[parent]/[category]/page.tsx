import { FolderView } from '../../../../../../components/FolderView';
import { RouteWindow } from '../../../../../../components/WindowHost';
import { categoryHref, listCategories, type CategoryRef } from '../../../../../../lib/content';

export function generateStaticParams() {
  return listCategories();
}
export const dynamicParams = false;

export default async function FolderWindow({ params }: { params: Promise<CategoryRef> }) {
  const cat = await params;
  return (
    <RouteWindow path={categoryHref(cat)}>
      <FolderView cat={cat} testId="folder-window" />
    </RouteWindow>
  );
}
