import './states.css';

/**
 * "Could not load" and a retry button, for windows that fetch data files or a server-rendered
 * body (SDD 4.1.2, 7.12.3). `inline` gives only the text and the button, for a table row or a
 * note line the window already draws; otherwise it fills the window body.
 */
export function FetchError({
  message,
  retry,
  onRetry,
  inline = false,
}: {
  message: string;
  retry: string;
  onRetry?: () => void;
  inline?: boolean;
}) {
  if (inline)
    return (
      <>
        {message}{' '}
        <button type="button" className="list-button" onClick={onRetry}>
          {retry}
        </button>
      </>
    );
  return (
    <div className="fetch-error" data-fetch-error role="alert">
      <p>{message}</p>
      <button type="button" className="state-button" onClick={onRetry}>
        {retry}
      </button>
    </div>
  );
}
