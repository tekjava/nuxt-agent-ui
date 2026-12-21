<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-trace'
import type { ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatTrace = ComponentConfig<typeof theme, AppConfig, 'chatTrace'>

export interface ChatTraceItem extends ChatTraceLineProps {
  /**
   * The detail revealed when the line expands. A line without content does not expand.
   */
  content?: string
}

export interface ChatTraceProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * The lines to display. Use the default slot to compose `ChatTraceLine` components yourself.
   */
  items?: ChatTraceItem[]
  /**
   * The visual style of the lines in the list that have no `variant` of their own. Without it the lines keep the style they would have outside the list.
   */
  variant?: ChatTraceLineProps['variant']
  class?: any
  ui?: ChatTrace['slots']
}

export interface ChatTraceSlots {
  default?(props?: {}): VNode[]
  /**
   * Render the detail of each item that has a `content`.
   */
  content?(props: { item: ChatTraceItem, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, toRef } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UChatTraceLine from './ChatTraceLine.vue'
import { injectTraceNested, injectTraceVariant, provideTraceNested, provideTraceVariant } from '../composables/useTraceVariant'

const _props = withDefaults(defineProps<ChatTraceProps>(), {
  as: 'div'
})
defineSlots<ChatTraceSlots>()

const props = useComponentProps('chatTrace', _props)

const appConfig = useAppConfig() as ChatTrace['AppConfig']

const inherited = injectTraceVariant()
provideTraceVariant(toRef(() => props.variant ?? inherited?.value))

// A list in the body of a line is indented once, and the lines in it are not indented again
const nested = injectTraceNested()
provideTraceNested(false)

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTrace || {}) })({ nested }))

function getLineProps(item: ChatTraceItem): ChatTraceLineProps {
  const { content: _content, ...line } = item

  return line
}
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="ui.root({ class: [props.ui?.root, props.class] })">
    <slot>
      <UChatTraceLine v-for="(item, index) in props.items" :key="index" v-bind="getLineProps(item)">
        <template v-if="item.content !== undefined" #default>
          <!-- eslint-disable-next-line vue/singleline-html-element-content-newline -->
          <slot name="content" :item="item" :index="index">{{ item.content }}</slot>
        </template>
      </UChatTraceLine>
    </slot>
  </Primitive>
</template>
