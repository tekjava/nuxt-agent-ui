<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/chat-trace'
import type { ChatTraceLineProps } from './ChatTraceLine.vue'

type ChatTrace = ComponentConfig<typeof theme, AppConfig, 'chatTrace'>

export interface ChatTraceProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * The lines to display. Use the default slot to compose `ChatTraceLine` components yourself.
   */
  items?: ChatTraceLineProps[]
  class?: any
  ui?: ChatTrace['slots']
}

export interface ChatTraceSlots {
  default?(props?: {}): VNode[]
  /**
   * Render the detail of each item that has a `content`.
   */
  content?(props: { item: ChatTraceLineProps, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UChatTraceLine from './ChatTraceLine.vue'

const _props = withDefaults(defineProps<ChatTraceProps>(), {
  as: 'div'
})
const slots = defineSlots<ChatTraceSlots>()

const props = useComponentProps('chatTrace', _props)

const appConfig = useAppConfig() as ChatTrace['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.chatTrace || {}) })())
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="ui.root({ class: [props.ui?.root, props.class] })">
    <slot>
      <UChatTraceLine v-for="(item, index) in props.items" :key="index" v-bind="item">
        <template v-if="item.content !== undefined && !!slots.content" #default>
          <slot name="content" :item="item" :index="index" />
        </template>
      </UChatTraceLine>
    </slot>
  </Primitive>
</template>
