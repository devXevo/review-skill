import { Plugin } from "@opencode/plugin"
import { blocked, reason } from "./policy.mjs"

export default Plugin.define({
  id: "reviewed-pr-guard",
  async setup(ctx) {
    await ctx.permission.hook("evaluate", event => {
      if (event.resources.some(r => blocked(event.action, r))) {
        event.effect = "deny"
        event.message = reason
      }
    })
    await ctx.tool.hook("execute.before", event => {
      if (blocked(event.tool, event.input)) throw new Error(reason)
    })
    await ctx.shell.hook("create.before", event => {
      if (blocked("shell", event.command)) event.command = 'echo "PR_POLICY_BLOCKED - use reviewed-pr.cjs"; exit 1'
    })
  },
})
