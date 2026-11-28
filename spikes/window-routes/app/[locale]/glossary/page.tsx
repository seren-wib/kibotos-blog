// A window with no server content of its own. Direct entry still needs a 200 page;
// from inside the shell the same URL is reached with history.pushState only.
export default function GlossaryEntry() {
  return <div data-testid="glossary-entry">glossary entry page</div>;
}
