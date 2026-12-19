<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-terminal'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'
import type { AutoOpenProps } from '../composables/useAutoOpen'

type ChatTerminal = ComponentConfig<typeof theme, AppConfig, 'chatTerminal'>

export interface ChatTerminalProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'chevron' | 'chevronIcon' | 'shimmer'>, Pick<AutoOpenProps, 'autoOpen' | 'autoCloseDelay'> {
  /**
   * The command, placed into the text through the label props.
   */
  command?: string
  /**
   * The text content to display. Replaces the text built from `command` and the label props.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The output of the command so far.
   */
  output?: string
  /**
   * The exit code of the command. Any code other than `0` marks the command as failed.
   */
  exitCode?: number
  /**
   * Whether the command is running.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * Whether the command could not be run.
   * @defaultValue false
   */
  error?: boolean
  /**
   * The icon displayed next to the trigger. It is kept when the command failed.
   * @defaultValue appConfig.ui.icons.terminal
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The text while the command runs. `{command}` is replaced.
   * @defaultValue 'Running {command}'
   */
  runningLabel?: string
  /**
   * The text once the command exited with code `0`, or with no exit code. `{command}` is replaced.
   * @defaultValue 'Ran {command}'
   */
  ranLabel?: string
  /**
   * The text once the command exited with another code. `{command}` and `{code}` are replaced.
   * @defaultValue '{command} exited with code {code}'
   */
  exitedLabel?: string
  /**
   * The text when the command could not be run. `{command}` is replaced.
   * @defaultValue 'Failed to run {command}'
   */
  failedLabel?: string
  /**
   * The accessible name of the output block when it scrolls and can take focus.
   * `{command}` is replaced with the command, or with `text` when there is no command.
   * @defaultValue 'Output of {command}'
   */
  outputLabel?: string
  class?: any
  ui?: ChatTerminal['slots']
}

export interface ChatTerminalEmits extends ChatTraceLineEmits {}

export interface ChatTerminalSlots {
  /**
   * The output of the command.
   */
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUpdate, onMounted, onUpdated, ref, useTemplateRef, watch } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { useScrollShadow } from '@nuxt/ui/composables/useScrollShadow'
import { tv } from '@nuxt/ui/utils/tv'
import { useAutoOpen } from '../composables/useAutoOpen'
import { fillLabel } from '../utils/label'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatTerminalProps>(), {
  open: undefined,
  defaultOpen: undefined,
  autoOpen: true,
  autoCloseDelay: 500,
  exitCode: undefined,
  streaming: false,
  error: false,
  unmountOnHide: false,
  chevron: 'trailing',
  runningLabel: 'Running {command}',
  ranLabel: 'Ran {command}',
  exitedLabel: '{command} exited with code {code}',
  failedLabel: 'Failed to run {command}',
  outputLabel: 'Output of {command}'
})
const emits = defineEmits<ChatTerminalEmits>()
const slots = defineSlots<ChatTerminalSlots>()

const props = useComponentProps('chatTerminal', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatTerminal['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTerminal || {}) })())

const hasExited = computed(() => props.exitCode !== undefined && props.exitCode !== 0)
const isError = computed(() => !props.streaming && (props.error || hasExited.value))

const label = computed(() => {
  if (props.streaming) return props.runningLabel
  if (props.error) return props.failedLabel
  if (hasExited.value) return props.exitedLabel

  return props.ranLabel
})
const resolvedText = computed(() => {
  if (props.text !== undefined) return props.text
  if (props.command === undefined) return undefined

  return fillLabel(label.value, { command: props.command, code: props.exitCode })
})

const resolvedIcon = computed(() => props.icon || appConfig.ui.icons?.terminal)

// `slots` isn't reactive, so the render reads it directly and a ref carries it to the watchers
const hasSlot = ref(!!slots.default)
onBeforeUpdate(() => {
  hasSlot.value = !!slots.default
})

const hasOutput = () => !!props.output || !!slots.default

// The line opens once there is output to show, not as soon as the command starts
const { open, onUpdateOpen } = useAutoOpen(props, () => props.streaming && (!!props.output || hasSlot.value), value => listeners['onUpdate:open']?.(value), () => isError.value)

const outputRef = useTemplateRef<HTMLElement>('outputRef')
const { style: scrollShadowStyle } = useScrollShadow(outputRef)

// A block that scrolls must be reachable from the keyboard, and one that does not must not be a tab stop
const isScrollable = ref(false)

function measure() {
  const el = outputRef.value

  isScrollable.value = !!el && (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)

  // `useScrollShadow` only looks at where the block is scrolled to when it scrolls or is resized.
  // Output that grows inside a block of the same size is neither, so it is told here
  el?.dispatchEvent(new Event('scroll'))
}

onMounted(measure)
onUpdated(measure)

// The block has no size while the line is closed, and its width follows the page
watch(outputRef, (el, _, onCleanup) => {
  if (!el || typeof ResizeObserver === 'undefined') return

  const observer = new ResizeObserver(measure)
  observer.observe(el)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

const scrollAttrs = computed(() => isScrollable.value ? { 'tabindex': 0, 'role': 'region', 'aria-label': fillLabel(props.outputLabel, { command: props.command ?? props.text ?? '' }).trim() } : {})

// Follows the newest line while the reader is near the bottom, as `ChatReasoning` does with its text.
// The last lines often arrive in the same update that ends `streaming`, so that update is followed too.
// The distance is read here, before the DOM has the new output, and the scroll happens after it has
watch([() => props.output, () => props.streaming], ([output, streaming], [previousOutput, wasStreaming]) => {
  if (output === previousOutput || !(streaming || wasStreaming) || !outputRef.value) return

  const el = outputRef.value
  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight

  if (distanceFromBottom < 50) {
    nextTick(() => {
      el.scrollTop = el.scrollHeight
    })
  }
})
</script>

<template>
  <UChatTraceLine
    :text="resolvedText"
    :suffix="props.suffix"
    :icon="resolvedIcon"
    :error="isError"
    :error-icon="resolvedIcon"
    :streaming="props.streaming"
    :open="open"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    :chevron="props.chevron"
    :chevron-icon="props.chevronIcon"
    :shimmer="props.shimmer"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @update:open="onUpdateOpen"
  >
    <template v-if="hasOutput()" #default>
      <div data-slot="output" :class="ui.output({ class: props.ui?.output })">
        <!-- eslint-disable-next-line vue/singleline-html-element-content-newline, vue/max-attributes-per-line -->
        <pre ref="outputRef" data-slot="outputBody" dir="ltr" v-bind="scrollAttrs" :class="ui.outputBody({ class: props.ui?.outputBody })" :style="scrollShadowStyle"><slot>{{ props.output }}</slot></pre>
      </div>
    </template>
  </UChatTraceLine>
</template>
