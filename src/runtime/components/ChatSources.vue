<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps, LinkProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-sources'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatSources = ComponentConfig<typeof theme, AppConfig, 'chatSources'>

export interface ChatSource {
  /**
   * The address of the source. A source without one, or with one that is not `http:` or `https:`, is not a link.
   */
  url?: string
  /**
   * The text of the source. Falls back to the hostname of `url`.
   */
  title?: string
  /**
   * The suffix text displayed after the title.
   */
  suffix?: string
  /**
   * The icon displayed before the title.
   * @IconifyIcon
   */
  icon?: IconProps['name']
}

export interface ChatSourcesProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'externalIcon' | 'externalLabel'> {
  /**
   * The sources of the reply. The names are those of a `source-url` part of the AI SDK.
   * A `url` that appears more than once is displayed once.
   */
  sources?: ChatSource[]
  /**
   * The text content to display. Replaces the text built from `label`.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The text of the line. `{count}` is replaced. Holds a singular and a plural form, separated by ` | `.
   * @defaultValue 'Used {count} source | Used {count} sources'
   */
  label?: string
  /**
   * The icon displayed next to the trigger.
   * @defaultValue appConfig.ui.icons.sources
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * Where the links open.
   * @defaultValue '_blank'
   */
  target?: LinkProps['target']
  class?: any
  ui?: ChatSources['slots'] & {
    /**
     * The `ui` of the line of each source.
     */
    itemLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatSourcesSlots {
  /**
   * Buttons displayed under the line, as the `actions` slot of `UChatTraceLine`.
   */
  actions?(props?: {}): VNode[]
}

export interface ChatSourcesEmits extends ChatTraceLineEmits {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import { fillLabel } from '../utils/label'
import { lineUi } from '../utils/lineUi'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatSourcesProps>(), {
  open: undefined,
  defaultOpen: false,
  unmountOnHide: false,
  chevron: 'trailing',
  target: '_blank',
  label: 'Used {count} source | Used {count} sources'
})
const emits = defineEmits<ChatSourcesEmits>()
const slots = defineSlots<ChatSourcesSlots>()

const props = useComponentProps('chatSources', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatSources['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatSources || {}) })())

const RELATIVE = ['/', './', '../', '?', '#']

// The list comes from the model and its tools, so only web addresses become links.
// A relative address has to look like one: read against a base, any text at all would be an address of the app
function isLink(url: string) {
  if (RELATIVE.some(start => url.startsWith(start))) return true

  try {
    return ['http:', 'https:'].includes(new URL(url).protocol)
  } catch {
    return false
  }
}

function getHostname(url: string) {
  try {
    return new URL(url).hostname || url
  } catch {
    return url
  }
}

// The host of an absolute address without a leading "www.", and nothing for an address of the app's own
function getHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || undefined
  } catch {
    return undefined
  }
}

// Two spellings of one address are one source: `https://a.com` and `https://A.com/`
function getKey(url: string) {
  try {
    return new URL(url).href
  } catch {
    return url
  }
}

// The agent can cite the same page more than once
const unique = computed(() => {
  const seen = new Set<string>()

  return (props.sources ?? []).filter((source) => {
    if (!source.url) return true

    const key = getKey(source.url)

    if (seen.has(key)) return false

    seen.add(key)

    return true
  })
})

const lines = computed(() => unique.value.map((source): ChatTraceLineProps => {
  const line: ChatTraceLineProps = {
    text: source.title || (source.url ? getHostname(source.url) : undefined),
    suffix: source.suffix,
    icon: source.icon
  }

  if (!source.url || !isLink(source.url)) return line

  // The host follows the title as the suffix of the line. A row with no title already shows it, and a suffix of the caller's stays
  if (source.title) {
    line.suffix ??= getHost(source.url)
  }

  return { ...line, to: source.url, target: props.target, externalIcon: props.externalIcon, externalLabel: props.externalLabel }
}))

const resolvedText = computed(() => props.text ?? fillLabel(props.label, { count: lines.value.length }, lines.value.length))
const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.sources)
</script>

<template>
  <UChatTraceLine
    v-if="lines.length"
    :text="resolvedText"
    :suffix="props.suffix"
    :icon="resolvedIcon"
    :open="props.open"
    :default-open="props.defaultOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :variant="props.variant"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    v-bind="listeners"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    :ui="lineUi(ui, props.ui)"
  >
    <UChatTrace data-slot="items" :class="ui.items({ class: props.ui?.items })">
      <UChatTraceLine
        v-for="(line, index) in lines"
        :key="index"
        v-bind="line"
        data-slot="item"
        :class="ui.item({ class: props.ui?.item })"
        :ui="props.ui?.itemLine"
      />
    </UChatTrace>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
