#!/bin/bash
# PreToolUse hook for Bash. Before `gh pr create`, runs `codex review --base main`
# on the branch and blocks the command once per commit so Claude can fix the
# findings first. Running `gh pr create` again on the same commit goes through.
input=$(cat)
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")
# Only when gh pr create is the command itself, not text inside a commit message.
re='(^|&&|;|\|\|)[[:space:]]*gh[[:space:]]+pr[[:space:]]+create'
[[ "$cmd" =~ $re ]] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
sha=$(git rev-parse HEAD 2>/dev/null) || exit 0
dir="$(git rev-parse --git-dir)/claude-review"
mkdir -p "$dir"
out="$dir/$sha.txt"

# Already reviewed this commit: let the PR open.
[ -f "$out" ] && exit 0

if command -v codex >/dev/null 2>&1 &&
  codex review --base main >"$out" 2>&1; then
  {
    echo "Codex reviewed $sha against main before opening the PR. Findings:"
    echo
    tail -c 12000 "$out"
    echo
    echo "Check each finding against the code. Fix the ones that hold up, run pnpm check and commit (a new commit gets a new review)."
    echo "If nothing needs changing, run gh pr create again on this commit and it will go through."
  } >&2
else
  echo "codex review failed or is not installed (output in $out)." >&2
  echo "Run the bug-hunter, performance-reviewer and security-reviewer agents on the diff against main instead, fix what holds up, then run gh pr create again." >&2
fi
exit 2
