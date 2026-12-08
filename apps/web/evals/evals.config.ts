import { defineEvalConfig } from 'eve/evals'

// The free AI Gateway tier allows about 5 requests a minute per model, so run one at a time:
// `npm run eval:sue`.
export default defineEvalConfig({ maxConcurrency: 1 })
