<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps, LinkProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-stack-trace'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'
import type { StackFrame } from '../utils/stack'

type ChatStackTrace = ComponentConfig<typeof theme, AppConfig, 'chatStackTrace'>

export interface ChatStackTraceFrame extends StackFrame {
  /**
   * Turns the frame into a link. Wins over `frameTo`.
   */
  to?: LinkProps['to']
}

export interface ChatStackTraceProps extends Pick<ChatTraceLineProps, 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'variant' | 'chevron' | 'chevronIcon'> {
  /**
   * The stack as text, in the V8 format: the error, then one `at ...` line per frame.
   * At most 1000 frames are read, and a line longer than 2000 characters is kept as text and cut there.
   * The frames left out are counted in a last line, see `moreLabel`.
   */
  stack?: string
  /**
   * The error. Replaces the one read from `stack`.
   */
  message?: string
  /**
   * The frames. Replaces the ones read from `stack`, for a stack in another format.
   */
  frames?: ChatStackTraceFrame[]
  /**
   * Turns a frame of the app into a link, for example to open the file in an editor.
   * A frame is plain text when this returns nothing.
   */
  frameTo?: (frame: ChatStackTraceFrame) => LinkProps['to'] | undefined
  /**
   * The text content to display. Replaces the text built from `failedLabel`.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The text of the line. `{error}` is replaced with the first line of the error.
   * @defaultValue 'Threw {error}'
   */
  failedLabel?: string
  /**
   * The text of a frame of the app that has a function name. `{name}`, `{file}`, `{line}` and `{column}` are replaced.
   * A frame with no function name shows the name of its file.
   * @defaultValue '{name}'
   */
  frameLabel?: string
  /**
   * The suffix of a frame of the app: where it is, read on from the frame's text. `{file}`, `{line}` and `{column}` are replaced.
   * It is a suffix so that it stays readable when the text truncates, and `{file}` is cut to its last parts when it is long.
   * A suffix with a cut path has the same text with the whole path as its `title`.
   * @defaultValue '{file}:{line}'
   */
  frameSuffixLabel?: string
  /**
   * The text of the line that holds the internal frames. `{count}` is replaced.
   * Holds a singular and a plural form, separated by ` | `.
   * @defaultValue '{count} frame outside the app | {count} frames outside the app'
   */
  internalLabel?: string
  /**
   * The accessible name of the block of internal frames when it scrolls and can take focus.
   * @defaultValue 'Frames outside the app'
   */
  framesLabel?: string
  /**
   * The text of the last line, shown when `stack` has more frames than are read. `{count}` is replaced with how many were left out.
   * Holds a singular and a plural form, separated by ` | `.
   * @defaultValue 'and {count} more frame | and {count} more frames'
   */
  moreLabel?: string
  /**
   * The icon displayed next to the trigger.
   * @defaultValue appConfig.ui.icons.error
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The icon of a frame of the app.
   * @defaultValue appConfig.ui.icons.stackFrame
   * @IconifyIcon
   */
  frameIcon?: IconProps['name']
  /**
   * The icon of the line that holds the internal frames.
   * @defaultValue appConfig.ui.icons.stackFrames
   * @IconifyIcon
   */
  internalIcon?: IconProps['name']
  class?: any
  ui?: ChatStackTrace['slots'] & {
    /**
     * The `ui` of the line of each frame.
     */
    frameLine?: ChatTraceLineProps['ui']
  }
}

export interface ChatStackTraceSlots {
  /**
   * Buttons displayed under the line, as the `actions` slot of `UChatTraceLine`.
   */
  actions?(props?: {}): VNode[]
}

export interface ChatStackTraceEmits extends ChatTraceLineEmits {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import { useScrollBlock } from '../composables/useScrollBlock'
import { fillLabel } from '../utils/label'
import { lineUi } from '../utils/lineUi'
import { parseStack, shortenPath } from '../utils/stack'
import UChatTrace from './ChatTrace.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatStackTraceProps>(), {
  open: undefined,
  defaultOpen: true,
  unmountOnHide: false,
  chevron: 'trailing',
  failedLabel: 'Threw {error}',
  frameLabel: '{name}',
  frameSuffixLabel: '{file}:{line}',
  internalLabel: '{count} frame outside the app | {count} frames outside the app',
  framesLabel: 'Frames outside the app',
  moreLabel: 'and {count} more frame | and {count} more frames'
})
const emits = defineEmits<ChatStackTraceEmits>()
const slots = defineSlots<ChatStackTraceSlots>()

const props = useComponentProps('chatStackTrace', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatStackTrace['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatStackTrace || {}) })())

const parsed = computed(() => parseStack(props.stack ?? ''))

const resolvedMessage = computed(() => props.message ?? parsed.value.message)
const resolvedFrames = computed<ChatStackTraceFrame[]>(() => props.frames ?? parsed.value.frames)

const appFrames = computed(() => resolvedFrames.value.filter(frame => !frame.internal))
const internalFrames = computed(() => resolvedFrames.value.filter(frame => frame.internal))

// The line truncates, so it only takes the first line of the error and the body repeats all of it
const resolvedText = computed(() => props.text ?? fillLabel(props.failedLabel, { error: resolvedMessage.value.split('\n')[0] }).trim())

const frameIconName = computed(() => props.frameIcon || appConfig.ui.icons?.stackFrame)
const internalIconName = computed(() => props.internalIcon || appConfig.ui.icons?.stackFrames)

// A frame that could not be read is its text. One that could is its function, or the name of its file, with the place as the suffix
function getFrameText(frame: ChatStackTraceFrame) {
  if (frame.file === undefined) return frame.text
  if (frame.name === undefined) return frame.file.split(/[\\/]/).pop() || frame.file

  return fillLabel(props.frameLabel, { name: frame.name, file: frame.file, line: frame.line, column: frame.column })
}

function getFrameSuffix(frame: ChatStackTraceFrame, file = frame.file) {
  if (file === undefined) return undefined

  return frame.line === undefined ? file : fillLabel(props.frameSuffixLabel, { file, line: frame.line, column: frame.column })
}

// The suffix with the path cut to its last parts and, only when it was cut, the same with the whole path, for the `title`
function getFramePlace(frame: ChatStackTraceFrame) {
  if (frame.file === undefined) return {}

  const short = shortenPath(frame.file)

  return { suffix: getFrameSuffix(frame, short), suffixTitle: short === frame.file ? undefined : getFrameSuffix(frame) }
}

const lines = computed(() => appFrames.value.map((frame): ChatTraceLineProps => ({
  text: getFrameText(frame),
  ...getFramePlace(frame),
  icon: frameIconName.value,
  to: frame.to ?? props.frameTo?.(frame),
  ui: { ...props.ui?.frameLine, suffix: ui.value.frameSuffix({ class: [props.ui?.frameLine?.suffix, props.ui?.frameSuffix] }) }
})))

const internalText = computed(() => fillLabel(props.internalLabel, { count: internalFrames.value.length }, internalFrames.value.length))

// Frames given as a prop are all shown: only the reading of `stack` has a limit
const omitted = computed(() => props.frames ? 0 : parsed.value.omitted)
const moreText = computed(() => fillLabel(props.moreLabel, { count: omitted.value }, omitted.value))

const hasBody = computed(() => !!resolvedMessage.value || resolvedFrames.value.length > 0)

const internalRef = useTemplateRef<HTMLElement>('internalRef')
const { style: scrollShadowStyle, attrs: scrollAttrs } = useScrollBlock(internalRef, () => props.framesLabel)
</script>

<template>
  <UChatTraceLine
    :text="resolvedText"
    :suffix="props.suffix"
    error
    :error-icon="props.icon"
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
    <template v-if="hasBody" #default>
      <div data-slot="wrapper" :class="ui.wrapper({ class: props.ui?.wrapper })">
        <!-- eslint-disable-next-line vue/singleline-html-element-content-newline, vue/max-attributes-per-line -->
        <p v-if="resolvedMessage" data-slot="message" dir="ltr" :class="ui.message({ class: props.ui?.message })">{{ resolvedMessage }}</p>

        <UChatTrace v-if="resolvedFrames.length" data-slot="frames" :class="ui.frames({ class: props.ui?.frames })">
          <UChatTraceLine
            v-for="(line, index) in lines"
            :key="index"
            v-bind="line"
            data-slot="frame"
            :class="ui.frame({ class: props.ui?.frame })"
          />

          <UChatTraceLine
            v-if="internalFrames.length"
            :text="internalText"
            :icon="internalIconName"
            :disabled="props.disabled"
            :unmount-on-hide="props.unmountOnHide"
            :chevron="props.chevron"
            :chevron-icon="props.chevronIcon"
            data-slot="internal"
            :class="ui.internal({ class: props.ui?.internal })"
          >
            <div data-slot="internalFrames" :class="ui.internalFrames({ class: props.ui?.internalFrames })">
              <div
                ref="internalRef"
                data-slot="internalBody"
                dir="ltr"
                v-bind="scrollAttrs"
                :class="ui.internalBody({ class: props.ui?.internalBody })"
                :style="scrollShadowStyle"
              >
                <ol data-slot="internalList" :class="ui.internalList({ class: props.ui?.internalList })">
                  <li
                    v-for="(frame, index) in internalFrames"
                    :key="index"
                    data-slot="internalFrame"
                    :class="ui.internalFrame({ class: props.ui?.internalFrame })"
                  >
                    {{ frame.text }}
                  </li>
                </ol>
              </div>
            </div>
          </UChatTraceLine>

          <UChatTraceLine
            v-if="omitted"
            :text="moreText"
            data-slot="more"
            :class="ui.more({ class: props.ui?.more })"
          />
        </UChatTrace>
      </div>
    </template>

    <template v-if="slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UChatTraceLine>
</template>
