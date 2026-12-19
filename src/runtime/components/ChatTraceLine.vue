<script lang="ts">
import type { CollapsibleRootProps } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig, IconProps, LinkProps, ChatShimmerProps } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-trace-line'

type ChatTraceLine = ComponentConfig<typeof theme, AppConfig, 'chatTraceLine'>

export interface ChatTraceLineProps extends Pick<CollapsibleRootProps, 'defaultOpen' | 'open' | 'disabled' | 'unmountOnHide'> {
  /**
   * One sentence that says what happened. It truncates on one line.
   */
  title?: string
  /**
   * Secondary text displayed after the title, such as a count or a duration.
   */
  description?: string
  /**
   * The icon displayed before the title.
   * @IconifyIcon
   */
  icon?: IconProps['name']
  /**
   * The icon displayed while `status` is `running` and no `icon` is set.
   * @defaultValue appConfig.ui.icons.loading
   * @IconifyIcon
   */
  loadingIcon?: IconProps['name']
  /**
   * The icon displayed after the title and description.
   * @defaultValue appConfig.ui.icons.external when `target` is `_blank`
   * @IconifyIcon
   */
  trailingIcon?: IconProps['name']
  /**
   * The state of the work the line reports. Leave empty for work that is done.
   */
  status?: ChatTraceLine['variants']['status']
  /**
   * The detail text revealed when the line expands. Use the default slot for rich content.
   */
  content?: string
  /**
   * Turns the line into a link. Ignored when the line is collapsible.
   */
  to?: LinkProps['to']
  target?: LinkProps['target']
  /**
   * The position of the chevron icon when the line is collapsible.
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
   * Customize the [`ChatShimmer`](https://ui.nuxt.com/docs/components/chat-shimmer) component used while `status` is `running`.
   */
  shimmer?: Partial<Omit<ChatShimmerProps, 'text'>>
  class?: any
  ui?: ChatTraceLine['slots']
}

export interface ChatTraceLineEmits {
  'update:open': [value: boolean]
}

export interface ChatTraceLineSlots {
  leading?(props?: {}): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  trailing?(props?: {}): VNode[]
  default?(props: { open: boolean }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { CollapsibleRoot, CollapsibleTrigger, CollapsibleContent } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { omitUnsafeAttrs } from '@nuxt/ui/utils'
import { tv } from '@nuxt/ui/utils/tv'
import UIcon from '@nuxt/ui/components/Icon.vue'
import ULink from '@nuxt/ui/components/Link.vue'
import UChatShimmer from '@nuxt/ui/components/ChatShimmer.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ChatTraceLineProps>(), {
  open: undefined,
  chevron: 'trailing',
  unmountOnHide: false
})
const emits = defineEmits<ChatTraceLineEmits>()
const slots = defineSlots<ChatTraceLineSlots>()

const props = useComponentProps('chatTraceLine', _props)

const appConfig = useAppConfig() as ChatTraceLine['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTraceLine || {}) })({
  status: props.status,
  loading: isLoading.value,
  chevron: props.chevron
}))

// Read on every render, `slots` isn't reactive and a conditional default slot can appear later
const hasContent = () => !!slots.default || !!props.content
const isLink = () => !hasContent() && !!props.to
const hasLeadingChevron = () => hasContent() && props.chevron === 'leading'

const isLoading = computed(() => props.status === 'running' && !props.icon)
const leadingIconName = computed(() => props.icon || (isLoading.value ? props.loadingIcon || appConfig.ui.icons?.loading : undefined))
const isNewTab = computed(() => props.target === '_blank')
const chevronIconName = computed(() => props.chevronIcon || appConfig.ui.icons?.chevronDown)
const trailingIconName = computed(() => props.trailingIcon || (isNewTab.value ? appConfig.ui.icons?.external : undefined))

function getLine() {
  if (hasContent()) {
    return { is: CollapsibleTrigger, props: {} }
  }
  if (props.to) {
    return { is: ULink, props: { to: props.to, target: props.target, raw: true } }
  }

  return { is: 'span', props: {} }
}
</script>

<template>
  <CollapsibleRoot
    v-slot="{ open: isOpen }"
    :open="props.open"
    :default-open="props.defaultOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    data-slot="root"
    :data-status="props.status"
    :class="ui.root({ class: [props.ui?.root, props.class] })"
    v-bind="omitUnsafeAttrs($attrs)"
    @update:open="emits('update:open', $event)"
  >
    <component
      :is="getLine().is"
      v-bind="getLine().props"
      data-slot="line"
      :class="ui.line({ class: props.ui?.line, interactive: hasContent() || isLink() })"
    >
      <span
        v-if="leadingIconName || !!slots.leading || hasLeadingChevron()"
        data-slot="leading"
        aria-hidden="true"
        :class="ui.leading({ class: props.ui?.leading })"
      >
        <slot name="leading">
          <UIcon
            v-if="leadingIconName"
            :name="leadingIconName"
            data-slot="leadingIcon"
            :class="ui.leadingIcon({ class: props.ui?.leadingIcon, alone: !hasLeadingChevron() })"
          />
        </slot>
        <UIcon
          v-if="hasLeadingChevron()"
          :name="chevronIconName"
          data-slot="chevronIcon"
          :class="ui.chevronIcon({ class: props.ui?.chevronIcon, alone: !(leadingIconName || !!slots.leading) })"
        />
      </span>

      <span data-slot="title" :class="ui.title({ class: props.ui?.title })">
        <slot name="title">
          <UChatShimmer v-if="props.status === 'running' && props.title" :text="props.title" v-bind="props.shimmer" />
          <template v-else>{{ props.title }}</template>
        </slot>
        <span v-if="isLink() && isNewTab" data-slot="external" :class="ui.external({ class: props.ui?.external })"> (opens in a new tab)</span>
      </span>

      <span v-if="props.description || !!slots.description" data-slot="description" :class="ui.description({ class: props.ui?.description })">
        <slot name="description">{{ props.description }}</slot>
      </span>

      <slot name="trailing">
        <UIcon
          v-if="trailingIconName"
          :name="trailingIconName"
          aria-hidden="true"
          data-slot="trailingIcon"
          :class="ui.trailingIcon({ class: props.ui?.trailingIcon })"
        />
      </slot>

      <UIcon
        v-if="hasContent() && props.chevron === 'trailing'"
        :name="chevronIconName"
        aria-hidden="true"
        data-slot="chevronIcon"
        :class="ui.chevronIcon({ class: props.ui?.chevronIcon, alone: true })"
      />
    </component>

    <CollapsibleContent v-if="hasContent()" data-slot="content" :class="ui.content({ class: props.ui?.content })">
      <div data-slot="body" :class="ui.body({ class: props.ui?.body })">
        <slot :open="isOpen">
          {{ props.content }}
        </slot>
      </div>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>
