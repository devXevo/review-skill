## Pull requests across all projects

- Work on feature branches. Never inspect or modify main. Never modify or push directly to development.
- Wait for my explicit PR request. Use the source branch I specify and target development only. Do not merge the PR.
- When I request a PR, before opening it, fetch only the development branch from the target remote and review the intended source branch's final committed changes with CodeRabbit CLI. Compare against the merge base of HEAD and the fetched development tip using `coderabbit review --agent --committed --base-commit <merge-base-sha>`. On Windows, if needed, use %LOCALAPPDATA%\Programs\coderabbit\coderabbit.exe.
- Independently verify CodeRabbit findings against the code. Fix valid issues in the PR scope on the feature branch, run relevant tests, and commit the fixes. Do not apply unsupported suggestions.
- After fixes, rerun CodeRabbit on the complete updated PR diff. Repeat until the final committed diff has been reviewed, relevant checks pass, and no valid issues remain. A clean initial review needs no duplicate run.
- If a review cannot complete, a valid issue cannot be resolved safely, or checks remain blocked, report the blocker and wait for my decision before opening the PR. Never claim a review ran without a result.
- Report the CLI review outcome with the PR link. Skip GitHub bot requests unless I explicitly ask for one. Do not change repository settings to enable reviews.
- Load the `coderabbit-review` skill for the pre-PR CLI review.

## Mandatory OpenCode PR publication

Only after an explicit PR request, use the global review-guard publish command below as the sole publication path. Never bypass the guard via direct API, integrations, web UI, shell, other scripts, or configuration changes. Do not alter the guard. Load coderabbit-review, verify the repository, requested branch, remote, intended diff and absence of secrets, and ensure the project and its npm scripts are trusted. Run any additional project-required checks and stop on any failure. Push the intended feature commit to origin, then use PowerShell from the repository root with the actual requested branch, title and description. Allow enough time for the review.

    & "$HOME/.review-skill/review-guard.exe" publish "feature/branch" "Title" "Description"

This command performs the required final CodeRabbit review itself. Do not run a duplicate review. It runs supported npm checks and publishes immediately only after a clean completed review of all changed files and branch verification. It requires a clean tree, supported checks and GitHub origin. Any failure, missing coverage or unsupported repository blocks publication. Report blockers, never fall back to another creation path. For valid findings fix, test, commit and push the feature branch, then rerun this same gate. For unsupported findings stop and report. If a network error leaves publication uncertain, check existing PRs before retrying. Report the link, checks and review outcome. Never merge.
