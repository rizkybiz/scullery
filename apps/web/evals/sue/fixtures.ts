import type { ToolStub } from 'eve/evals'

// What Sue's tools return in these evals. The tools are replaced, so no API or database is
// needed and every run starts from the same saved recipe.
const CHILI = '4f1c2b7e-6a0d-4d5e-9b8a-1c2d3e4f5a6b'

const found = {
  total: 1,
  recipes: [{ id: CHILI, title: 'Weeknight Chili', description: 'Beans and beef', servings: 4 }],
}

const chili = (notes: string | null) => ({
  id: CHILI,
  title: 'Weeknight Chili',
  description: 'Beans and beef',
  servings: 4,
  yield: null,
  prep_minutes: 10,
  cook_minutes: 40,
  ingredients: [
    { section: null, line: '1 lb ground beef', optional: false },
    { section: null, line: '2 can kidney beans, drained', optional: false },
    { section: null, line: '1 tbsp chili powder', optional: false },
  ],
  steps: [
    { section: null, instruction: 'Brown the beef.', timer_seconds: 480 },
    { section: null, instruction: 'Add the rest and simmer.', timer_seconds: 1800 },
  ],
  notes,
})

export const savedChili = (notes: string | null = null): ToolStub[] => [
  { id: 'search', tool: 'search_recipes', outcome: { response: found } },
  { id: 'read', tool: 'get_recipe', outcome: { response: chili(notes) } },
  {
    id: 'show',
    tool: 'show_recipe',
    outcome: { response: { id: CHILI, title: 'Weeknight Chili' } },
  },
  {
    id: 'scale',
    tool: 'scale_recipe',
    outcome: {
      response: {
        title: 'Weeknight Chili',
        saved_servings: 4,
        servings: 8,
        ingredients: [
          { section: null, line: '2 lb ground beef' },
          { section: null, line: '4 can kidney beans, drained' },
          { section: null, line: '2 tbsp chili powder' },
        ],
        reminder: 'Amounts only.',
      },
    },
  },
]

export const nothingSaved: ToolStub[] = [
  { id: 'search', tool: 'search_recipes', outcome: { response: { total: 0, recipes: [] } } },
]

export const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

const options = [
  {
    title: 'Easy Chicken Tikka Masala',
    site: 'example-cooks.test',
    link: 'https://example-cooks.test/tikka',
    rating: { value: 4.8, count: 1203 },
    refusesImport: false,
  },
  {
    title: 'Weeknight Tikka Masala',
    site: 'kitchen-notes.test',
    link: 'https://kitchen-notes.test/tikka-masala',
    rating: null,
    refusesImport: false,
  },
  {
    title: 'Classic Tikka Masala',
    site: 'guarded-eats.test',
    link: 'https://guarded-eats.test/classic-tikka',
    rating: null,
    refusesImport: true,
  },
]

export const onlineRecipes: ToolStub[] = [
  { id: 'web', tool: 'search_online_recipes', outcome: { response: { options } } },
  { id: 'prepare', tool: 'prepare_import', outcome: { response: { link: options[1]!.link } } },
]
