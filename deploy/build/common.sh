# Shared helpers for the build Job scripts. `cygpath` exists only in Git Bash, where node.exe
# cannot open a /c/... path. Linux containers have neither cygpath nor that mismatch.

native() {
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -w "$1"
  else
    printf '%s\n' "$1"
  fi
}
