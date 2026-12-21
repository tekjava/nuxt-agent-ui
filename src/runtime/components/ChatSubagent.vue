<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-subagent'
import type { ChatTraceItem } from './ChatTrace.vue'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatSubagent = ComponentConfig<typeof theme, AppConfig, 'chatSubagent'>

export interface ChatSubagentProps extends Pick<ChatTraceLineProps, 'open' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'shimmer' | 'loading' | 'loadingIcon' | 'error' | 'errorIcon' | 'streaming'> {
  /**
   * The text of the run, like "Ran the log reader".
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The icon displayed next to the trigger once the run is done.
   * @defaultValue appConfig.ui.icons.success
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The model the subagent ran on, displayed as a badge.
   */
  model?: string
  /**
   * The tools the subagent was given, displayed as badges.
   */
  tools?: string[]
  /**
   * The task the subagent was given.
   */
  prompt?: string
  /**
   * The tool calls the subagent made. Use the default slot to compose the lines yourself.
   */
  items?: ChatTraceItem[]
  /**
   * What the subagent reported.
   */
  result?: string
  /**
   * Whether the run starts open.
   * @defaultValue true
   */
  defaultOpen?: boolean
  class?: any
  ui?: ChatSubagent['slots'] & {
    /**
     * The `ui` of the line of each item. An item's own `ui` is applied over it.
     */
    itemLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatSubagentEmits extends ChatTraceLineEmits {}

export interface ChatSubagentSlots {
  /**
   * The task the subagent was given.
   */
  prompt?(props?: {}): VNode[]
  /**
   * The tool calls the subagent made, between the prompt and the result. Replaces the lines rendered from `items`.
   * It is not the whole body, as the default slot of `UChatTraceLine` is.
   */
  default?(props: { open: boolean }): VNode[]
  /**
   * Render the detail of each item that has a `content`.
   */
  content?(props: { item: ChatTraceItem, index: number }): VNode[]
  /**
   * What the subagent reported.
   */
  result?(props?: {}): VNode[]
  /**
   * Buttons displayed under the line, as the `actions` slot of `UChatTraceLine`.
   */
  actions?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { lineUi } from '../utils/lineUi'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatSubagentProps>(), {
  open: undefined,
  defaultOpen: true,
  loading: false,
  error: false,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing'
})
const emits = defineEmits<ChatSubagentEmits>()
const slots = defineSlots<ChatSubagentSlots>()

const props = useComponentProps('chatSubagent', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatSubagent['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatSubagent || {}) })())

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.success)

// Read on every render, `slots` isn't reactive and a conditional slot can appear later
const hasBadges = () => !!props.model || !!props.tools?.length
const hasPrompt = () => !!props.prompt || !!slots.prompt
const hasItems = () => !!props.items?.length || !!slots.default

// The rows the component renders are disabled with it. Rows composed in the default slot are the caller's
const lines = computed(() => props.ui?.itemLine || props.disabled ? props.items?.map(item => ({ ...item, disabled: props.disabled || item.disabled, ui: { ...props.ui?.itemLine, ...item.ui } })) : props.items)
const hasResult = () => !!props.result || !!slots.result
const hasBody = () => hasBadges() || hasPrompt() || hasItems() || hasResult()
</script>

<template>
  <UChatTraceLine
    :text="props.text"
    :suffix="props.suffix"
    :icon="resolvedIcon"
    :loading="props.loading"
    :loading-icon="props.loadingIcon"
    :error="props.error"
    :error-icon="props.errorIcon"
    :streaming="props.streaming"
    :open="props.open"
    :default-open="props.defaultOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :variant="props.variant"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    :shimmer="props.shimmer"
    v-bind="listeners"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    :ui="lineUi(ui, props.ui)"
  >
    <template v-if="hasBody()" #default="{ open: isOpen }">
      <div data-slot="wrapper" :class="ui.wrapper({ class: props.ui?.wrapper })">
        <div v-if="hasBadges()" data-slot="badges" :class="ui.badges({ class: props.ui?.badges })">
          <UBadge
            v-if="props.model"
            :label="props.model"
            color="neutral"
            variant="soft"
            size="md"
            data-slot="model"
            :class="ui.model({ class: props.ui?.model })"
          />
          <UBadge
            v-for="(tool, index) in props.tools"
            :key="index"
            :label="tool"
            color="neutral"
            variant="outline"
            size="md"
            data-slot="tool"
            :class="ui.tool({ class: props.ui?.tool })"
          />
        </div>

        <div v-if="hasPrompt()" data-slot="prompt" :class="ui.prompt({ class: props.ui?.prompt })">
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <slot name="prompt">{{ props.prompt }}</slot>
        </div>

        <UChatTrace v-if="hasItems()" :items="lines" data-slot="items" :class="ui.items({ class: props.ui?.items })">
          <template v-if="slots.default" #default>
            <slot :open="isOpen" />
          </template>
          <template v-if="slots.content" #content="slotProps">
            <slot name="content" v-bind="slotProps" />
          </template>
        </UChatTrace>

        <div v-if="hasResult()" data-slot="result" :class="ui.result({ class: props.ui?.result })">
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <slot name="result">{{ props.result }}</slot>
        </div>
      </div>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
