<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-chain-of-thought'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'
import type { AutoOpenProps } from '../composables/useAutoOpen'

type ChatChainOfThought = ComponentConfig<typeof theme, AppConfig, 'chatChainOfThought'>

export interface ChatChainOfThoughtStep extends Pick<ChatTraceLineProps, 'icon' | 'to' | 'target' | 'defaultOpen'> {
  /**
   * The text of the step, in the tense of its status: "Searching for ...", "Searched for ...", "Failed to search for ...".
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
  /**
   * The detail revealed when the step expands. A step without content does not expand.
   */
  content?: string
}

export interface ChatChainOfThoughtProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'shimmer' | 'loadingIcon' | 'errorIcon'>, Pick<AutoOpenProps, 'autoOpen' | 'autoCloseDelay'> {
  /**
   * The steps the agent has taken so far, in order.
   */
  steps?: ChatChainOfThoughtStep[]
  /**
   * Whether the agent is still working through the chain, from before its first step until its reply starts.
   * When `false`, a step left `running` is displayed as failed.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * The text content to display. Replaces the text built from the label props.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The text while the chain runs.
   * @defaultValue 'Working'
   */
  runningLabel?: string
  /**
   * The text once every step is done. `{count}` is replaced. Holds a singular and a plural form, separated by ` | `.
   * @defaultValue 'Finished {count} step | Finished {count} steps'
   */
  doneLabel?: string
  /**
   * The text once the chain ended with a failed step. `{count}` and `{failed}` are replaced.
   * Holds a singular and a plural form, separated by ` | `.
   * @defaultValue 'Finished {count} step, {failed} failed | Finished {count} steps, {failed} failed'
   */
  failedLabel?: string
  /**
   * The icon displayed next to the trigger once the chain is done, and next to each step that is done.
   * @defaultValue appConfig.ui.icons.success
   * @IconifyIcon
   */
  icon?: IconProps['name']
  class?: any
  ui?: ChatChainOfThought['slots'] & {
    /**
     * The `ui` of the line of each step.
     */
    stepLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatChainOfThoughtEmits extends ChatTraceLineEmits {}

export interface ChatChainOfThoughtSlots {
  /**
   * Render the detail of each step that has a `content`.
   */
  content?(props: { step: ChatChainOfThoughtStep, index: number }): VNode[]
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
import { useAutoOpen } from '../composables/useAutoOpen'
import { lineUi } from '../utils/lineUi'
import { fillLabel } from '../utils/label'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatChainOfThoughtProps>(), {
  open: undefined,
  defaultOpen: undefined,
  autoOpen: true,
  autoCloseDelay: 500,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing',
  runningLabel: 'Working',
  doneLabel: 'Finished {count} step | Finished {count} steps',
  failedLabel: 'Finished {count} step, {failed} failed | Finished {count} steps, {failed} failed'
})
const emits = defineEmits<ChatChainOfThoughtEmits>()
const slots = defineSlots<ChatChainOfThoughtSlots>()

const props = useComponentProps('chatChainOfThought', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatChainOfThought['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatChainOfThought || {}) })())

// As in a task, a step left `running` once the chain stopped streaming reads as failed
const states = computed(() => (props.steps ?? []).map((step) => {
  if (step.status === 'running') return props.streaming ? 'running' : 'error'

  return step.status ?? 'done'
}))

const failed = computed(() => states.value.filter(state => state === 'error').length)

// Unlike a task, a chain goes on past a failed step: it only reads as failed once the work is over
const isRunning = computed(() => props.streaming)
const isError = computed(() => !props.streaming && failed.value > 0)

const resolvedText = computed(() => {
  if (props.text !== undefined) return props.text
  if (isRunning.value) return props.runningLabel

  const count = states.value.length

  return fillLabel(isError.value ? props.failedLabel : props.doneLabel, { count, failed: failed.value }, count)
})

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.success)

const lines = computed(() => (props.steps ?? []).map((step, index): ChatTraceLineProps => {
  const line = { text: step.text, suffix: step.suffix, to: step.to, target: step.target, defaultOpen: step.defaultOpen }

  if (states.value[index] === 'running') return { ...line, loading: true, loadingIcon: props.loadingIcon, streaming: true }
  if (states.value[index] === 'error') return { ...line, error: true, errorIcon: props.errorIcon }

  return { ...line, icon: step.icon || resolvedIcon.value }
}))

const { open, onUpdateOpen } = useAutoOpen(props, () => isRunning.value, value => listeners['onUpdate:open']?.(value), () => isError.value)
</script>

<template>
  <UChatTraceLine
    v-if="lines.length"
    :text="resolvedText"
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
    <template #default>
      <UChatTrace data-slot="steps" :class="ui.steps({ class: props.ui?.steps })">
        <UChatTraceLine
          v-for="(line, index) in lines"
          :key="index"
          v-bind="line"
          :disabled="props.disabled"
          :chevron="props.chevron"
          :chevron-icon="props.chevronIcon"
          :shimmer="props.shimmer"
          data-slot="step"
          :class="ui.step({ class: props.ui?.step })"
          :ui="{ ...props.ui?.stepLine, body: ui.stepBody({ class: [props.ui?.stepBody, props.ui?.stepLine?.body] }) }"
        >
          <template v-if="props.steps![index]!.content !== undefined" #default>
            <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
            <slot name="content" :step="props.steps![index]!" :index="index">{{ props.steps![index]!.content }}</slot>
          </template>
        </UChatTraceLine>
      </UChatTrace>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
