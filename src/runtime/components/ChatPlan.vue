<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-plan'
import type { ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatPlan = ComponentConfig<typeof theme, AppConfig, 'chatPlan'>

export interface ChatPlanStep {
  title: string
  /**
   * Secondary text displayed after the step title.
   */
  description?: string
  status: 'done' | 'running' | 'pending'
}

export interface ChatPlanProps extends Pick<ChatTraceLineProps, 'open' | 'disabled' | 'unmountOnHide' | 'chevron' | 'chevronIcon' | 'shimmer'> {
  /**
   * The title of the plan.
   */
  title?: string
  /**
   * Secondary text displayed after the title.
   * @defaultValue 'n of m done', counted from `steps`
   */
  description?: string
  /**
   * The text displayed above the steps.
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
   * The icon displayed before the title.
   * @defaultValue 'i-lucide-route'
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The icon displayed before a step that is done.
   * @defaultValue 'i-lucide-circle-check'
   * @IconifyIcon
   */
  doneIcon?: IconProps['name']
  /**
   * The icon displayed before the step that is running.
   * @defaultValue 'i-lucide-circle-dot'
   * @IconifyIcon
   */
  runningIcon?: IconProps['name']
  /**
   * The icon displayed before a step that has not started.
   * @defaultValue 'i-lucide-circle'
   * @IconifyIcon
   */
  pendingIcon?: IconProps['name']
  class?: any
  ui?: ChatPlan['slots']
}

export interface ChatPlanEmits {
  'update:open': [value: boolean]
}

export interface ChatPlanSlots {
  title?(props?: {}): VNode[]
  description?(props: { done: number, total: number }): VNode[]
  /**
   * The text displayed above the steps.
   */
  content?(props?: {}): VNode[]
  /**
   * The title of each step.
   */
  step?(props: { step: ChatPlanStep, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatPlanProps>(), {
  open: undefined,
  defaultOpen: true,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing',
  icon: 'i-lucide-route',
  doneIcon: 'i-lucide-circle-check',
  runningIcon: 'i-lucide-circle-dot',
  pendingIcon: 'i-lucide-circle'
})
const emits = defineEmits<ChatPlanEmits>()
const slots = defineSlots<ChatPlanSlots>()

const props = useComponentProps('chatPlan', _props)

const appConfig = useAppConfig() as ChatPlan['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatPlan || {}) })())

const total = computed(() => props.steps?.length ?? 0)
const done = computed(() => props.steps?.filter(step => step.status === 'done').length ?? 0)
const isRunning = computed(() => props.streaming && done.value < total.value)
const resolvedDescription = computed(() => props.description ?? (total.value ? `${done.value} of ${total.value} done` : undefined))

const hasText = () => !!props.content || !!slots.content
const hasBody = () => hasText() || total.value > 0

// A step left `running` once the plan stopped streaming never finished, so it reads as pending
function getStepState(step: ChatPlanStep) {
  return step.status === 'running' && !props.streaming ? 'pending' : step.status
}

function getStepIcon(step: ChatPlanStep) {
  const state = getStepState(step)

  if (state === 'done') return props.doneIcon
  if (state === 'running') return props.runningIcon

  return props.pendingIcon
}

function getStepStatus(step: ChatPlanStep) {
  const state = getStepState(step)

  return state === 'done' ? undefined : state
}
</script>

<template>
  <UChatTraceLine
    :title="props.title"
    :description="resolvedDescription"
    :icon="props.icon"
    :status="isRunning ? 'running' : undefined"
    :open="props.open"
    :default-open="props.defaultOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    :shimmer="props.shimmer"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @update:open="emits('update:open', $event)"
  >
    <template v-if="!!slots.title" #title>
      <slot name="title" />
    </template>

    <template v-if="!!slots.description" #description>
      <slot name="description" :done="done" :total="total" />
    </template>

    <template v-if="hasBody()" #default>
      <p v-if="hasText()" data-slot="text" :class="ui.text({ class: props.ui?.text })">
        <slot name="content">
          {{ props.content }}
        </slot>
      </p>

      <UChatTrace v-if="total" data-slot="steps" :class="ui.steps({ class: props.ui?.steps })">
        <UChatTraceLine
          v-for="(step, index) in props.steps"
          :key="index"
          :title="step.title"
          :description="step.description"
          :icon="getStepIcon(step)"
          :status="getStepStatus(step)"
          :shimmer="props.shimmer"
          data-slot="step"
          :data-step-status="getStepState(step)"
          :class="ui.step({ class: props.ui?.step })"
        >
          <template v-if="!!slots.step" #title>
            <slot name="step" :step="step" :index="index" />
          </template>
        </UChatTraceLine>
      </UChatTrace>
    </template>
  </UChatTraceLine>
</template>
