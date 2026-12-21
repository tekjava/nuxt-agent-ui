import { inject, provide } from 'vue'
import type { InjectionKey, Ref } from 'vue'

export type TraceVariant = 'inline' | 'card'

const key: InjectionKey<Ref<TraceVariant | undefined>> = Symbol('nuxt-agent-ui.trace-variant')

/**
 * The `variant` a `UChatTrace` gives the lines in it. A line reads it when it has no `variant` of its own.
 */
export function injectTraceVariant() {
  return inject(key, undefined)
}

export function provideTraceVariant(variant: Ref<TraceVariant | undefined>) {
  provide(key, variant)
}

const nestedKey: InjectionKey<boolean> = Symbol('nuxt-agent-ui.trace-nested')

/**
 * Whether a line or a list sits in the body of a line with no list in between, which is when it is indented under the text of that line.
 */
export function injectTraceNested() {
  return inject(nestedKey, false)
}

export function provideTraceNested(nested: boolean) {
  provide(nestedKey, nested)
}
