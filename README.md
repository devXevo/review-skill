# CodeRabbit review guard in Blood

One native Blood executable handles installation, policy decisions, Codex and T3 hook responses, validation, and GitHub publication. OpenCode v2 registers its hooks through [a small TypeScript adapter](opencode/index.ts) that passes tool inputs to the same executable. No JavaScript runtime is needed by the native guard. npm is used as a command shortcut and to run checks in npm projects.

## Install on Windows x64

Use [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) with Clang 16+, lld-link, the Windows SDK and MSVC Build Tools. Blood's Windows support is experimental. The regex package is pinned in [package.lock](guard/package.lock). Use a trusted checkout and initialize your T3 Antigravity profile before setup if needed.

For a new default profile with Node.js 22+ and npm installed, run from the repository root in PowerShell.

```powershell
npm run setup
```

The command tests and builds the program before installing it. To inspect planned changes first or to skip npm entirely, use the commands below. Stop on any nonzero exit.

```powershell
Set-Location guard
blood pkg fetch
blood check
blood lint
blood test --engine native
blood build -o review-guard.exe
Set-Location ..
.\guard\review-guard.exe preview
.\guard\review-guard.exe setup
.\guard\review-guard.exe check
```

Run setup and check from the clone root. Setup copies the executable to `~/.review-skill`, installs the skill in Codex and OpenCode, adds provider rules, and merges JSON hook settings. It verifies a repeat install would change nothing and exercises each native protocol. It does not sign in, push commits or open PRs. The host integration tests in `tests/providers.ps1` run separately in a temporary profile.

**Existing JavaScript installation:** Setup stops on conflicting rules or scripts. Preserve your existing files and their customizations before migrating. Remove only the old review-skill sections of Codex and OpenCode AGENTS.md, the old Codex pre-tool.mjs registration, and the old T3 t3-pr-review entry. Move the old reviewed-pr-guard plugin directory outside the active plugins folder. Keep the original publisher available until the native replacement is verified. Run preview and resolve any remaining conflicts before installing. Do not use both guards simultaneously.

## Verify activation

- Codex uses global hook settings and command rules. Review the new executable path in `/hooks` and trust it personally. A changed hook can require renewed trust.
- OpenCode v2 loads the adapter from its global plugins directory. The adapter requires an installed executable and rejects unavailable or invalid decisions.
- T3 Code uses the Codex and OpenCode provider homes. The installer registers native Antigravity hooks in each existing default T3 profile. Re-run setup after creating a new profile. T3 may limit background text generation when hooks are enabled.

Start fresh sessions. Confirm ordinary reads work and use a harmless policy probe without opening a PR. Expect `PR_POLICY_BLOCKED`. A passing executable test alone does not prove that an agent loaded the hook. Use agent chat for PRs. T3's native PR button, custom runtimes, arbitrary scripts and other API clients may bypass local controls. Local guards can also flag harmless quoted examples.

## Publication

Use only on an explicit PR request, after auditing the diff for secrets, trusting the project scripts and running any additional required project checks. Install Git, curl, a GitHub HTTPS credential helper with pull request access, and the authenticated CodeRabbit CLI in its standard user directory. The publisher expects a clean feature branch already pushed to GitHub origin. It targets development and never merges.

The publish subcommand creates a real PR immediately on success. See [the publication rules](codex/PR.md). Supported projects have a package-lock.json and at least one of lint, typecheck, type-check, type:check, check, test, test:ci, test:integration, test:e2e or build. All present checks must pass. The CLI sends the committed diff to CodeRabbit. The guard requires every changed file to be reviewed with zero findings and verifies remote revisions again before posting. Check for existing PRs before retrying an uncertain result. CI checks triggered by PR creation run afterward.

## Backups and removal

Setup prints the backup path for each changed existing file under `~/.review-skill-backups`. Retain that output. Remove only the review guard registrations and added instruction sections, preserving later edits. Remove the OpenCode adapter, Codex command rules and installed executable only after removing their references. Keep any shared skills that other workflows use. Restart the clients.
