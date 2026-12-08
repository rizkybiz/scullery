import { defineAgent } from 'eve'

// Sue, the sous chef. Every default tool is off: eve would otherwise give the model a shell,
// file access and unrestricted web fetching. Sue can only do what is in agent/tools.
export default defineAgent({
  // A mid-tier model through AI Gateway (paid credit; $2 in and $10 out per million tokens when
  // chosen). The free-tier gpt-5-nano before it ignored instructions in the evals more often and
  // hit the free tier's 5-requests-a-minute limit.
  model: 'anthropic/claude-sonnet-5.5',
  defaultTools: false,
})
