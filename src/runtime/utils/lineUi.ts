/**
 * The theme keys of `UChatTraceLine` that a component built on it takes under the same names and passes on to its header line.
 */
export const LINE_UI_KEYS = ['trigger', 'leading', 'leadingIcon', 'chevronIcon', 'label', 'suffix', 'trailingIcon', 'content', 'body', 'actions'] as const

export type LineUiKey = typeof LINE_UI_KEYS[number]

type SlotClass = (options?: { class?: any }) => string | undefined

/**
 * The `ui` a component gives its header line: for each key of the line that its own theme has, the class of its theme with the caller's.
 * A key the component uses for an element of its own is left out with `omit`.
 */
export function lineUi(ui: Partial<Record<LineUiKey, SlotClass>>, overrides?: Partial<Record<LineUiKey, any>>, omit: LineUiKey[] = []): Partial<Record<LineUiKey, string>> {
  const result: Partial<Record<LineUiKey, string>> = {}

  for (const key of LINE_UI_KEYS) {
    if (!omit.includes(key) && ui[key]) result[key] = ui[key]({ class: overrides?.[key] })
  }

  return result
}
