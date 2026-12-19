<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ButtonProps, ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-confirmation'
import type { ChatTraceLineEmits, ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatConfirmation = ComponentConfig<typeof theme, AppConfig, 'chatConfirmation'>

export interface ChatConfirmationProps extends Pick<ChatTraceLineProps, 'suffix' | 'icon' | 'loading' | 'loadingIcon' | 'error' | 'errorIcon' | 'streaming' | 'open' | 'defaultOpen' | 'disabled' | 'unmountOnHide' | 'chevron' | 'chevronIcon' | 'shimmer'> {
  /**
   * The text of the request. Write the state into it: "Run rm -rf dist?", then "Ran rm -rf dist" or "Denied rm -rf dist".
   */
  text?: string
  /**
   * The text displayed next to the buttons while the request waits for an answer.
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
   * The text announced to screen readers when the request is approved and the line has no `text` to announce.
   * @defaultValue 'Approved'
   */
  approvedLabel?: string
  /**
   * The text announced to screen readers when the request is denied and the line has no `text` to announce.
   * @defaultValue 'Denied'
   */
  deniedLabel?: string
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
import { computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef, watch } from 'vue'
import { useEmitAsProps } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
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
  denyLabel: 'Deny',
  approvedLabel: 'Approved',
  deniedLabel: 'Denied'
})
const emits = defineEmits<ChatConfirmationEmits>()
const slots = defineSlots<ChatConfirmationSlots>()

const props = useComponentProps('chatConfirmation', _props)
const listeners = useEmitAsProps(emits)

const appConfig = useAppConfig() as ChatConfirmation['AppConfig']

const isWaiting = computed(() => props.approved === undefined && !props.loading && !props.error)

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatConfirmation || {}) })({
  waiting: isWaiting.value
}))

const approve = () => emits('respond', true)
const deny = () => emits('respond', false)

const resolvedActions = computed<ButtonProps[] | undefined>(() => {
  if (!isWaiting.value) return undefined

  const actions = props.actions ?? [
    { label: props.approveLabel, onClick: approve },
    { label: props.denyLabel, color: 'neutral', variant: 'soft', onClick: deny }
  ]

  return props.disabled ? actions.map(action => ({ ...action, disabled: true })) : actions
})

const descriptionId = useId()
const hasDescription = () => !!props.description || !!slots.description

const root = useTemplateRef<HTMLElement>('root')
const isFocusable = ref(false)

// The buttons are removed with the answer. If one of them had the focus, keep the reader's place on the line
watch(isWaiting, async (waiting) => {
  const actions = root.value?.querySelector('[data-slot="actions"]')

  if (waiting || !actions?.contains(document.activeElement)) return

  await nextTick()

  const trigger = root.value?.querySelector<HTMLElement>('button[data-slot="trigger"]:not(:disabled)')

  if (trigger) {
    trigger.focus()
    return
  }

  isFocusable.value = true
  await nextTick()
  root.value?.focus()
}, { flush: 'pre' })

const STATUS_DURATION = 3000

const status = ref('')

let statusTimer: ReturnType<typeof setTimeout> | undefined

// The answer is announced once, with the text the line now shows, which already says what happened.
// The copy is then removed, or a screen reader would meet the same sentence twice when reading the page
watch(() => props.approved, (approved) => {
  clearTimeout(statusTimer)
  status.value = ''

  if (approved === undefined) return

  status.value = props.text || (approved ? props.approvedLabel : props.deniedLabel)
  statusTimer = setTimeout(() => {
    status.value = ''
  }, STATUS_DURATION)
})

onBeforeUnmount(() => clearTimeout(statusTimer))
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
      :chevron="props.chevron"
      :chevron-icon="props.chevronIcon"
      :shimmer="props.shimmer"
      :actions="resolvedActions"
      :ui="{ actions: ui.actions({ class: props.ui?.actions }) }"
      @update:open="listeners['onUpdate:open']"
    >
      <template v-if="!!slots.default" #default="{ open: isOpen }">
        <slot :open="isOpen" />
      </template>

      <template v-if="isWaiting" #actions>
        <p v-if="hasDescription()" :id="descriptionId" data-slot="description" :class="ui.description({ class: props.ui?.description })">
          <slot name="description">
            {{ props.description }}
          </slot>
        </p>

        <slot name="actions" :approve="approve" :deny="deny">
          <UButton v-for="(action, index) in resolvedActions" :key="index" size="xs" v-bind="action" />
        </slot>
      </template>
    </UChatTraceLine>

    <span role="status" data-slot="status" :class="ui.status({ class: props.ui?.status })">{{ status }}</span>
  </div>
</template>
