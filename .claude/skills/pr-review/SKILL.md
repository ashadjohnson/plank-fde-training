---
name: pr-review
description: Review a pull request or the current branch with three reviewers in parallel - bug-hunter, performance-reviewer and security-reviewer - then write one review that groups their findings by severity, merges duplicates and ends with a verdict. Use when the user runs /pr-review, optionally with a PR number, or asks for a multi-angle code review.
allowed-tools: Agent, Read, Grep, Bash(gh pr diff:*), Bash(gh pr view:*), Bash(git diff:*), Bash(git branch:*), Bash(git status:*)
---

# Review a pull request

The first argument, if given, is a pull request number, for example `/pr-review 12`.

## 1. Pick the diff command

- With a PR number `<n>`, the diff command is `gh pr diff <n>`.
- Without one, the diff command is `git diff main...HEAD`. That compares the current branch with where it left `main`, so uncommitted changes are not included. Tell the user if `git status` shows uncommitted changes, since the review will not see them.
- If the argument is not a number, ask for a PR number or no argument, and wait.

Run the diff command once with `--stat` appended (`gh pr diff <n> --name-only` for a PR) to check there is something to review:

- If it is empty, say there is nothing to review and stop.
- If `gh` reports it is not authenticated, tell the user to run `gh auth login` and stop.
- For a PR, run `gh pr view <n> --json headRefName -q .headRefName` and compare it with `git branch --show-current`. If they differ, tell the agents the PR is not checked out, so files on disk may not match the diff.

Do not read the full diff yourself or paste it to the agents. Each agent runs the diff command itself.

## 2. Run the three reviewers in parallel

Launch these agents in a single message so they run at the same time, using the Agent tool with these `subagent_type` values:

- `bug-hunter`
- `performance-reviewer`
- `security-reviewer`

Give each the same prompt, filling in the diff command:

> Review the changes shown by running `<diff command>`. Run that command yourself to get the diff. Review only the changed lines and the code they directly affect, and read surrounding files as needed for context. Line numbers refer to the new version of each file. [If the PR is not checked out: The PR branch is not checked out, so files on disk may differ from the diff. Trust the diff where they disagree.] Report findings in the format your instructions give.

If an agent fails or returns nothing usable, say which one in the review and continue with the other two.

## 3. Check the findings

Before using a finding, open the cited file and line, and confirm the problem is in the code as described. Drop findings that do not hold up, and list each dropped one at the end of the review with a short reason. Findings about lines the diff did not change can stay, but only when the change makes them newly reachable or worse.

## 4. Merge and group

- Merge duplicates: two findings are duplicates when they point at the same file and line, or at the same root cause in nearby lines. Keep the clearer wording and the higher severity, and tag the merged finding with every angle that raised it, for example `[bug, security]`.
- Assign each finding one severity:
  - **Critical:** exploitable security hole, data loss, or a crash or wrong result on a common path. Must fix before merge.
  - **High:** a bug or vulnerability with a realistic trigger, or a large performance regression on a hot path. Should fix before merge.
  - **Medium:** an edge-case bug, a defense-in-depth gap, or a noticeable but bounded slowdown. Fix soon.
  - **Low:** minor issues worth knowing about. Optional.
- The agents rank their own findings, but the severity scale above is the one that counts. Re-rank across agents so the groups are consistent.

## 5. Write the review

Write one review in this shape:

```
## Critical
- `path/file.ts:42` [security] What is wrong and when. **Fix:** one line.

## High
...

## Medium
...

## Low
...

Dropped: `path/file.ts:10` [performance] - reason it did not hold up.

Verdict: <one of the three below>
```

Leave out any severity group that has no findings. If no findings survive, write "No issues found" above the verdict.

End with exactly one verdict line:

- `Verdict: REQUEST CHANGES` if there is any Critical or High finding.
- `Verdict: APPROVE WITH FIXES` if the worst finding is Medium.
- `Verdict: APPROVE` if there are only Low findings or none.

Do not fix anything, post comments to the PR, or commit. The review is the output.
