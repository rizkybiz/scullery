import { defineAgent } from 'eve'

// Sue, the sous chef. Every default tool is off: eve would otherwise give the model a shell,
// file access and unrestricted web fetching. Sue can only do what is in agent/tools.
export default defineAgent({
  // Allowed on the AI Gateway free tier. gemini-2.5-flash-lite returned an empty answer after a
  // tool result, and gemini-3.1-flash-lite needs paid credit.
  model: 'openai/gpt-5-nano',
  reasoning: 'low',
  defaultTools: false,
})
