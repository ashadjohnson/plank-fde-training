#!/bin/bash
# PreToolUse hook for Bash. Before `gh pr create`, runs `codex review --base main`
# on the branch and blocks the command once per commit so Claude can fix the
# findings first. Running `gh pr create` again on the same commit goes through.
input=$(cat)
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")

# Only when gh pr create starts a command (at the start, after a newline,
# &&, || or ;), not when it is text inside a commit message.
nl=$'\n'
re="(^|${nl}|&&|;|\\|\\|)[[:space:]]*gh[[:space:]]+pr[[:space:]]+create"
[[ "$cmd" =~ $re ]] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
sha=$(git rev-parse HEAD 2>/dev/null) || exit 0
dir="$(git rev-parse --git-dir)/claude-review"
mkdir -p "$dir"
log="$dir/$sha.log"

# Codex reviewed this commit, or it failed and the reviewer agents were asked
# for instead: let the PR open.
[ -f "$dir/$sha.reviewed" ] || [ -f "$dir/$sha.fallback" ] && exit 0

if command -v codex >/dev/null 2>&1 && codex review --base main >"$log" 2>&1; then
  touch "$dir/$sha.reviewed"
  {
    echo "Codex reviewed $sha against main before opening the PR. Findings:"
    echo
    # The review itself follows the last line that reads "codex".
    awk '/^codex$/ { buf = ""; next } { buf = buf $0 "\n" } END { printf "%s", buf }' "$log" | tail -c 12000
    echo
    echo "Check each finding against the code. Fix the ones that hold up, run pnpm check and commit (a new commit gets a new review)."
    echo "If nothing needs changing, run gh pr create again on this commit and it will go through."
  } >&2
else
  touch "$dir/$sha.fallback"
  echo "codex review failed or is not installed (log in $log)." >&2
  echo "Run the bug-hunter, performance-reviewer and security-reviewer agents on the diff against main instead, fix what holds up, then run gh pr create again." >&2
fi
exit 2
