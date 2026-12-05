import { defineAgent } from 'eve'

// Sue, the sous chef. Every default tool is off: eve would otherwise give the model a shell,
// file access and unrestricted web fetching. Sue can only do what is in agent/tools.
export default defineAgent({
  model: 'google/gemini-2.5-flash-lite',
  defaultTools: false,
})
