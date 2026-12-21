<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-task'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'
import type { AutoOpenProps } from '../composables/useAutoOpen'

type ChatTask = ComponentConfig<typeof theme, AppConfig, 'chatTask'>

export interface ChatTaskStep extends Pick<ChatTraceLineProps, 'icon' | 'to' | 'target'> {
  /**
   * The text of the step.
   */
  text: string
  /**
   * The suffix text displayed after the step text.
   */
  suffix?: string
  /**
   * @defaultValue 'done'
   */
  status?: 'done' | 'running' | 'error'
}

export interface ChatTaskProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'shimmer' | 'loadingIcon' | 'errorIcon'>, Pick<AutoOpenProps, 'autoOpen' | 'autoCloseDelay'> {
  /**
   * The text of the task: what the agent is doing while it runs, and what it did once it is done.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The steps the agent has taken so far, in order.
   */
  steps?: ChatTaskStep[]
  /**
   * Whether this task is still being worked on, from before its first step until after its last.
   * When `false`, a step left `running` is displayed as failed.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * The icon displayed next to the trigger once every step is done.
   * @defaultValue appConfig.ui.icons.success
   * @IconifyIcon
   */
  icon?: IconProps['name']
  class?: any
  ui?: ChatTask['slots'] & {
    /**
     * The `ui` of the line of each step.
     */
    stepLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatTaskSlots {
  /**
   * Buttons displayed under the line, as the `actions` slot of `UChatTraceLine`.
   */
  actions?(props?: {}): VNode[]
}

export interface ChatTaskEmits extends ChatTraceLineEmits {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import { useAutoOpen } from '../composables/useAutoOpen'
import { lineUi } from '../utils/lineUi'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatTaskProps>(), {
  open: undefined,
  defaultOpen: undefined,
  autoOpen: true,
  autoCloseDelay: 500,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing'
})
const emits = defineEmits<ChatTaskEmits>()
const slots = defineSlots<ChatTaskSlots>()

const props = useComponentProps('chatTask', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatTask['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTask || {}) })())

// A task has no pending state, so a step left `running` once the task stopped streaming reads as failed
const states = computed(() => (props.steps ?? []).map((step) => {
  if (step.status === 'running') return props.streaming ? 'running' : 'error'

  return step.status ?? 'done'
}))

const isError = computed(() => states.value.includes('error'))
const isRunning = computed(() => !isError.value && states.value.includes('running'))

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.success)

// Every step has an icon, as in a chain, so the text of the steps is in one column whatever their states are
const lines = computed(() => (props.steps ?? []).map((step, index): ChatTraceLineProps => {
  const line = { text: step.text, suffix: step.suffix, to: step.to, target: step.target }

  if (states.value[index] === 'running') return { ...line, loading: true, loadingIcon: props.loadingIcon, streaming: true }
  if (states.value[index] === 'error') return { ...line, error: true, errorIcon: props.errorIcon }

  return { ...line, icon: step.icon || resolvedIcon.value }
}))

// The run is the whole time the task streams, so a gap between two steps is not the end of the work
const { open, onUpdateOpen } = useAutoOpen(props, () => props.streaming && !isError.value, value => listeners['onUpdate:open']?.(value), () => isError.value)
</script>

<template>
  <UChatTraceLine
    :text="props.text"
    :suffix="props.suffix"
    :icon="resolvedIcon"
    :loading="isRunning"
    :loading-icon="props.loadingIcon"
    :error="isError"
    :error-icon="props.errorIcon"
    :streaming="isRunning"
    :open="open"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :variant="props.variant"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    :shimmer="props.shimmer"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    :ui="lineUi(ui, props.ui)"
    @update:open="onUpdateOpen"
  >
    <template v-if="lines.length" #default>
      <UChatTrace data-slot="steps" :class="ui.steps({ class: props.ui?.steps })">
        <UChatTraceLine
          v-for="(line, index) in lines"
          :key="index"
          v-bind="line"
          :shimmer="props.shimmer"
          data-slot="step"
          :class="ui.step({ class: props.ui?.step })"
          :ui="props.ui?.stepLine"
        />
      </UChatTrace>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
