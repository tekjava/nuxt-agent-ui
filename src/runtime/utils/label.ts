/**
 * Fills the `{name}` placeholders of a label in one pass, as the `translate` of Nuxt UI's locale does:
 * a value is inserted as it is, and a placeholder without a value is left in place.
 *
 * A label that counts something can hold two forms, `'singular | plural'`.
 * When `count` is given, the first form is used for a count of `1` and the second otherwise.
 * A label with one form is used for every count.
 *
 * Two forms and no more. The separator is the one vue-i18n uses, the rule is not: vue-i18n reads
 * three forms as none, one and many, and here a third form is never used.
 */
export function fillLabel(label: string, values: Record<string, string | number | undefined>, count?: number) {
  let form = label

  if (count !== undefined) {
    const forms = label.split(' | ')

    form = (count === 1 ? forms[0] : forms[1] ?? forms[0])!
  }

  return form.replace(/\{(\w+)\}/g, (match, key: string) => `${values[key] ?? match}`)
}
