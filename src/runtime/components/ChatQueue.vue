<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-queue'
import type { ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatQueue = ComponentConfig<typeof theme, AppConfig, 'chatQueue'>

export interface ChatQueueItem {
  /**
   * The text of the todo.
   */
  text: string
  /**
   * The suffix text displayed after the todo text.
   */
  suffix?: string
  /**
   * The detail revealed when the todo expands. A todo without a description does not expand.
   */
  description?: string
  status: 'pending' | 'running' | 'done'
}

export interface ChatQueueProps extends Pick<ChatTraceLineProps, 'unmountOnHide' | 'chevron' | 'chevronIcon' | 'shimmer'> {
  /**
   * The todos. `pending` and `running` todos are listed under To do, `done` todos under Completed.
   */
  items?: ChatQueueItem[]
  /**
   * Whether the list is still being worked on. When `false`, a todo left `running` is displayed as pending.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * The title of the To do section. `{count}` is replaced with the number of todos in it.
   * @defaultValue '{count} to do'
   */
  todoLabel?: string
  /**
   * The title of the Completed section. `{count}` is replaced with the number of todos in it.
   * @defaultValue '{count} completed'
   */
  completedLabel?: string
  /**
   * Whether the sections start open, for both or for each one.
   * @defaultValue { todo: true, completed: false }
   */
  defaultOpen?: boolean | { todo?: boolean, completed?: boolean }
  /**
   * The icon of the To do section.
   * @defaultValue appConfig.ui.icons.queueTodo
   * @IconifyIcon
   */
  todoIcon?: IconProps['name']
  /**
   * The icon of the Completed section.
   * @defaultValue appConfig.ui.icons.queueCompleted
   * @IconifyIcon
   */
  completedIcon?: IconProps['name']
  /**
   * The icon displayed next to a todo that has not started.
   * @defaultValue appConfig.ui.icons.stepPending
   * @IconifyIcon
   */
  pendingIcon?: IconProps['name']
  /**
   * The icon displayed next to the todo that is running.
   * @defaultValue appConfig.ui.icons.stepRunning
   * @IconifyIcon
   */
  runningIcon?: IconProps['name']
  /**
   * The icon displayed next to a todo that is done.
   * @defaultValue appConfig.ui.icons.success
   * @IconifyIcon
   */
  doneIcon?: IconProps['name']
  class?: any
  ui?: ChatQueue['slots']
}

export interface ChatQueueSlots {
  /**
   * Render the detail of each todo that has a `description`.
   */
  description?(props: { item: ChatQueueItem, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatQueueProps>(), {
  streaming: false,
  defaultOpen: undefined,
  unmountOnHide: false,
  chevron: 'trailing',
  todoLabel: '{count} to do',
  completedLabel: '{count} completed'
})
defineSlots<ChatQueueSlots>()

const props = useComponentProps('chatQueue', _props)

const appConfig = useAppConfig() as ChatQueue['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatQueue || {}) })())

const resolvedPendingIcon = computed(() => props.pendingIcon || appConfig.ui.icons?.stepPending)
const resolvedRunningIcon = computed(() => props.runningIcon || appConfig.ui.icons?.stepRunning)
const resolvedDoneIcon = computed(() => props.doneIcon || appConfig.ui.icons?.success)

function getLine(item: ChatQueueItem): ChatTraceLineProps {
  const line = { text: item.text, suffix: item.suffix }

  if (item.status === 'done') return { ...line, icon: resolvedDoneIcon.value }
  // A todo left `running` once the list stopped streaming never finished, so it reads as pending
  if (item.status === 'running' && props.streaming) return { ...line, icon: resolvedRunningIcon.value, streaming: true }

  return { ...line, icon: resolvedPendingIcon.value }
}

const sections = computed(() => {
  const entries = (props.items ?? []).map((item, index) => ({ item, index, line: getLine(item) }))
  const todo = entries.filter(({ item }) => item.status !== 'done')
  const completed = entries.filter(({ item }) => item.status === 'done')
  const defaultOpen = typeof props.defaultOpen === 'boolean' ? { todo: props.defaultOpen, completed: props.defaultOpen } : props.defaultOpen

  return [{
    key: 'todo',
    text: props.todoLabel.replace('{count}', String(todo.length)),
    icon: props.todoIcon || appConfig.ui.icons?.queueTodo,
    defaultOpen: defaultOpen?.todo ?? true,
    entries: todo
  }, {
    key: 'completed',
    text: props.completedLabel.replace('{count}', String(completed.length)),
    icon: props.completedIcon || appConfig.ui.icons?.queueCompleted,
    defaultOpen: defaultOpen?.completed ?? false,
    entries: completed
  }].filter(section => section.entries.length > 0)
})
</script>

<template>
  <UChatTrace :class="ui.root({ class: [props.ui?.root, props.class] })">
    <UChatTraceLine
      v-for="section in sections"
      :key="section.key"
      :text="section.text"
      :icon="section.icon"
      :default-open="section.defaultOpen"
      :unmount-on-hide="props.unmountOnHide"
      :chevron="props.chevron"
      :chevron-icon="props.chevronIcon"
      data-slot="section"
      :data-section="section.key"
      :class="ui.section({ class: props.ui?.section })"
    >
      <UChatTrace data-slot="items" :class="ui.items({ class: props.ui?.items })">
        <UChatTraceLine
          v-for="{ item, index, line } in section.entries"
          :key="index"
          v-bind="line"
          :unmount-on-hide="props.unmountOnHide"
          :chevron="props.chevron"
          :chevron-icon="props.chevronIcon"
          :shimmer="props.shimmer"
          data-slot="item"
          :class="ui.item({ class: props.ui?.item })"
        >
          <template v-if="item.description !== undefined" #default>
            <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
            <slot name="description" :item="item" :index="index">{{ item.description }}</slot>
          </template>
        </UChatTraceLine>
      </UChatTrace>
    </UChatTraceLine>
  </UChatTrace>
</template>
