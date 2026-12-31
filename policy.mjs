export const reason = 'PR_POLICY_BLOCKED - direct PR creation is disabled. Use the global reviewed-pr.cjs workflow in AGENTS.md.'
export function blocked(tool, args) {
  const input = typeof args === 'string' ? args : JSON.stringify(args || {})
  const name = tool.toLowerCase()
  const create = /(?:create|open|new)[_. -]*(?:a[_. -]*)?(?:(?:pull|merge)[_. -]*request|pr\b|mr\b)|(?:pull[_. -]*request|merge[_. -]*request|(?:^|[_. -])(?:pr|mr))[_. -]*(?:create|open|new)\b/i
  if (create.test(name)) return true
  if (/^(?:read|grep|glob|list|skill|question|subagent|task|todowrite|plan|websearch)$/.test(name)) return false
  if (/^(?:write|patch|edit|apply_patch)$/.test(name)) {
    return /[\\/]opencode[\\/]+(?:plugins[\\/]+reviewed-pr-guard|reviewed-pr\.cjs|opencode\.jsonc?)/i.test(input)
  }
  const text = input.replace(/['"\x60]/g,'').replace(/\\n/g,' ')
  if (/\b(?:gh|glab|hub|az)(?:\.exe)?\s+(?:[^;&|]*?\s+)?(?:(?:pr|mr)\s+(?:create|new)|pull-request\b)/i.test(text)) return true
  if (/createPullRequest|merge_request\.create|\.create_pull\s*\(|\.pulls\.create\s*\(|\bpullRequestsCreate\b/i.test(text)) return true
  if (/(?:\/pulls\b|\/merge_requests\b|\/pullrequests\b|\/pull-requests\b|\/graphql\b)/i.test(text) &&
      /(?:\bpost\b|\bmutation\b|--field|--raw-field|--input|\s-[fFd]\s|--data|\.post\(|uploadstring|body\s*[:=])/i.test(text)) return true
  return /github|gitlab|bitbucket|browser|playwright|puppeteer/i.test(name) &&
    (create.test(input) || /\/(?:compare|pull\/new)\/|pull_request_write.*create/i.test(name+' '+input))
}
