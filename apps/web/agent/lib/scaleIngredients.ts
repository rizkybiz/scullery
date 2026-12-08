// Scaling a recipe's ingredient amounts to a new number of servings. Plain arithmetic, so the
// model never does the sums.

type Amounts = {
  quantity_min: number | null
  quantity_max: number | null
  unit_code: string | null
  name: string
  preparation: string | null
  note: string | null
  raw_text: string
}

const FRACTIONS: [number, string][] = [
  [1 / 8, '1/8'],
  [1 / 4, '1/4'],
  [1 / 3, '1/3'],
  [1 / 2, '1/2'],
  [2 / 3, '2/3'],
  [3 / 4, '3/4'],
]

// 1.5 -> "1 1/2", 0.333 -> "1/3", 2.04 -> "2", 12.6 -> "12.6"
export function formatAmount(value: number): string {
  const whole = Math.floor(value)
  const part = value - whole
  if (part < 0.02) return String(whole)
  if (part > 0.98) return String(whole + 1)
  const near = FRACTIONS.find(([fraction]) => Math.abs(part - fraction) < 0.02)
  if (near) return whole ? `${whole} ${near[1]}` : near[1]
  return String(Math.round(value * 10) / 10)
}

// One ingredient line at `factor` times its saved amount. A line with no amount ("salt, to
// taste") is returned as saved.
export function scaleLine(ingredient: Amounts, factor: number): string {
  const { quantity_min: min, quantity_max: max } = ingredient
  if (min === null) return ingredient.raw_text
  const amount =
    max === null
      ? formatAmount(min * factor)
      : `${formatAmount(min * factor)}-${formatAmount(max * factor)}`
  const main = [amount, ingredient.unit_code, ingredient.name].filter(Boolean).join(' ')
  return (
    [main, ingredient.preparation].filter(Boolean).join(', ') +
    (ingredient.note ? ` (${ingredient.note})` : '')
  )
}
