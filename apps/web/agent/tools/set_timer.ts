import { defineTool } from 'eve/tools'
import { z } from 'zod'

// The timer itself runs in the person's browser (it keeps counting when they change pages):
// this only says what to start, and the chat acts on the result (useSueToolResults).
export default defineTool({
  description:
    'Start a kitchen timer for the person. Give the length in seconds and a short label such as "Simmer the sauce". Step timers are in the recipe from get_recipe.',
  inputSchema: z.object({
    seconds: z.number().int().min(1).max(86400),
    label: z.string().min(1).max(60),
  }),
  async execute({ seconds, label }) {
    return { seconds, label, started: true }
  },
})
