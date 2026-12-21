<script lang="ts">
import type { CollapsibleRootProps } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ButtonProps, ComponentConfig, IconProps, LinkProps, ChatShimmerProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-trace-line'

type ChatTraceLine = ComponentConfig<typeof theme, AppConfig, 'chatTraceLine'>

export interface ChatTraceLineProps extends Pick<CollapsibleRootProps, 'defaultOpen' | 'open' | 'disabled' | 'unmountOnHide'> {
  /**
   * The text content to display.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The `title` of the suffix, for a suffix that shows a shortened form of something: the whole of it, read on hover.
   */
  suffixTitle?: string
  /**
   * The icon displayed next to the trigger.
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * Whether the line is in a loading state.
   * @defaultValue false
   */
  loading?: boolean
  /**
   * The icon displayed when loading.
   * @defaultValue appConfig.ui.icons.loading
   * @IconifyIcon
   */
  loadingIcon?: IconProps['name']
  /**
   * Whether the work the line reports failed.
   * @defaultValue false
   */
  error?: boolean
  /**
   * The icon displayed when the work failed.
   * @defaultValue appConfig.ui.icons.error
   * @IconifyIcon
   */
  errorIcon?: IconProps['name']
  /**
   * Whether the line content is currently streaming.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * The visual style, as on `ChatTool`. A line in a `UChatTrace` takes the list's `variant` when it has none, and a line in the body of another line is `inline`.
   * @defaultValue 'inline'
   */
  variant?: ChatTraceLine['variants']['variant']
  /**
   * Whether the work the line reports has not started yet.
   * @defaultValue false
   */
  pending?: boolean
  /**
   * The text announced to screen readers after the text, for a state that only the icon shows.
   */
  statusLabel?: string
  /**
   * Turns the line into a link. Ignored when the line has a default slot.
   */
  to?: LinkProps['to']
  target?: LinkProps['target']
  /**
   * The icon displayed after the text when the link opens in a new tab.
   * @defaultValue appConfig.ui.icons.external
   * @IconifyIcon
   */
  externalIcon?: IconProps['name']
  /**
   * The text announced to screen readers after the text when the link opens in a new tab.
   * @defaultValue '(opens in a new tab)'
   */
  externalLabel?: string
  /**
   * The position of the chevron icon.
   * @defaultValue 'trailing'
   */
  chevron?: 'leading' | 'trailing'
  /**
   * The icon displayed as the chevron.
   * @defaultValue appConfig.ui.icons.chevronDown
   * @IconifyIcon
   */
  chevronIcon?: IconProps['name']
  /**
   * Customize the [`ChatShimmer`](https://ui.nuxt.com/docs/components/chat-shimmer) component when streaming.
   */
  shimmer?: Partial<Omit<ChatShimmerProps, 'text'>>
  /**
   * Display a list of actions below the trigger, useful for tool approval flows.
   * `{ size: 'xs' }`{lang="ts-type"}
   */
  actions?: ButtonProps[]
  class?: any
  ui?: ChatTraceLine['slots']
}

export interface ChatTraceLineEmits {
  'update:open': [value: boolean]
}

export interface ChatTraceLineSlots {
  default?(props: { open: boolean }): VNode[]
  actions?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, shallowRef, toRef, useTemplateRef, watch } from 'vue'
import { CollapsibleRoot, CollapsibleTrigger, CollapsibleContent, Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { omitUnsafeAttrs } from '@nuxt/ui/utils'
import { tv } from '@nuxt/ui/utils/tv'
import UButton from '@nuxt/ui/components/Button.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UChatShimmer from '@nuxt/ui/components/ChatShimmer.vue'
import { useScrollBlock } from '../composables/useScrollBlock'
import { injectTraceNested, injectTraceVariant, provideTraceNested, provideTraceVariant } from '../composables/useTraceVariant'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ChatTraceLineProps>(), {
  open: undefined,
  defaultOpen: undefined,
  loading: false,
  error: false,
  streaming: false,
  pending: false,
  externalLabel: '(opens in a new tab)',
  chevron: 'trailing',
  unmountOnHide: false
})
const emits = defineEmits<ChatTraceLineEmits>()
const slots = defineSlots<ChatTraceLineSlots>()

const props = useComponentProps('chatTraceLine', _props)

const appConfig = useAppConfig() as ChatTraceLine['AppConfig']

const traceVariant = injectTraceVariant()
const resolvedVariant = computed(() => props.variant ?? traceVariant?.value)
// A line in the body of this one is inline, so a card never holds a card
provideTraceVariant(shallowRef('inline'))

// A line or a list in the body of this one is indented under its text. A list takes the indent for the lines in it
const nested = injectTraceNested()
provideTraceNested(true)

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTraceLine || {}) })({
  variant: resolvedVariant.value,
  nested,
  chevron: props.chevron,
  loading: props.loading,
  error: props.error && !props.loading,
  pending: props.pending && !props.loading && !props.error
}))

// Read on every render, `slots` isn't reactive and a conditional default slot can appear later
const hasContent = () => !!slots.default
const hasActions = () => !!props.actions?.length || !!slots.actions

const internalOpen = ref(props.defaultOpen ?? false)
const resolvedOpen = computed(() => props.open !== undefined ? props.open : internalOpen.value)

// Whether the line is open only because its actions opened it
let openedForActions = false
// As in `useAutoOpen`, the reader's toggle ends the automatic opening and closing for the life of the component
let userToggled = false

function setOpen(value: boolean) {
  userToggled = true
  openedForActions = false
  internalOpen.value = value
  emits('update:open', value)
}

// Actions ask the reader to decide, so the line shows what they decide about, and closes again once they have
watch(() => !!props.actions?.length, (value) => {
  if (value && !userToggled && hasContent() && props.open === undefined && props.defaultOpen === undefined && !internalOpen.value) {
    internalOpen.value = true
    openedForActions = true
  } else if (!value && openedForActions) {
    internalOpen.value = false
    openedForActions = false
  }
}, { immediate: true })

const triggerRef = useTemplateRef<{ $el?: HTMLElement }>('triggerRef')

// Only a body that its theme makes a scroll container scrolls: the body of a card, as in `ChatTool`, and the body of a step
// of a chain. It is then a tab stop, and outside a card it has the scroll shadow of the body of `ChatReasoning`.
// Every other body has no limit, and gets neither
const bodyRef = useTemplateRef<HTMLElement>('bodyRef')
const { style: scrollShadowStyle, attrs: scrollAttrs, isScrollable: isBodyScrollable } = useScrollBlock(bodyRef, () => props.text ?? '', { whenContainer: true })

defineExpose({
  triggerRef: toRef(() => triggerRef.value?.$el)
})

const isExternal = () => !hasContent() && !!props.to && props.target === '_blank'

// A line is plain text, a link when it has `to`, and a button when it has content to reveal
function getTrigger() {
  if (hasContent()) {
    return { as: CollapsibleTrigger }
  }
  if (props.to) {
    return { as: ULink, to: props.to, target: props.target, raw: true }
  }

  return { as: 'span' }
}

const resolvedIcon = computed(() => {
  if (props.loading) return props.loadingIcon || appConfig.ui.icons?.loading
  if (props.error) return props.errorIcon || appConfig.ui.icons?.error

  return props.icon
})
const chevronIconName = computed(() => props.chevronIcon || appConfig.ui.icons?.chevronDown)
const externalIconName = computed(() => props.externalIcon || appConfig.ui.icons?.external)
</script>

<template>
  <CollapsibleRoot
    v-slot="{ open: isOpen }"
    :open="resolvedOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    data-slot="root"
    :data-variant="resolvedVariant ?? 'inline'"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    v-bind="omitUnsafeAttrs($attrs)"
    @update:open="setOpen"
  >
    <Primitive
      ref="triggerRef"
      v-bind="getTrigger()"
      data-slot="trigger"
      :class="ui.trigger({ class: props.ui?.trigger, interactive: hasContent() || !!props.to })"
    >
      <span v-if="resolvedIcon || (hasContent() && props.chevron === 'leading')" data-slot="leading" :class="ui.leading({ class: props.ui?.leading })">
        <UIcon
          v-if="resolvedIcon"
          :name="resolvedIcon"
          data-slot="leadingIcon"
          :class="ui.leadingIcon({ class: props.ui?.leadingIcon, alone: !(hasContent() && props.chevron === 'leading') })"
        />
        <UIcon
          v-if="hasContent() && props.chevron === 'leading'"
          :name="chevronIconName"
          data-slot="chevronIcon"
          :class="ui.chevronIcon({ class: props.ui?.chevronIcon, alone: !resolvedIcon })"
        />
      </span>

      <span data-slot="label" dir="auto" :class="ui.label({ class: props.ui?.label })">
        <UChatShimmer v-if="props.streaming && props.text" :text="props.text" v-bind="props.shimmer" />
        <template v-else>{{ props.text }}</template>
        <span v-if="props.suffix" data-slot="suffix" dir="auto" :title="props.suffixTitle" :class="ui.suffix({ class: props.ui?.suffix })">{{ props.suffix }}</span>
      </span>

      <span v-if="props.statusLabel" data-slot="statusLabel" :class="ui.statusLabel({ class: props.ui?.statusLabel })">{{ ` ${props.statusLabel}` }}</span>
      <span v-if="isExternal() && props.externalLabel" data-slot="externalLabel" :class="ui.externalLabel({ class: props.ui?.externalLabel })">{{ ` ${props.externalLabel}` }}</span>

      <UIcon
        v-if="isExternal()"
        :name="externalIconName"
        data-slot="externalIcon"
        :class="ui.externalIcon({ class: props.ui?.externalIcon })"
      />

      <UIcon
        v-if="hasContent() && props.chevron === 'trailing'"
        :name="chevronIconName"
        data-slot="trailingIcon"
        :class="ui.trailingIcon({ class: props.ui?.trailingIcon })"
      />
    </Primitive>

    <CollapsibleContent v-if="hasContent()" data-slot="content" :class="ui.content({ class: props.ui?.content })">
      <div
        ref="bodyRef"
        data-slot="body"
        v-bind="scrollAttrs"
        :class="ui.body({ class: props.ui?.body })"
        :style="isBodyScrollable && resolvedVariant !== 'card' ? scrollShadowStyle : undefined"
      >
        <slot :open="isOpen" />
      </div>
    </CollapsibleContent>

    <div
      v-if="hasActions()"
      data-slot="actions"
      :data-state="hasContent() && isOpen ? 'open' : 'closed'"
      :class="ui.actions({ class: props.ui?.actions })"
    >
      <slot name="actions">
        <UButton v-for="(action, index) in props.actions" :key="index" size="xs" v-bind="action" />
      </slot>
    </div>
  </CollapsibleRoot>
</template>
