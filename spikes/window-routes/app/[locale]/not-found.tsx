// 404 inside the shell (FR-114). Rendered inside app/[locale]/layout.tsx.
export default function NotFound() {
  return (
    <div role="alertdialog" data-testid="not-found-dialog">
      NOT-FOUND-DIALOG
    </div>
  );
}
