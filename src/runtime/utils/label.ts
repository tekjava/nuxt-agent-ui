/**
 * Fills the `{name}` placeholders of a label in one pass, as the `translate` of Nuxt UI's locale does:
 * a value is inserted as it is, and a placeholder without a value is left in place.
 */
export function fillLabel(label: string, values: Record<string, string | number | undefined>) {
  return label.replace(/\{(\w+)\}/g, (match, key: string) => `${values[key] ?? match}`)
}
