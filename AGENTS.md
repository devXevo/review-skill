# Setting up review-skill

For an installation request, use a separate clone of the linked revision. Read README.md, the Blood sources under guard/, and the OpenCode adapter before making changes. Do not install anything if the user only asked for inspection or repository changes.

1. Check Blood 0.0.28, Clang, Git, curl, npm and the trusted CodeRabbit CLI. Check CodeRabbit authentication without printing credentials. Do not initiate login or change hook trust.
2. On Windows, run `npm run setup` from the clone after checking the destinations and resolving any legacy configuration conflicts. This runs Blood checks, builds the native executable, installs it and probes the three protocols. Do not overwrite customized guards. If the user requests a preview, build and run `.\guard\review-guard.exe preview` instead.
3. Run `.\guard\review-guard.exe check`. Report missing T3 profiles. Ask the user to review any pending hook in Codex /hooks. Restart provider sessions. Verify harmless reads and blocked operations separately in each available runtime.
4. Distinguish local tests from live provider activation. Never open a PR, push changes, transfer credentials, or modify application binaries during setup. Never run the real publisher as a setup test. T3's native PR button is outside agent hook enforcement.
