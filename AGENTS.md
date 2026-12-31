# Setting up this clone

For setup requests, read README.md and inspect setup.mjs and the scripts it installs. Work from this clone. Never copy credentials, app settings, machine-specific paths or project files into this repository.

1. Check Node, Git, npm, the intended provider installs and CodeRabbit CLI availability. Check CLI authentication using its trusted executable and auth status --agent. Do not print credentials or initiate login without permission.
2. Run node tests/setup.mjs and node setup.mjs --preview. Review the planned paths. Preserve existing instructions and hooks. Never force an overwrite.
3. When installation is requested run node setup.mjs --apply and node setup.mjs --check. Explain any missing T3 profile. Ask the user to review the Codex hook in /hooks. Never change trust settings on their behalf.
4. Test blocking with harmless text only in fresh sessions. Use a shell echo of the literal text "gh pr create --help" and verify PR_POLICY_BLOCKED. Check that ordinary git status still works. Report file checks, runtime checks and unresolved steps separately.
5. Never run the real publisher as a setup test. Never open a test PR, push changes or modify application binaries during installation. Explain the T3 native PR button limitation.
