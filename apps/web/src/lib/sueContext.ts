// What to tell Sue about the page the person is looking at, so "scale this recipe" means the
// recipe on screen. It goes with each message as turn-only context (it is not kept in the
// conversation), and her tools check the id like any other.
const RECIPE_PAGE =
  /^\/recipes\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\/|$)/i

export function pageContext(pathname: string, openTitles: ReadonlyMap<string, string>): string[] {
  const id = RECIPE_PAGE.exec(pathname)?.[1]?.toLowerCase()
  if (id) {
    const title = openTitles.get(id)
    const name = title ? `"${title.slice(0, 100)}", id ${id}` : `id ${id}`
    return [
      `The person is looking at the page of their saved recipe ${name}. "This recipe", "it" or "here" mean that recipe: use that id and do not search for it.`,
    ]
  }
  if (pathname === '/recipes/new') return ['The person is on the new recipe page.']
  return []
}
