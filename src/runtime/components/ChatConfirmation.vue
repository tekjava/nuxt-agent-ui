<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ButtonProps, ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-confirmation'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatConfirmation = ComponentConfig<typeof theme, AppConfig, 'chatConfirmation'>

export interface ChatConfirmationProps extends Pick<ChatTraceLineProps, 'suffix' | 'icon' | 'loading' | 'loadingIcon' | 'error' | 'errorIcon' | 'streaming' | 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'chevron' | 'chevronIcon' | 'shimmer'> {
  /**
   * The visual style. Without it the request is a `card` while it waits, as in the approval flow of `ChatTool`, and takes the style of its list once it is answered.
   */
  variant?: ChatTraceLineProps['variant']
  /**
   * The text of the request. Write the state into it: "Run dropdb staging_copy?", then "Ran dropdb staging_copy" or "Denied dropdb staging_copy".
   */
  text?: string
  /**
   * The text displayed in the body, above the buttons, while the request waits for an answer.
   */
  description?: string
  /**
   * The reader's answer. Leave it `undefined` until there is one.
   * @defaultValue undefined
   */
  approved?: boolean
  /**
   * The text of the button that approves.
   * @defaultValue 'Approve'
   */
  approveLabel?: string
  /**
   * The text of the button that denies.
   * @defaultValue 'Deny'
   */
  denyLabel?: string
  /**
   * The buttons displayed while the request waits, in place of Approve and Deny.
   * `{ size: 'xs' }`{lang="ts-type"}
   */
  actions?: ButtonProps[]
  class?: any
  ui?: ChatConfirmation['slots']
}

export interface ChatConfirmationEmits extends ChatTraceLineEmits {
  respond: [approved: boolean]
}

export interface ChatConfirmationSlots {
  /**
   * The detail of the call, such as the command or its arguments.
   */
  default?(props: { open: boolean }): VNode[]
  description?(props?: {}): VNode[]
  actions?(props: { approve: () => void, deny: () => void }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import { lineUi } from '../utils/lineUi'
import UButton from '@nuxt/ui/components/Button.vue'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatConfirmationProps>(), {
  approved: undefined,
  open: undefined,
  defaultOpen: undefined,
  loading: false,
  error: false,
  streaming: false,
  unmountOnHide: false,
  chevron: 'trailing',
  approveLabel: 'Approve',
  denyLabel: 'Deny'
})
const emits = defineEmits<ChatConfirmationEmits>()
const slots = defineSlots<ChatConfirmationSlots>()

const props = useComponentProps('chatConfirmation', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatConfirmation['AppConfig']

const isWaiting = computed(() => props.approved === undefined && !props.loading && !props.error)

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatConfirmation || {}) })())

// The `actions` slot gets these too, so they hold the same rule as the buttons: one answer, and none while disabled
function respond(approved: boolean) {
  if (!isWaiting.value || props.disabled) return

  emits('respond', approved)
}

const approve = () => respond(true)
const deny = () => respond(false)

const resolvedActions = computed<ButtonProps[] | undefined>(() => {
  if (!isWaiting.value) return undefined

  // An empty list would leave a prompt with no way to answer it, so it is taken as not set
  const defaults: ButtonProps[] = [
    { label: props.approveLabel, onClick: approve },
    { label: props.denyLabel, color: 'neutral', variant: 'soft', onClick: deny }
  ]
  const actions = props.actions?.length ? props.actions : defaults

  return props.disabled ? actions.map(action => ({ ...action, disabled: true })) : actions
})

const descriptionId = useId()
const hasDescription = () => !!props.description || !!slots.description

const root = useTemplateRef<HTMLElement>('root')
const line = useTemplateRef<{ triggerRef?: HTMLElement }>('line')
const isFocusable = ref(false)

// The buttons are removed with the answer. If one of them had the focus, keep the reader's place on the line
watch(isWaiting, async (waiting) => {
  const actions = root.value?.querySelector('[data-slot="actions"]')

  if (waiting || !actions?.contains(document.activeElement)) return

  await nextTick()

  // The line's own trigger, which is a button only when the line has content to reveal
  const trigger = line.value?.triggerRef

  if (trigger instanceof HTMLButtonElement && !trigger.disabled) {
    trigger.focus()
    return
  }

  isFocusable.value = true
  await nextTick()
  root.value?.focus()
}, { flush: 'pre' })
</script>

<template>
  <div
    ref="root"
    data-slot="root"
    :role="isWaiting ? 'group' : undefined"
    :aria-label="isWaiting ? props.text : undefined"
    :aria-describedby="isWaiting && hasDescription() ? descriptionId : undefined"
    :tabindex="isFocusable ? -1 : undefined"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    @blur="isFocusable = false"
  >
    <UChatTraceLine
      ref="line"
      :text="props.text"
      :suffix="props.suffix"
      :icon="props.icon"
      :loading="props.loading"
      :loading-icon="props.loadingIcon"
      :error="props.error"
      :error-icon="props.errorIcon"
      :streaming="props.streaming"
      :open="props.open"
      :default-open="props.defaultOpen"
      :disabled="props.disabled"
      :unmount-on-hide="props.unmountOnHide"
      :variant="props.variant ?? (isWaiting ? 'card' : undefined)"
      :chevron="props.chevron"
      :chevron-icon="props.chevronIcon"
      :shimmer="props.shimmer"
      :actions="resolvedActions"
      :ui="{ root: ui.line({ class: props.ui?.line }), ...lineUi(ui, props.ui) }"
      @update:open="listeners['onUpdate:open']"
    >
      <template v-if="!!slots.default || (isWaiting && hasDescription())" #default="{ open: isOpen }">
        <slot :open="isOpen" />
        <p v-if="isWaiting && hasDescription()" :id="descriptionId" data-slot="description" :class="ui.description({ class: props.ui?.description })">
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <slot name="description">{{ props.description }}</slot>
        </p>
      </template>

      <template v-if="isWaiting" #actions>
        <div data-slot="buttons" :class="ui.buttons({ class: props.ui?.buttons })">
          <slot name="actions" :approve="approve" :deny="deny">
            <UButton v-for="(action, index) in resolvedActions" :key="index" size="xs" v-bind="action" :class="ui.button({ class: [props.ui?.button, action.class] })" />
          </slot>
        </div>
      </template>
    </UChatTraceLine>
  </div>
</template>
