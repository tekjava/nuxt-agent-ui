<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '@nuxt/ui'
import theme from '#build/agent-ui/trace'
import type { TraceLineProps } from './TraceLine.vue'

type Trace = ComponentConfig<typeof theme, AppConfig, 'trace'>

export interface TraceProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * The lines to display. Use the default slot to compose `TraceLine` components yourself.
   */
  items?: TraceLineProps[]
  class?: any
  ui?: Trace['slots']
}

export interface TraceSlots {
  default?(props?: {}): VNode[]
  /**
   * Render the detail of each item that has a `content`.
   */
  content?(props: { item: TraceLineProps, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '@nuxt/ui/composables/useComponentProps'
import { tv } from '@nuxt/ui/utils/tv'
import UTraceLine from './TraceLine.vue'

const _props = withDefaults(defineProps<TraceProps>(), {
  as: 'div'
})
const slots = defineSlots<TraceSlots>()

const props = useComponentProps('trace', _props)

const appConfig = useAppConfig() as Trace['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const ui = computed(() => tv({ extend: theme, ...(appConfig.ui?.trace || {}) })())
</script>

<template>
  <Primitive :as="props.as" data-slot="root" data-trace="" :class="ui.root({ class: [props.ui?.root, props.class] })">
    <slot>
      <UTraceLine v-for="(item, index) in props.items" :key="index" v-bind="item">
        <template v-if="item.content !== undefined && !!slots.content" #default>
          <slot name="content" :item="item" :index="index" />
        </template>
      </UTraceLine>
    </slot>
  </Primitive>
</template>
