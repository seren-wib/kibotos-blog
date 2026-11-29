// Spike worker for SDD 3.3. Passes every request through and replaces only the
// statuses that mean "no node answered" with a 503 maintenance page.
const UNREACHABLE = new Set([502, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]);

const PAGE = `<!doctype html><html lang="ko"><meta charset="utf-8">
<title>서버 점검 중이에요</title>
<h1>서버 점검 중이에요</h1>
<p>잠시 뒤 다시 와 주세요.</p>
<button onclick="location.reload()">다시 시도</button></html>`;

export default {
  async fetch(request, env, ctx) {
    ctx.passThroughOnException();
    const url = new URL(request.url);
    // Check 5: a throw must fall through to the origin response.
    if (url.searchParams.has("spike-throw")) throw new Error("spike throw");
    const started = Date.now();
    const response = await fetch(request);
    if (!UNREACHABLE.has(response.status)) return response;
    return new Response(PAGE, {
      status: 503,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "retry-after": "60",
        "cache-control": "no-store",
        "x-spike-origin-status": String(response.status),
        "x-spike-subrequest-ms": String(Date.now() - started),
      },
    });
  },
};
