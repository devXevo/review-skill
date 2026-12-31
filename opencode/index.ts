import { Plugin } from "@opencode/plugin"
import { spawnSync } from "node:child_process"
import { homedir } from "node:os"
import { join } from "node:path"

const executable = join(homedir(), ".review-skill", process.platform === "win32" ? "review-guard.exe" : "review-guard")
const reason = "PR_POLICY_BLOCKED - use the reviewed publication command in AGENTS.md."

// The OpenCode v2 API requires a JS/TS entry point. All decisions run in Blood.
function blocked(tool: string, input: unknown): boolean {
  const result = spawnSync(executable, ["opencode"], {
    input: JSON.stringify({ tool, input: input ?? {} }),
    encoding: "utf8",
    windowsHide: true,
    timeout: 10000,
  })
  if (result.status !== 0 || !["allow", "deny"].includes(result.stdout?.trim())) {
    throw new Error("PR guard unavailable. Check the review-guard installation.")
  }
  return result.stdout.trim() === "deny"
}

export default Plugin.define({
  id: "reviewed-pr-guard",
  async setup(ctx) {
    await ctx.permission.hook("evaluate", event => {
      if (event.resources.some(resource => blocked(event.action, resource))) {
        event.effect = "deny"
        event.message = reason
      }
    })
    await ctx.tool.hook("execute.before", event => {
      if (blocked(event.tool, event.input)) throw new Error(reason)
    })
    await ctx.shell.hook("create.before", event => {
      if (blocked("shell", event.command)) event.command = 'echo "PR_POLICY_BLOCKED"; exit 1'
    })
  },
})
