# CodeRabbit review guard

Install the same PR workflow for Codex, OpenCode v2 and T3 Code on another laptop. The installer runs locally using Node.js built-ins. It does not install software, transfer logins, change GitHub settings, push commits or open PRs.

## One-step setup for agents

If your task is to set up this repository, follow [AGENTS.md](AGENTS.md). Clone the linked revision in its own directory, review the installer and run this command from the clone.

```sh
node setup.mjs --auto
```

This tests the installer in a temporary home, previews and applies the global configuration, checks that a second run would change nothing and probes the installed handlers. It never runs a real publication. Missing T3 profiles are reported separately. A passing handler test does not establish that a client loaded the hook.

You can share this repository link with an agent. If it needs an explicit action, send **Install and verify this** with the link. Opening the page or cloning alone does not run code.

## Setup

Use Node.js 22 or newer, Git, npm and the authenticated CodeRabbit CLI. Use a trusted Git credential helper for GitHub HTTPS with permission to create pull requests. The publisher expects CodeRabbit at `%LOCALAPPDATA%\Programs\coderabbit\coderabbit.exe` on Windows or `~/.local/bin/coderabbit` on Unix. Windows PowerShell is tested. Unix support is unverified.

Initialize your T3 Antigravity profile first if you use it. To run individual steps instead of automatic setup, use these commands in the clone.

```sh
node tests/setup.mjs
node setup.mjs --preview
node setup.mjs --apply
node setup.mjs --check
```

Preview is the default. The installer targets standard home directories, appends PR instructions, merges JSON hooks and backs up modified files under `~/.review-skill-backups/<timestamp>`. It stops on conflicting scripts, nonstandard home overrides or linked paths. Compare conflicts manually. No dependencies or Git repository setup are needed for the tests.

**Activate Codex** by opening a fresh Codex CLI, running `/hooks` and reviewing the `Checking PR policy` entry. Trust it only after checking its command and files. A changed hook may require renewed trust. Restart OpenCode and T3 Code and start fresh threads. The file check alone does not verify trust or runtime activation.

## Coverage

- Codex uses `~/.codex/AGENTS.md`, a PreToolUse hook, command rules, the skill and the publisher in `~/.codex/pr-guard`.
- OpenCode v2 uses `~/.config/opencode/AGENTS.md`, its own skill and publisher, and the server plugin in `plugins/reviewed-pr-guard`.
- T3 Code uses those providers' default homes. Each existing Antigravity profile under `~/.t3/userdata/providers/antigravity` gets session instructions and a tool hook referencing the Codex files. Rerun setup after adding a profile. Antigravity hooks can affect background text generation.
- **Use agent chat for PRs.** T3's native Create PR button uses a separate API path. Other providers, remote hosts, arbitrary scripts and browser actions can bypass local hooks. These guards are not server-side enforcement. Command matching can also block harmless quoted examples.

## What happens on a PR request

The agent must inspect the scope for secrets, check project trust, run additional required checks and push the requested feature commit to GitHub origin. The publisher runs from a clean repository root. It requires an npm package-lock and at least one supported script. It runs each available lint, typecheck, type-check, type:check, check, test, test:ci, test:integration, test:e2e and build script. Only run trusted projects. These scripts execute with your permissions.

The publisher fetches development, computes the merge base, runs the CodeRabbit CLI on the full committed diff and requires completed coverage of every changed file with zero findings. CodeRabbit receives the diff. A blocked review or failed check stops publication. After valid fixes, commit and push again and rerun the gate. The publisher checks source and target tips and immediately opens a real GitHub PR targeting development on success. It never merges. GitHub checks triggered after opening a PR are outside this gate.

## Removal

Use the installation output and backups. Remove only the added PR sections, the Codex PR hook and rule file, OpenCode guard plugin, and T3's `t3-pr-review` entries. Remove newly installed scripts and skills only if no other workflows rely on them. Preserve later edits and restart the clients.
