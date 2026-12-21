<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-plan'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatPlan = ComponentConfig<typeof theme, AppConfig, 'chatPlan'>

export interface ChatPlanStep {
  /**
   * The text of the step.
   */
  text: string
  /**
   * The suffix text displayed after the step text.
   */
  suffix?: string
  status: 'done' | 'running' | 'pending' | 'error'
}

export interface ChatPlanProps extends Pick<ChatTraceLineProps, 'open' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon' | 'shimmer' | 'errorIcon'> {
  /**
   * The text of the plan.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   * @defaultValue `progressLabel`, filled in from `steps`
   */
  suffix?: string
  /**
   * The template of the default suffix. `{done}` and `{total}` are replaced with the step counts.
   * @defaultValue '{done} of {total} done'
   */
  progressLabel?: string
  /**
   * The content displayed above the steps.
   */
  content?: string
  /**
   * The steps the agent plans to take, in order.
   */
  steps?: ChatPlanStep[]
  /**
   * Whether the plan is still being worked on. When `false`, a step left `running` is displayed as pending.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * Whether the plan starts open.
   * @defaultValue true
   */
  defaultOpen?: boolean
  /**
   * The icon displayed next to the trigger.
   * @defaultValue appConfig.ui.icons.plan
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The icon displayed next to a step that is done.
   * @defaultValue appConfig.ui.icons.success
   * @IconifyIcon
   */
  doneIcon?: IconProps['name']
  /**
   * The icon displayed next to the step that is running.
   * @defaultValue appConfig.ui.icons.stepRunning
   * @IconifyIcon
   */
  runningIcon?: IconProps['name']
  /**
   * The icon displayed next to a step that has not started.
   * @defaultValue appConfig.ui.icons.stepPending
   * @IconifyIcon
   */
  pendingIcon?: IconProps['name']
  /**
   * The text announced to screen readers after a step that is done.
   * @defaultValue '(done)'
   */
  doneLabel?: string
  /**
   * The text announced to screen readers after the step that is running.
   * @defaultValue '(in progress)'
   */
  runningLabel?: string
  /**
   * The text announced to screen readers after a step that has not started.
   * @defaultValue '(not started)'
   */
  pendingLabel?: string
  /**
   * The text announced to screen readers after a step that failed.
   * @defaultValue '(failed)'
   */
  errorLabel?: string
  class?: any
  ui?: ChatPlan['slots'] & {
    /**
     * The `ui` of the line of each step.
     */
    stepLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatPlanEmits extends ChatTraceLineEmits {}

export interface ChatPlanSlots {
  /**
   * The content displayed above the steps.
   */
  content?(props?: {}): VNode[]
  /**
   * The detail of each step. With this slot every step opens onto it.
   */
  step?(props: { step: ChatPlanStep, index: number }): VNode[]
  /**
   * Buttons displayed under the plan, as the `actions` slot of `UChatTraceLine`.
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
import { fillLabel } from '../utils/label'
import { lineUi } from '../utils/lineUi'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatPlanProps>(), {
  open: undefined,
  defaultOpen: true,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing',
  progressLabel: '{done} of {total} done',
  doneLabel: '(done)',
  runningLabel: '(in progress)',
  pendingLabel: '(not started)',
  errorLabel: '(failed)'
})
const emits = defineEmits<ChatPlanEmits>()
const slots = defineSlots<ChatPlanSlots>()

const props = useComponentProps('chatPlan', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatPlan['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatPlan || {}) })())

const total = computed(() => props.steps?.length ?? 0)
const done = computed(() => props.steps?.filter(step => step.status === 'done').length ?? 0)
const isStreaming = computed(() => props.streaming && done.value < total.value)
const progress = computed(() => fillLabel(props.progressLabel, { done: done.value, total: total.value }))
const resolvedSuffix = computed(() => props.suffix ?? (total.value ? progress.value : undefined))

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.plan)
const resolvedDoneIcon = computed(() => props.doneIcon || appConfig.ui.icons?.success)
const resolvedRunningIcon = computed(() => props.runningIcon || appConfig.ui.icons?.stepRunning)
const resolvedPendingIcon = computed(() => props.pendingIcon || appConfig.ui.icons?.stepPending)

const hasContent = () => !!props.content || !!slots.content
const hasBody = () => hasContent() || total.value > 0

const lines = computed(() => (props.steps ?? []).map((step): ChatTraceLineProps => {
  // A step left `running` once the plan stopped streaming never finished, so it reads as pending
  const state = step.status === 'running' && !props.streaming ? 'pending' : step.status
  const line = { text: step.text, suffix: step.suffix }

  if (state === 'done') return { ...line, icon: resolvedDoneIcon.value, statusLabel: props.doneLabel }
  if (state === 'running') return { ...line, icon: resolvedRunningIcon.value, streaming: true, statusLabel: props.runningLabel }
  if (state === 'error') return { ...line, error: true, errorIcon: props.errorIcon, statusLabel: props.errorLabel }

  return { ...line, icon: resolvedPendingIcon.value, pending: true, statusLabel: props.pendingLabel }
}))
</script>

<template>
  <UChatTraceLine
    :text="props.text"
    :suffix="resolvedSuffix"
    :icon="resolvedIcon"
    :streaming="isStreaming"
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
    :ui="lineUi(ui, props.ui, ['content'])"
  >
    <template v-if="hasBody()" #default>
      <div v-if="hasContent()" data-slot="content" :class="ui.content({ class: props.ui?.content })">
        <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
        <slot name="content">{{ props.content }}</slot>
      </div>

      <UChatTrace v-if="total" data-slot="steps" :class="ui.steps({ class: props.ui?.steps })">
        <UChatTraceLine
          v-for="(line, index) in lines"
          :key="index"
          v-bind="line"
          :disabled="props.disabled"
          :shimmer="props.shimmer"
          data-slot="step"
          :class="ui.step({ class: props.ui?.step })"
          :ui="props.ui?.stepLine"
        >
          <template v-if="slots.step" #default>
            <slot name="step" :step="props.steps![index]!" :index="index" />
          </template>
        </UChatTraceLine>
      </UChatTrace>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
