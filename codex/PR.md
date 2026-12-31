## Pull requests across all projects

- Work on feature branches. Never inspect or modify main. Never modify or push directly to development.
- Wait for my explicit PR request. Use the source branch I specify and target development only. Do not merge the PR.
- When I request a PR, before opening it, fetch only the development branch from the target remote and review the intended source branch's final committed changes with CodeRabbit CLI. Compare against the merge base of HEAD and the fetched development tip using `coderabbit review --agent --committed --base-commit <merge-base-sha>`. On Windows, if needed, use %LOCALAPPDATA%\Programs\coderabbit\coderabbit.exe.
- Independently verify CodeRabbit findings against the code. Fix valid issues in the PR scope on the feature branch, run relevant tests, and commit the fixes. Do not apply unsupported suggestions.
- After fixes, rerun CodeRabbit on the complete updated PR diff. Repeat until the final committed diff has been reviewed, relevant checks pass, and no valid issues remain. A clean initial review needs no duplicate run.
- If a review cannot complete, a valid issue cannot be resolved safely, or checks remain blocked, report the blocker and wait for my decision before opening the PR. Never claim a review ran without a result.
- Report the CLI review outcome with the PR link. Skip GitHub bot requests unless I explicitly ask for one. Do not change repository settings to enable reviews.


## Mandatory Codex pull request workflow

- Load coderabbit-review for every explicit PR request. Use the existing PR rules above. The only authorized publication path is the global command below. Never open PRs through direct API, CLI, browser, integrations, other scripts or by disabling the guard.
- First verify the requested feature branch, repository, origin and final committed scope. Fetch only development, inspect the complete committed diff for secrets, and verify the repository and its npm scripts are trusted. Run all additional required project checks. Stop on failure. Push the exact feature commit to origin before publication.
- Run from the clean repository root with the requested branch, title and description. This command performs the final CodeRabbit review and opens a real GitHub PR immediately on success. Do not duplicate a clean review.

    node "$HOME/.codex/pr-guard/reviewed-pr.cjs" "feature/branch" "Title" "Description"

- Allow time for all checks and the CLI review. The command requires a GitHub origin, npm package-lock, supported checks, a complete zero-finding review covering all changed files, and unchanged source and development tips. On valid findings fix, test, commit and push the feature branch and rerun the full gate. If blocked or findings are unsupported, stop and report. Never use another publication method. Check for an existing PR before retrying an uncertain publication.
- Report completed checks, CLI findings and PR link. Never merge.
