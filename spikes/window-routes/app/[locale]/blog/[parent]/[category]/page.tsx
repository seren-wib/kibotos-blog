import { FolderView } from '../../../../../components/FolderView';
import { listCategories, type CategoryRef } from '../../../../../lib/content';

export function generateStaticParams() {
  return listCategories();
}
export const dynamicParams = false;

export default async function FolderPage({ params }: { params: Promise<CategoryRef> }) {
  return <FolderView cat={await params} testId="folder-full" />;
}
