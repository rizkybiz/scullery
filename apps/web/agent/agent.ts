import { defineAgent } from 'eve'

// Sue, the sous chef. Every default tool is off: eve would otherwise give the model a shell,
// file access and unrestricted web fetching. Sue can only do what is in agent/tools.
export default defineAgent({
  // gemini-2.5-flash-lite returned an empty answer after a tool result.
  model: 'google/gemini-3.1-flash-lite',
  defaultTools: false,
})
