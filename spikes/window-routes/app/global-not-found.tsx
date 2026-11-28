import type { Metadata } from 'next';

// URLs outside /kr/ and /en/ that proxy.ts does not redirect (paths with a dot, e.g. /foo.php).
// Rendered without any layout, so it carries its own <html>.
export const metadata: Metadata = { title: '404' };

export default function GlobalNotFound() {
  return (
    <html lang="ko">
      <body>
        <header>shell top bar (global)</header>
        <div role="alertdialog" data-testid="not-found-dialog">
          NOT-FOUND-DIALOG <a href="/kr/">kibotos.dev</a>
        </div>
      </body>
    </html>
  );
}
