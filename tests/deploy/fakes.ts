// Fake commands for the build scripts (STP 1.1). Each one records its arguments and never touches a registry.
export const fakes: Record<string, string> = {
  npm: `#!/usr/bin/env bash
echo "npm $*" >> "$BIN_LOG"
if [[ "\${NPM_EXIT:-0}" != "0" && "$*" == *"run build"* ]]; then
  echo "content check failed: blog/kr/x.mdx"
  exit "$NPM_EXIT"
fi
if [[ "$*" == *"run build"* ]]; then
  mkdir -p .next/static/chunks public/data/kr public/data/en
  printf 'built\\n' > .next/static/chunks/a.js
  printf '[{},{}]\\n' > public/data/kr/posts.json
  printf '[{}]\\n' > public/data/en/posts.json
fi
exit 0
`,
  crane: `#!/usr/bin/env bash
echo "crane $*" >> "$BIN_LOG"
cmd="$1"
shift
case "$cmd" in
  digest)
    if [[ -n "\${CRANE_HAVE_TAG:-}" ]]; then exit 0; fi
    echo "MANIFEST_UNKNOWN" >&2
    exit 1
    ;;
  config)
    if [[ -n "\${CRANE_CONFIG:-}" && -f "$CRANE_CONFIG" ]]; then
      cat "$CRANE_CONFIG"
      exit 0
    fi
    echo "MANIFEST_UNKNOWN" >&2
    exit 1
    ;;
  export)
    if [[ -n "\${CRANE_LAYER_TAR:-}" && -f "$CRANE_LAYER_TAR" ]]; then
      cat "$CRANE_LAYER_TAR"
    else
      # An empty tar, so a step that exports a labelled image still extracts.
      dd if=/dev/zero bs=512 count=2 2>/dev/null
    fi
    exit 0
    ;;
  push)
    n=$(cat "\${CRANE_PUSH_COUNT:?}" 2>/dev/null || echo 0)
    n=$((n + 1))
    echo "$n" > "$CRANE_PUSH_COUNT"
    if [[ -n "\${CRANE_PUSH_FAIL_AT:-}" && "$n" == "$CRANE_PUSH_FAIL_AT" ]]; then exit 1; fi
    exit 0
    ;;
  *)
    echo "unexpected crane $cmd" >&2
    exit 1
    ;;
esac
`,
  buildctl: `#!/usr/bin/env bash
echo "buildctl $*" >> "$BIN_LOG"
if [[ "\${BUILDCTL_EXIT:-0}" != "0" ]]; then exit "$BUILDCTL_EXIT"; fi
for arg in "$@"; do
  case "$arg" in
    type=oci,dest=*) touch "\${arg#type=oci,dest=}" ;;
  esac
done
exit 0
`,
  flock: `#!/usr/bin/env bash
echo "flock $*" >> "$BIN_LOG"
while [[ -n "\${FLOCK_BLOCK:-}" && -f "$FLOCK_BLOCK" ]]; do
  /usr/bin/sleep 0.05
done
exit 0
`,
  sleep: `#!/usr/bin/env bash
echo "sleep $*" >> "$BIN_LOG"
if [[ "$1" == "10" && -n "\${SLEEP_RELEASE_AT:-}" ]]; then
  n=$(cat "\${SLEEP_COUNT:?}" 2>/dev/null || echo 0)
  n=$((n + 1))
  echo "$n" > "$SLEEP_COUNT"
  if [[ "$n" -ge "$SLEEP_RELEASE_AT" && -n "\${LOCK_ACQUIRED:-}" ]]; then
    touch "$LOCK_ACQUIRED"
  fi
fi
exit 0
`,
  kubectl: `#!/usr/bin/env bash
echo "$*" >> "$KUBECTL_LOG"
line="$*"
if [[ "$line" == *"create job"* ]]; then exit 0; fi
if [[ "$line" == *"logs"* ]]; then
  cat "\${KUBECTL_LOGS_BODY:?}"
  exit 0
fi
if [[ "$line" == *"get job"* && "$line" == *"Complete"* ]]; then
  printf '%s' "\${KUBECTL_COMPLETE:-}"
  exit 0
fi
if [[ "$line" == *"get job"* && "$line" == *"Failed"* ]]; then
  printf '%s' "\${KUBECTL_FAILED:-}"
  exit 0
fi
if [[ "$line" == *"get application"* && "$line" == *"health"* ]]; then
  printf '%s' "\${KUBECTL_HEALTH:-Progressing}"
  exit 0
fi
if [[ "$line" == *"get application"* && "$line" == *"sync"* ]]; then
  printf '%s' "\${KUBECTL_SYNC:-OutOfSync}"
  exit 0
fi
if [[ "$line" == *"get deployment"* ]]; then
  printf '%s' "\${KUBECTL_IMAGE:-}"
  exit 0
fi
echo "unexpected kubectl: $line" >&2
exit 1
`,
  date: `#!/usr/bin/env bash
if [[ "$*" == *"+%s"* ]]; then
  if [[ -n "\${DATE_TICK:-}" ]]; then
    n=$(cat "$DATE_TICK")
    echo $(( \${DATE_BASE:-1000000000} + n ))
    echo $((n + \${DATE_STEP:-1})) > "$DATE_TICK"
    exit 0
  fi
  echo "\${DATE_BASE:-1000000000}"
  exit 0
fi
echo "20261130120000"
exit 0
`,
};
