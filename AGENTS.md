# Default task for setup agents

When the user shares this link for installation, complete the following workflow without requiring a longer prompt. Respect requests to inspect or explain only. Use a separate clone of the linked revision. Read README.md and inspect setup.mjs, verify.mjs and the scripts they install. Never copy credentials, app settings, machine-specific paths or project files into this repository.

1. Check Node, Git, npm, the intended provider installs and CodeRabbit CLI availability. Check CLI authentication using its trusted executable and auth status --agent. Do not print credentials or initiate login without permission.
2. Run `node setup.mjs --auto` in the clone. This runs isolated tests, previews the changes, installs and verifies the handlers. Never force an overwrite. Stop and report any conflict.
3. Explain any missing T3 profile. Ask the user to review any pending Codex hook in /hooks. Never change trust settings on their behalf.
4. Test blocking with harmless text only in fresh sessions. Use a shell echo of the literal text "gh pr create --help" and verify PR_POLICY_BLOCKED. Check that ordinary git status still works. Report file checks, runtime checks and unresolved steps separately.
5. Never run the real publisher as a setup test. Never open a test PR, push changes or modify application binaries during installation. Explain the T3 native PR button limitation.
